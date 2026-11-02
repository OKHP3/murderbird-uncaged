"""Compare two Blender source scenes and enforce chest-profile edit scope.

Run with Blender:
  blender --background --python scripts/compare-chest-profile-review.py -- \
    --baseline path/to/clean-source.blend \
    --proposed path/to/chest-candidate.blend \
    --out path/to/regional-delta.json

Legacy MURDERBIRD_BASELINE_BLEND, MURDERBIRD_PROPOSED_BLEND, and
MURDERBIRD_SCOPE_OUT environment variables remain accepted.
"""

from pathlib import Path
import argparse
import json
import os
import runpy
import sys


ROOT = Path(__file__).resolve().parents[1]
SCOPE = runpy.run_path(str(ROOT / "scripts/chest-profile-scope.py"))


def _arguments():
    values = (
        sys.argv[sys.argv.index("--") + 1:]
        if "--" in sys.argv else sys.argv[1:]
    )
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--baseline",
        default=os.environ.get("MURDERBIRD_BASELINE_BLEND"),
        help="clean source-scene Blender file",
    )
    parser.add_argument(
        "--proposed",
        default=os.environ.get("MURDERBIRD_PROPOSED_BLEND"),
        help="candidate Blender file",
    )
    parser.add_argument(
        "--out",
        default=os.environ.get("MURDERBIRD_SCOPE_OUT"),
        help="JSON comparison report path",
    )
    args = parser.parse_args(values)
    missing = [
        label for label, value in (
            ("--baseline", args.baseline),
            ("--proposed", args.proposed),
            ("--out", args.out),
        ) if not value
    ]
    if missing:
        parser.error("required paths missing: " + ", ".join(missing))
    return args


def main():
    args = _arguments()
    import bpy

    baseline_path = SCOPE["resolve_path"](ROOT, args.baseline)
    proposed_path = SCOPE["resolve_path"](ROOT, args.proposed)
    report_path = SCOPE["resolve_path"](ROOT, args.out)
    for label, path in (("baseline", baseline_path), ("proposed", proposed_path)):
        if not path.is_file():
            raise FileNotFoundError(f"{label} Blender source scene not found: {path}")

    bpy.ops.wm.open_mainfile(filepath=str(baseline_path))
    baseline = SCOPE["capture_scene"](bpy)
    bpy.ops.wm.open_mainfile(filepath=str(proposed_path))
    proposed = SCOPE["capture_scene"](bpy)
    report = SCOPE["compare_scenes"](baseline, proposed)
    SCOPE["write_report"](report_path, report)
    print(SCOPE["summary"](report))
    print(json.dumps({
        "changedMeshCountByRegion": report["changedMeshCountByRegion"],
        "unexpectedGeometryChanges": len(report["unexpectedGeometryChanges"]),
        "rigTransformChanges": len(report["rigTransformChanges"]),
        "eraIdentityChanges": len(report["eraIdentityChanges"]),
        "addedObjects": len(report["addedObjects"]),
        "missingObjects": len(report["missingObjects"]),
        "disappearedProtectedRegions": report["disappearedProtectedRegions"],
        "report": str(report_path),
    }, indent=2))
    if not report["pass"]:
        raise RuntimeError(SCOPE["summary"](report))


if __name__ == "__main__":
    main()
