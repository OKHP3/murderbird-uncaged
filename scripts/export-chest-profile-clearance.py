"""Compare chest-profile source invariants and export Blender scenes for motion checks.

Run with Blender 5.2.2 or newer:
  blender --background --python scripts/export-chest-profile-clearance.py -- \
    --baseline <baseline.blend> --candidate <candidate.blend> \
    --baseline-glb <baseline.glb> --candidate-glb <candidate.glb>
"""
import argparse
import hashlib
import json
import struct
import sys
from pathlib import Path

import bpy


MARKER = "CHEST_CLEARANCE_EXPORT_JSON:"
ROOT = Path(__file__).resolve().parents[1]
MIN_BLENDER_VERSION = (5, 2, 2)
PIVOT_NAMES = (
    "body", "breastplate", "neck", "head", "left-mantle", "right-mantle",
    "left-wing-shield", "right-wing-shield",
)
EXPECTED_PARENTS = {
    "breastplate": "body",
    "neck": "body",
    "head": "neck",
    "left-mantle": "body",
    "right-mantle": "body",
    "left-wing-shield": "left-mantle",
    "right-wing-shield": "right-mantle",
}


def parse_args():
    values = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--baseline", required=True)
    parser.add_argument("--candidate", required=True)
    parser.add_argument("--baseline-glb", required=True)
    parser.add_argument("--candidate-glb", required=True)
    return parser.parse_args(values)


def object_record(obj):
    region = str(obj.get("region", "unclassified"))
    role = str(obj.get("surfaceRole", ""))
    eras = str(obj.get("exteriorEras", ""))
    parent = obj.parent.name if obj.parent else None
    matrix = [float(value) for row in obj.matrix_world for value in row]
    digest = hashlib.sha256()
    digest.update(obj.type.encode())
    digest.update(obj.name.encode())
    digest.update((parent or "").encode())
    digest.update(f"{region}|{role}|{eras}".encode())
    digest.update(struct.pack("<16d", *matrix))
    if obj.type == "MESH":
        digest.update(struct.pack("<II", len(obj.data.vertices),
                                  len(obj.data.polygons)))
        for vertex in obj.data.vertices:
            digest.update(struct.pack(
                "<3d", *(float(value) for value in vertex.co)
            ))
        for polygon in obj.data.polygons:
            indices = tuple(polygon.vertices)
            digest.update(struct.pack("<I", len(indices)))
            digest.update(struct.pack(f"<{len(indices)}I", *indices))
    return {
        "name": obj.name,
        "type": obj.type,
        "parent": parent,
        "region": region,
        "role": role,
        "eras": eras,
        "matrix": matrix,
        "digest": digest.hexdigest(),
    }


def capture(path):
    bpy.ops.wm.open_mainfile(filepath=path)
    bpy.context.view_layer.update()
    return {obj.name: object_record(obj) for obj in bpy.data.objects}


def matrix_delta(first, second):
    return max(abs(a - b) for a, b in zip(first, second))


def display_path(path):
    resolved = Path(path).resolve()
    try:
        return resolved.relative_to(ROOT).as_posix()
    except ValueError:
        return str(resolved)


def export_scene(source, destination):
    bpy.ops.wm.open_mainfile(filepath=source)
    bpy.context.scene.frame_set(1)
    bpy.context.view_layer.update()
    result = bpy.ops.export_scene.gltf(
        filepath=destination,
        export_format="GLB",
        export_extras=True,
    )
    if "FINISHED" not in result:
        raise RuntimeError(f"Blender glTF export did not finish: {destination}")


