import hashlib
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import io
from urllib.error import HTTPError


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "restore-media-import.py"
SPEC = importlib.util.spec_from_file_location("restore_media_import", SCRIPT)
RESTORE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(RESTORE)


class RestoreMediaImportTests(unittest.TestCase):
    def test_source_urls_cover_lfs_and_regular_github_files(self):
        urls = RESTORE.source_url(
            "OKHP3/example", "a" * 40, Path("folder/a file.png")
        )
        self.assertEqual(len(urls), 2)
        self.assertIn("media.githubusercontent.com/media/", urls[0])
        self.assertIn("raw.githubusercontent.com/", urls[1])
        self.assertTrue(all(url.endswith("folder/a%20file.png") for url in urls))

    def test_duplicate_destination_with_same_hash_retains_both_sources(self):
        record = {
            "source_commit": "a" * 40,
            "files": [{
                "type": "file",
                "source": "source.png",
                "destination": "assets/target.png",
                "bytes": 3,
                "sha256": hashlib.sha256(b"abc").hexdigest(),
            }],
        }
        with tempfile.TemporaryDirectory() as directory:
            first = Path(directory) / "first.json"
            second = Path(directory) / "second.json"
            first.write_text(json.dumps({
                **record,
                "source_repository": "OKHP3/first",
            }))
            second.write_text(json.dumps({
                **record,
                "source_repository": "OKHP3/second",
                "source_commit": "b" * 40,
            }))
            entry = RESTORE.load_entries([first, second], "OKHP3/default")[
                Path("assets/target.png")
            ]
        self.assertEqual(len(entry["urls"]), 4)

    def test_restore_falls_back_when_lfs_media_source_is_unavailable(self):
        payload = b"public raw media"
        expected_sha256 = hashlib.sha256(payload).hexdigest()
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            item = {
                "destination": Path("assets/media.bin"),
                "urls": [
                    "https://media.githubusercontent.com/unavailable",
                    "https://raw.githubusercontent.com/available",
                ],
                "bytes": len(payload),
                "sha256": expected_sha256,
            }
            media_missing = HTTPError(
                item["urls"][0], 404, "Not Found", {}, None
            )
            with patch.object(
                RESTORE, "urlopen",
                side_effect=[media_missing, io.BytesIO(payload)],
            ):
                self.assertEqual(RESTORE.restore_one(root, item), "restored")
            self.assertEqual((root / item["destination"]).read_bytes(), payload)

    def test_bad_hash_never_replaces_existing_destination(self):
        payload = b"downloaded media"
        with tempfile.TemporaryDirectory() as directory:
            destination = Path(directory) / "media.bin"
            destination.write_bytes(b"existing")
            with patch.object(RESTORE, "urlopen", return_value=io.BytesIO(payload)):
                with self.assertRaisesRegex(ValueError, "failed integrity checks"):
                    RESTORE.fetch_verified(
                        "https://example.invalid/media.bin",
                        destination,
                        len(payload),
                        "0" * 64,
                    )
            self.assertEqual(destination.read_bytes(), b"existing")
            self.assertEqual(list(Path(directory).glob(".media-restore-*")), [])

    def test_symlinked_destination_parent_is_rejected_without_writing_outside_root(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "checkout"
            outside = Path(directory) / "outside"
            outside.mkdir()
            root.mkdir()
            (root / "assets").symlink_to(outside, target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "symlink"):
                RESTORE.prepare_destination(root, Path("assets/new/media.png"))
            self.assertEqual(list(outside.iterdir()), [])


if __name__ == "__main__":
    unittest.main()
