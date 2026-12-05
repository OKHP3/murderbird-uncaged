"""Isolated fixtures only. No real model, external storage, upload, or LFS."""

import copy
import hashlib
import http.server
import importlib.util
import io
import json
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
import zipfile
from functools import partial
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/check-model-retention.py"
spec = importlib.util.spec_from_file_location("retention", SCRIPT)
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


def pinned(data):
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}


def zip_bytes(files):
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as archive:
        for name, data in files.items():
            entry = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data)
    return output.getvalue()


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_GET(self):
        if self.path.endswith("/redirect.zip"):
            self.send_response(302)
            self.send_header("Location", "/retained/fixture.zip")
            self.end_headers()
        elif self.path.endswith("/denied.zip"):
            self.send_error(403)
        else:
            super().do_GET()


class RetentionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        producer = self.base / "producer"
        producer.mkdir()
        retained = self.base / "retained"
        retained.mkdir()
        self.files = {
            "models/fixture.blend": b"Harmless text fixture, NOT a Blender model.\n",
            "models/fixture.glb": b"Harmless text fixture, NOT a GLB.\n",
            "maps/fixture.txt": b"Harmless map placeholder for retention testing only.\n",
            "evidence/fixture.txt": b"Harmless selected evidence for retention testing only.\n",
        }
        self.payload = zip_bytes(self.files)
        (producer / "fixture.zip").write_bytes(self.payload)
        shutil.copyfile(producer / "fixture.zip", retained / "fixture.zip")
        # Verify retrieval with producer bytes already unavailable.
        shutil.rmtree(producer)
        self.assertFalse(producer.exists())
        self.retained = retained
        self.server = http.server.ThreadingHTTPServer(
            ("127.0.0.1", 0), partial(QuietHandler, directory=str(self.base)))
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(thread.join)
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        url = f"http://127.0.0.1:{self.server.server_port}/retained/"
        self.manifest = {
            "schemaVersion": 1, "deliveryId": "harmless-retention-fixture",
            "selectedFiles": [
                {"path": path, "category": category, **pinned(data)}
                for (path, data), category in zip(self.files.items(), ("native", "glb", "map", "evidence"))
            ],
            "archives": [{"id": "fixture", "url": url + "fixture.zip",
                          **pinned(self.payload), "members": list(self.files)}],
        }
        self.authorization = {
            "schemaVersion": 1, "deliveryId": self.manifest["deliveryId"],
            "authorizedBy": "Assigned retention-gate task (harmless fixture only)",
            "authorizationRecord": "records/model-handoff-retention.md#fixture-authorization",
            "storageDescription": "Temporary isolated receiver directory; test only, removed after run",
            "existingStorage": True, "independentOfProducerWorkspace": True,
            "purpose": "fixture-test", "baseUrl": url,
        }

    def inputs(self):
        manifest = self.base / "manifest.json"
        auth = self.base / "authorization.json"
        manifest.write_text(json.dumps(self.manifest, indent=2) + "\n")
        auth.write_text(json.dumps(self.authorization, indent=2) + "\n")
        return manifest, auth

    def check(self, fixture=True):
        return gate.run(*self.inputs(), fixture=fixture)

    def fail(self, expected):
        receipt = self.check()
        self.assertEqual(receipt["status"], "FAIL", receipt)
        self.assertFalse(receipt["retirementAllowed"])
        self.assertIn(expected, receipt["error"])

    def replace_zip(self, files):
        payload = zip_bytes(files)
        (self.retained / "fixture.zip").write_bytes(payload)
        self.manifest["archives"][0].update(pinned(payload))

    def test_download_after_producer_removed(self):
        receipt = self.check()
        self.assertEqual(receipt["status"], "FIXTURE_PASS", receipt)
        self.assertFalse(receipt["retirementAllowed"])
        self.assertEqual(receipt["archives"][0]["sha256"], pinned(self.payload)["sha256"])
        self.assertEqual(len(receipt["archives"][0]["members"]), 4)

    def test_library_registration_alone(self):
        self.manifest["archives"] = []
        self.manifest["libraryRegistration"] = {"registered": True}
        self.fail("registration metadata is insufficient")

    def test_missing_download(self):
        (self.retained / "fixture.zip").unlink()
        self.fail("download failed")

    def test_denied_download(self):
        self.manifest["archives"][0]["url"] = self.authorization["baseUrl"] + "denied.zip"
        self.fail("download failed")

    def test_redirect_refused(self):
        self.manifest["archives"][0]["url"] = self.authorization["baseUrl"] + "redirect.zip"
        self.fail("redirect refused")

    def test_archive_wrong_hash(self):
        self.manifest["archives"][0]["sha256"] = "0" * 64
        self.fail("archive SHA-256 mismatch")

    def test_archive_wrong_length(self):
        self.manifest["archives"][0]["bytes"] += 1
        self.fail("archive byte count mismatch")

    def test_member_wrong_hash(self):
        self.manifest["selectedFiles"][0]["sha256"] = "0" * 64
        self.fail("member SHA-256 mismatch")

    def test_member_wrong_length(self):
        self.manifest["selectedFiles"][0]["bytes"] += 1
        self.fail("member byte count mismatch")

    def test_missing_category(self):
        self.manifest["selectedFiles"][0]["category"] = "evidence"
        self.fail("native models, GLBs, maps and selected evidence")

    def test_unassigned_selected_file(self):
        self.manifest["archives"][0]["members"].pop()
        self.fail("not all assigned")

    def test_missing_zip_member(self):
        files = dict(self.files)
        files.pop("models/fixture.blend")
        self.replace_zip(files)
        self.fail("ZIP files differ")

    def test_unsafe_and_extra_members(self):
        for path in ("../escape", "/absolute", "C:\\escape", "undeclared.txt"):
            with self.subTest(path=path):
                self.replace_zip({**self.files, path: b"no"})
                self.fail("unsafe" if path != "undeclared.txt" else "ZIP files differ")

    def test_nul_raw_zip_names_cannot_allow_retirement(self):
        self.authorization.update(purpose="model-retention", baseUrl="https://fixture.invalid/retained/")
        self.manifest["archives"][0]["url"] = "https://fixture.invalid/retained/fixture.zip"
        for name in ("models/fixture.blend", "undeclared/"):
            with self.subTest(name=name):
                marker, raw_name = name + "!ignored", name + "\x00ignored"
                files = {marker if path == name else path: data for path, data in self.files.items()}
                if name not in self.files:
                    files[marker] = b"Undeclared raw entry hidden by directory-name truncation."
                payload = zip_bytes(files)
                # ZipInfo strips NUL when writing too; patch both name fields after creation.
                assert payload.count(marker.encode()) == 2, "Expected local and central filename fields"
                payload = payload.replace(marker.encode(), raw_name.encode())
                with zipfile.ZipFile(io.BytesIO(payload)) as archive:
                    info = next(entry for entry in archive.infolist() if entry.orig_filename == raw_name)
                    assert info.filename == name, repr(info.filename)
                    assert info.is_dir() == name.endswith("/"), repr(info.orig_filename)
                self.manifest["archives"][0].update(pinned(payload))
                response = io.BytesIO(payload)
                response.status = 200
                response.headers = {}
                # Synthetic transport only; no real HTTPS storage or authorization is claimed.
                with patch.object(gate.urllib.request.OpenerDirector, "open", return_value=response):
                    receipt = self.check(fixture=False)
                assert receipt["status"] == "FAIL", receipt
                assert not receipt["retirementAllowed"], receipt
                assert "unsafe archive member path" in receipt["error"], receipt

    def test_duplicate_and_symlink(self):
        for kind in ("duplicate", "symlink"):
            with self.subTest(kind=kind):
                output = io.BytesIO(self.payload)
                with zipfile.ZipFile(output, "a") as archive:
                    if kind == "duplicate":
                        import warnings
                        with warnings.catch_warnings():
                            warnings.simplefilter("ignore", UserWarning)
                            archive.writestr("maps/fixture.txt", b"duplicate")
                    else:
                        entry = zipfile.ZipInfo("link")
                        entry.external_attr = 0o120777 << 16
                        archive.writestr(entry, "target")
                payload = output.getvalue()
                (self.retained / "fixture.zip").write_bytes(payload)
                self.manifest["archives"][0].update(pinned(payload))
                self.fail("duplicate ZIP" if kind == "duplicate" else "symlink refused")

    def test_requires_authorization(self):
        for key in ("authorizedBy", "authorizationRecord", "storageDescription",
                    "existingStorage", "independentOfProducerWorkspace"):
            with self.subTest(key=key):
                original = self.authorization.pop(key)
                self.fail("required" if key not in ("independentOfProducerWorkspace",) else "survive")
                self.authorization[key] = original

    def test_unauthorized_url(self):
        self.manifest["archives"][0]["url"] = self.authorization["baseUrl"].replace("/retained/", "/elsewhere/") + "fixture.zip"
        self.fail("outside authorized storage")

    def test_non_fixture_rejects_local_http(self):
        self.authorization["purpose"] = "model-retention"
        receipt = self.check(fixture=False)
        self.assertEqual(receipt["status"], "FAIL")
        self.assertIn("HTTPS required", receipt["error"])

    def test_non_fixture_pass_branch_with_mocked_https_transport(self):
        # Branch test only, NOT a claim of real retained HTTPS storage.
        self.authorization.update(purpose="model-retention", baseUrl="https://fixture.invalid/retained/")
        self.manifest["archives"][0]["url"] = "https://fixture.invalid/retained/fixture.zip"
        response = io.BytesIO(self.payload)
        response.status = 200
        response.headers = {}
        with patch.object(gate.urllib.request.OpenerDirector, "open", return_value=response):
            receipt = self.check(fixture=False)
        self.assertEqual(receipt["status"], "PASS", receipt)
        self.assertTrue(receipt["retirementAllowed"])
        self.assertEqual(len(receipt["archives"][0]["members"]), 4)

    def test_corrupt_zip(self):
        payload = b"not a ZIP"
        (self.retained / "fixture.zip").write_bytes(payload)
        self.manifest["archives"][0].update(pinned(payload))
        self.fail("invalid input/archive")

    def test_incomplete_http_response(self):
        import http.client
        with patch.object(gate.urllib.request.OpenerDirector, "open",
                          side_effect=http.client.IncompleteRead(b"short", 5)):
            self.fail("download failed")

    def test_fixture_cannot_use_real_authorization(self):
        self.authorization["purpose"] = "model-retention"
        self.fail("purpose mismatch")

    def test_multiple_archives_require_every_part(self):
        first = self.manifest["archives"][0]
        second = copy.deepcopy(first)
        second.update(id="second", url=self.authorization["baseUrl"] + "missing.zip",
                      members=first["members"][2:])
        first["members"] = first["members"][:2]
        self.replace_zip({p: self.files[p] for p in first["members"]})
        self.manifest["archives"].append(second)
        self.fail("download failed")

    def test_cli_receipt_exit_and_no_overwrite(self):
        manifest, auth = self.inputs()
        receipt_path = self.base / "receipt.json"
        command = [sys.executable, str(SCRIPT), "--manifest", str(manifest),
                   "--authorization", str(auth), "--receipt", str(receipt_path), "--fixture"]
        result = subprocess.run(command, capture_output=True, text=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        before = receipt_path.read_bytes()
        self.assertFalse(json.loads(before)["retirementAllowed"])
        self.assertEqual(subprocess.run(command, capture_output=True).returncode, 1)
        self.assertEqual(receipt_path.read_bytes(), before)
        (self.retained / "fixture.zip").unlink()
        failed_path = self.base / "failed.json"
        command[command.index("--receipt") + 1] = str(failed_path)
        self.assertEqual(subprocess.run(command, capture_output=True).returncode, 1)
        self.assertEqual(json.loads(failed_path.read_text())["status"], "FAIL")

    def test_bad_json(self):
        manifest, auth = self.inputs()
        manifest.write_text("{")
        receipt = gate.run(manifest, auth, fixture=True)
        self.assertEqual(receipt["status"], "FAIL")
        self.assertFalse(receipt["retirementAllowed"])


def record_fixture(path):
    """Use the same fixture through the actual CLI, retaining only a tiny receipt."""
    case = RetentionTests("test_download_after_producer_removed")
    try:
        case.setUp()
        manifest, auth = case.inputs()
        command = [sys.executable, str(SCRIPT), "--manifest", str(manifest),
                   "--authorization", str(auth), "--receipt", str(path), "--fixture"]
        subprocess.run(command, check=True)
    finally:
        case.doCleanups()


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--record-fixture":
        record_fixture(Path(sys.argv[2]))
    else:
        unittest.main()
