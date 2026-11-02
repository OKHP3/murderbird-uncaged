"""Source-scene capture and scope rules for chest-profile revisions.

This is a geometry-scope regression check only. It does not test clearance,
collision, articulation, surface quality, or artistic acceptance.
"""

import hashlib
import json
import struct


ALLOWED_GEOMETRY_REGIONS = frozenset({"breast", "neck"})
PROTECTED_REGIONS = ("back", "foot", "leg", "pelvis", "shoulder", "wing")


def _digest_mesh(mesh):
    digest = hashlib.sha256()
    digest.update(struct.pack("<II", len(mesh.vertices), len(mesh.polygons)))
    digest.update(struct.pack("<I", len(mesh.edges)))
    for vertex in mesh.vertices:
        digest.update(struct.pack("<3d", *(float(value) for value in vertex.co)))
    for edge in mesh.edges:
        digest.update(struct.pack("<2I", *(int(value) for value in edge.vertices)))
    for polygon in mesh.polygons:
        indices = tuple(int(value) for value in polygon.vertices)
        digest.update(struct.pack("<I", len(indices)))
        if indices:
            digest.update(struct.pack(f"<{len(indices)}I", *indices))
        digest.update(struct.pack("<I", int(polygon.material_index)))
    return digest.hexdigest()


def _material_identity(obj):
    materials = []
    if obj.type != "MESH":
        return materials
    for slot in obj.material_slots:
        material = slot.material
        if material is None:
            materials.append(None)
        else:
            materials.append({
                "name": material.name,
                "surfaceEra": str(material.get("surfaceEra", "")),
                "surfaceRole": str(material.get("surfaceRole", "")),
            })
    return materials


def capture_scene(bpy_module):
    """Capture object identity, transforms, era tags, and mesh data."""
    records = {}
    for obj in bpy_module.data.objects:
        identity = {
            "type": obj.type,
            "parent": obj.parent.name if obj.parent else "",
            "region": str(obj.get("region", "unclassified")),
            "role": str(obj.get("surfaceRole", "")),
            "era": str(obj.get("exteriorEras", "")),
            "materials": _material_identity(obj),
        }
        records[obj.name] = {
            "type": obj.type,
            "region": identity["region"],
            "role": identity["role"],
            "era": identity["era"],
            "identity": identity,
            "worldMatrix": [
                float(value) for row in obj.matrix_world for value in row
            ],
            "geometryDigest": (
                _digest_mesh(obj.data) if obj.type == "MESH" else None
            ),
        }
    return records


def _region_counts(records):
    counts = {}
    for record in records.values():
        if record["type"] == "MESH":
            region = record["region"]
            counts[region] = counts.get(region, 0) + 1
    return counts


