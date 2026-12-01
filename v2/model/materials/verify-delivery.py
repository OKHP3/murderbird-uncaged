"""Read-only integrity/coverage validation of the completed material package."""
import ast
import copy
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = HERE / "outputs"
CAMERA_PIN = "6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate_inventory(data):
    assert data["schemaVersion"] == 1 and data["id"] == "materials-01"
    assert data["cameraContractSha256"] == CAMERA_PIN
    assert sha(ROOT / "v2/compare/contract.json") == CAMERA_PIN
    paths = set()
    for file in data["files"]:
        path = (ROOT / file["path"]).resolve()
        assert path.is_relative_to(HERE.resolve()), f"Out-of-lane path: {file['path']}"
        assert file["path"] not in paths, "Duplicate file identity"
        paths.add(file["path"])
        assert path.is_file(), path
        assert path.stat().st_size == file["bytes"], path
        assert sha(path) == file["sha256"], path
    for file in data["inputs"]["files"]:
        path = ROOT / file["path"]
        assert path.stat().st_size == file["bytes"] and sha(path) == file["sha256"]
    assert len([f for f in data["files"] if f["kind"] == "runtime-glb"]) == 3
    assert len([f for f in data["files"] if f["kind"] == "portable-native"]) == 3
    assert len([f for f in data["files"] if f["kind"] == "texture-map"]) == 168


def main():
    path = HERE / "materials-01.json"
    data = json.loads(path.read_text())
    validate_inventory(data)
    load = lambda name: json.loads((OUT / name).read_text())
    geometry, native = load("geometry-check.json"), load("native-check.json")
    assert geometry["sourceSha256"] == sha(HERE / "verify-geometry.mjs")
    assert native["sourceSha256"] == sha(HERE / "check-era-natives.py")
    assert native["applicationSha256"] == sha(HERE / "apply-surfaces.py")
    for era in geometry["eras"]:
        assert era["nodes"] == 672 and era["triangles"] == 382790
        assert era["nativeGeometryExact"] and era["exportedOrientedTrianglesAndTransformsExact"]
        assert era["embeddedPbrAndOptics"]
        for region in ("head", "neck", "breast", "wings", "legs", "feet", "optic"):
            assert era["faceUsage"][region] > 0
        record = next(r for r in native["eras"] if r["era"] == era["era"])
        assert record["cameraDataAndTransformsExact"] and record["geometryExact"]
        assert record["packedImages"] == 24
    capture = load("capture-02/receipt.json")
    assert {run["id"] for run in capture["runs"]} == {"baseline", "maker", "mechanic", "builder"}
    baseline = next(run for run in capture["runs"] if run["id"] == "baseline")
    mask_comparisons = 0
    for run in capture["runs"]:
        assert run["identity"]["cameraContractSha256"] == CAMERA_PIN
        assert run["views"] == baseline["views"] and len(run["views"]) == 22
        assert len(run["masks"]) == 9 and not run["errors"]
        if run["id"] != "baseline":
            for old, new in zip(baseline["masks"], run["masks"]):
                assert new["sha256"] == old["sha256"] and new["changedPixels"] == 0
                mask_comparisons += 1
    for source, pin in capture["sources"].items():
        assert sha(ROOT / source) == pin, source
    diagnostics = load("review-01/surface-diagnostics.json")
    assert len(diagnostics["rows"]) == 36
    for row in diagnostics["rows"]:
        assert row["before"]["foregroundEstimate"] > 0 and row["after"]["foregroundEstimate"] > 0
    panels = load("review-01/panels-receipt.json")
    assert panels["sourceSha256"] == sha(HERE / "assemble-comparisons.mjs")
    assert len(panels["files"]) == 20
    for source in HERE.glob("*.py"):
        ast.parse(source.read_text())
    # Negative tests modify only in-memory contracts, never retained outputs.
    negative = []
    for name, mutate in (
        ("altered-byte-count", lambda d: d["files"][0].update(bytes=1)),
        ("altered-file-hash", lambda d: d["files"][0].update(sha256="0"*64)),
        ("escaped-output-path", lambda d: d["files"][0].update(path="../outside")),
        ("changed-camera-pin", lambda d: d.update(cameraContractSha256="0"*64)),
        ("duplicate-output", lambda d: d["files"].append(copy.deepcopy(d["files"][0]))),
    ):
        altered = copy.deepcopy(data)
        mutate(altered)
        try:
            validate_inventory(altered)
        except AssertionError:
            negative.append(name)
        else:
            raise AssertionError(f"Accepted invalid inventory: {name}")
    result = {
        "status": "PASS package integrity/coverage; software reload warnings retained, not converted to passes",
        "inventorySha256": sha(path), "sourceSha256": sha(Path(__file__)),
        "pinnedFiles": len(data["files"]), "fixedViewsPerModel": 22,
        "zeroDifferenceMaskComparisons": mask_comparisons, "regionalDiagnostics": 36,
        "negativeCasesRejected": negative, "repeatabilityWarnings": data["repeatabilityWarnings"],
        "notRun": ["Root build/live exhibit byte parity", "Hardware/physical-device performance",
                   "Owner silhouette and whole-bird likeness acceptance"],
    }
    target = OUT / "final-check.json"
    with target.open("x") as f:
        f.write(json.dumps(result, indent=2)+"\n")
    print(json.dumps(result, indent=2), flush=True)


if __name__ == "__main__":
    main()