def main():
    if bpy.app.version < MIN_BLENDER_VERSION:
        required = ".".join(str(part) for part in MIN_BLENDER_VERSION)
        raise RuntimeError(
            f"Blender {required} or newer is required for chest-clearance export; "
            f"detected Blender {bpy.app.version_string}."
        )
    args = parse_args()
    before = capture(args.baseline)
    after = capture(args.candidate)
    before_names, after_names = set(before), set(after)
    added = sorted(after_names - before_names)
    missing = sorted(before_names - after_names)
    changed = [
        after[name] for name in sorted(before_names & after_names)
        if before[name]["digest"] != after[name]["digest"]
    ]
    changed_counts = {}
    for row in changed:
        changed_counts[row["region"]] = changed_counts.get(row["region"], 0) + 1
    changed_non_mesh = [row["name"] for row in changed if row["type"] != "MESH"]
    unexpected_changes = [
        row["name"] for row in changed
        if row["region"] not in {"breast", "neck"}
    ]
    era_mismatches = sorted(
        name for name in before_names & after_names
        if before[name]["eras"] != after[name]["eras"]
    )
    parent_mismatches = sorted(
        name for name in before_names & after_names
        if before[name]["parent"] != after[name]["parent"]
    )

    pivots = {}
    for name in PIVOT_NAMES:
        if name not in before or name not in after:
            pivots[name] = {"status": "missing"}
            continue
        first, second = before[name], after[name]
        pivots[name] = {
            "status": "unchanged" if (
                first["parent"] == second["parent"]
                and matrix_delta(first["matrix"], second["matrix"]) <= 1e-9
            ) else "changed",
            "parent": second["parent"],
            "maxWorldMatrixDelta": matrix_delta(
                first["matrix"], second["matrix"]
            ),
        }

    back_before = [
        (name, row["digest"]) for name, row in sorted(before.items())
        if row["type"] == "MESH" and row["region"] == "back"
    ]
    back_after = [
        (name, row["digest"]) for name, row in sorted(after.items())
        if row["type"] == "MESH" and row["region"] == "back"
    ]
    back_hash_before = hashlib.sha256(
        json.dumps(back_before, separators=(",", ":")).encode()
    ).hexdigest()
    back_hash_after = hashlib.sha256(
        json.dumps(back_after, separators=(",", ":")).encode()
    ).hexdigest()

    era_counts = {}
    for label, records in (("baseline", before), ("candidate", after)):
        counts = {}
        for row in records.values():
            if row["type"] != "MESH" or row["region"] not in {
                "breast", "neck", "shoulder", "wing"
            }:
                continue
            for era in filter(None, (part.strip().lower()
                                     for part in row["eras"].split(","))):
                key = f"{row['region']}:{era}"
                counts[key] = counts.get(key, 0) + 1
        era_counts[label] = dict(sorted(counts.items()))

    expected_parent_mismatches = {
        name: {
            "expected": parent,
            "actual": after.get(name, {}).get("parent"),
        }
        for name, parent in EXPECTED_PARENTS.items()
        if after.get(name, {}).get("parent") != parent
    }
    pivot_failures = {
        name: value for name, value in pivots.items()
        if value["status"] != "unchanged"
    }
    rear_unchanged = back_before == back_after
    regions_ok = (
        set(changed_counts).issubset({"breast", "neck"})
        and not changed_non_mesh
        and not unexpected_changes
        and not added
        and not missing
    )
    static_ok = (
        regions_ok
        and not era_mismatches
        and not parent_mismatches
        and not expected_parent_mismatches
        and not pivot_failures
        and rear_unchanged
    )
    summary = {
        "status": "passed" if static_ok else "failed",
        "blenderVersion": bpy.app.version_string,
        "sourceComparison": {
            "baseline": display_path(args.baseline),
            "candidate": display_path(args.candidate),
            "baselineObjects": len(before),
            "candidateObjects": len(after),
            "changedMeshCountByRegion": dict(sorted(changed_counts.items())),
            "changedNonMeshObjects": changed_non_mesh,
            "unexpectedChangedObjects": unexpected_changes,
            "addedObjects": added,
            "missingObjects": missing,
        },
        "rigInvariants": {
            "pivots": pivots,
            "pivotFailures": pivot_failures,
            "expectedParentOwnership": EXPECTED_PARENTS,
            "parentMismatches": parent_mismatches,
            "expectedParentMismatches": expected_parent_mismatches,
            "cervicalUpperPresent": {
                "baseline": "cervical-upper" in before,
                "candidate": "cervical-upper" in after,
            },
        },
        "eraEligibility": {
            "unchangedForEveryObject": not era_mismatches,
            "mismatchedObjects": era_mismatches,
            "eligibleMeshCounts": era_counts,
        },
        "rearContour": {
            "region": "back",
            "baselineMeshCount": len(back_before),
            "candidateMeshCount": len(back_after),
            "baselineSha256": back_hash_before,
            "candidateSha256": back_hash_after,
            "unchanged": rear_unchanged,
        },
    }
    if not static_ok:
        raise RuntimeError(
            "Source invariants failed: " +
            json.dumps(summary, separators=(",", ":"))
        )

    export_scene(args.baseline, args.baseline_glb)
    export_scene(args.candidate, args.candidate_glb)
    print(MARKER + json.dumps(summary, separators=(",", ":")))


main()