def compare_scenes(baseline, proposed):
    """Return a report; only breast/neck mesh geometry may differ."""
    baseline_names = set(baseline)
    proposed_names = set(proposed)
    added_names = sorted(proposed_names - baseline_names)
    missing_names = sorted(baseline_names - proposed_names)

    identity_changes = []
    era_identity_changes = []
    changed_meshes = []
    changed_chest_transforms = []
    unexpected_geometry_changes = []
    rig_transform_changes = []
    other_mesh_transform_changes = []

    for name in sorted(baseline_names & proposed_names):
        before = baseline[name]
        after = proposed[name]

        if before["identity"] != after["identity"]:
            change = {
                "name": name,
                "baseline": before["identity"],
                "proposed": after["identity"],
            }
            identity_changes.append(change)
            for field in ("era", "role", "materials"):
                if before["identity"].get(field) != after["identity"].get(field):
                    era_identity_changes.append({
                        "name": name,
                        "field": field,
                        "baseline": before["identity"].get(field),
                        "proposed": after["identity"].get(field),
                    })

        transform_changed = before["worldMatrix"] != after["worldMatrix"]
        geometry_changed = (
            before["geometryDigest"] != after["geometryDigest"]
        )
        same_mesh_identity = (
            before["type"] == "MESH"
            and after["type"] == "MESH"
            and before["region"] == after["region"]
            and before["region"] in ALLOWED_GEOMETRY_REGIONS
        )

        if before["type"] != "MESH" or after["type"] != "MESH":
            if transform_changed:
                rig_transform_changes.append({"name": name})
            continue

        if transform_changed and not same_mesh_identity:
            other_mesh_transform_changes.append({
                "name": name,
                "region": after["region"],
            })
        elif transform_changed:
            changed_chest_transforms.append({
                "name": name,
                "region": after["region"],
            })

        if geometry_changed:
            change = {
                "name": name,
                "region": after["region"],
                "baselineRegion": before["region"],
            }
            if same_mesh_identity:
                changed_meshes.append(change)
            else:
                unexpected_geometry_changes.append(change)

    baseline_counts = _region_counts(baseline)
    proposed_counts = _region_counts(proposed)
    disappeared_protected_regions = [
        {
            "region": region,
            "baselineMeshCount": baseline_counts.get(region, 0),
            "proposedMeshCount": proposed_counts.get(region, 0),
        }
        for region in PROTECTED_REGIONS
        if baseline_counts.get(region, 0) > 0
        and proposed_counts.get(region, 0) == 0
    ]

    failures = []
    if unexpected_geometry_changes:
        failures.append("mesh geometry changed outside breast/neck")
    if added_names:
        failures.append("objects were added; chest revisions must preserve era/object identity")
    if missing_names:
        failures.append("objects were removed; chest revisions must preserve era/object identity")
    if rig_transform_changes:
        failures.append("non-mesh rig/object transforms changed")
    if other_mesh_transform_changes:
        failures.append("mesh transforms changed outside breast/neck")
    if identity_changes:
        failures.append("object identity, region, parent, role, era, or material identity changed")
    if disappeared_protected_regions:
        failures.append("a protected region disappeared")

    return {
        "schema": "chest-profile-scope/v2",
        "pass": not failures,
        "allowedGeometryRegions": sorted(ALLOWED_GEOMETRY_REGIONS),
        "protectedRegions": list(PROTECTED_REGIONS),
        "baselineMeshCountsByRegion": dict(sorted(baseline_counts.items())),
        "proposedMeshCountsByRegion": dict(sorted(proposed_counts.items())),
        "changedMeshes": changed_meshes,
        "changedMeshCountByRegion": _count_by_region(changed_meshes),
        "changedChestTransforms": changed_chest_transforms,
        "unexpectedGeometryChanges": unexpected_geometry_changes,
        "rigTransformChanges": rig_transform_changes,
        "otherMeshTransformChanges": other_mesh_transform_changes,
        "identityChanges": identity_changes,
        "eraIdentityChanges": era_identity_changes,
        "addedObjects": added_names,
        "missingObjects": missing_names,
        "disappearedProtectedRegions": disappeared_protected_regions,
        "failures": failures,
        "limits": [
            "Compares saved source-scene object identity, transforms, and mesh vertices/topology.",
            "Only breast/neck mesh geometry and transforms may change; object inventory and era/material identity must remain exact.",
            "This is not a clearance, collision, articulation, surface-quality, or artistic-acceptance test.",
        ],
    }


def _count_by_region(changes):
    counts = {}
    for change in changes:
        region = change["region"]
        counts[region] = counts.get(region, 0) + 1
    return dict(sorted(counts.items()))


def summary(report):
    if report["pass"]:
        return (
            "Chest-profile scope check passed: "
            f'{len(report["changedMeshes"])} mesh geometries changed, '
            f'{len(report["changedChestTransforms"])} chest mesh transforms changed, '
            f'{len(report["rigTransformChanges"])} rig transforms changed, '
            f'{len(report["addedObjects"])} objects added, '
            f'{len(report["missingObjects"])} objects removed.'
        )
    return "Chest-profile scope check failed: " + "; ".join(report["failures"]) + "."


def resolve_path(root, value):
    from pathlib import Path

    path = Path(value)
    return path if path.is_absolute() else root / path


def write_report(path, report):
    from pathlib import Path

    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(report, indent=2) + "\n")
    return target
