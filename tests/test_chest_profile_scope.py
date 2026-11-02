import copy
import importlib.util
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]
SCOPE_PATH = ROOT / "scripts/chest-profile-scope.py"
SPEC = importlib.util.spec_from_file_location("chest_profile_scope", SCOPE_PATH)
SCOPE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SCOPE)


def record(kind="MESH", region="breast", era="maker", geometry="old"):
    return {
        "type": kind,
        "region": region,
        "role": "shell",
        "era": era,
        "identity": {
            "type": kind,
            "parent": "breastplate" if region == "breast" else "",
            "region": region,
            "role": "shell",
            "era": era,
            "materials": [{
                "name": f"{era}-shell",
                "surfaceEra": era,
                "surfaceRole": "shell",
            }],
        },
        "worldMatrix": [1.0] * 16,
        "geometryDigest": geometry if kind == "MESH" else None,
    }


class ChestProfileScopeTests(unittest.TestCase):
    def test_breast_and_neck_geometry_changes_are_allowed(self):
        baseline = {
            "breast-shell": record(region="breast"),
            "neck-shell": record(region="neck"),
            "back-shell": record(region="back"),
            "foot-shell": record(region="foot"),
            "leg-rig": record(kind="EMPTY", region="unclassified"),
        }
        proposed = copy.deepcopy(baseline)
        proposed["breast-shell"]["geometryDigest"] = "revised-breast"
        proposed["neck-shell"]["geometryDigest"] = "revised-neck"
        report = SCOPE.compare_scenes(baseline, proposed)
        self.assertTrue(report["pass"], report["failures"])
        self.assertEqual(report["changedMeshCountByRegion"], {"breast": 1, "neck": 1})

    def test_chest_mesh_transform_changes_are_allowed_and_reported(self):
        baseline = {"breast-shell": record(region="breast")}
        proposed = copy.deepcopy(baseline)
        proposed["breast-shell"]["worldMatrix"][12] = 0.1
        report = SCOPE.compare_scenes(baseline, proposed)
        self.assertTrue(report["pass"], report["failures"])
        self.assertEqual(
            report["changedChestTransforms"],
            [{"name": "breast-shell", "region": "breast"}],
        )

    def test_back_or_foot_geometry_changes_fail(self):
        for region in ("back", "foot"):
            with self.subTest(region=region):
                baseline = {f"{region}-shell": record(region=region)}
                proposed = copy.deepcopy(baseline)
                proposed[f"{region}-shell"]["geometryDigest"] = "altered"
                report = SCOPE.compare_scenes(baseline, proposed)
                self.assertFalse(report["pass"])
                self.assertEqual(report["unexpectedGeometryChanges"][0]["region"], region)

    def test_rig_transform_changes_fail_clearly(self):
        baseline = {"neck-rig": record(kind="EMPTY", region="unclassified")}
        proposed = copy.deepcopy(baseline)
        proposed["neck-rig"]["worldMatrix"][12] = 0.25
        report = SCOPE.compare_scenes(baseline, proposed)
        self.assertFalse(report["pass"])
        self.assertEqual(report["rigTransformChanges"], [{"name": "neck-rig"}])
        self.assertIn("non-mesh rig/object transforms changed", report["failures"])

    def test_protected_region_disappearance_is_reported(self):
        baseline = {"foot-shell": record(region="foot")}
        report = SCOPE.compare_scenes(baseline, {})
        self.assertFalse(report["pass"])
        self.assertEqual(
            report["disappearedProtectedRegions"],
            [{"region": "foot", "baselineMeshCount": 1, "proposedMeshCount": 0}],
        )

    def test_era_identity_change_fails_even_on_allowed_chest_mesh(self):
        baseline = {"breast-shell": record(region="breast", era="maker")}
        proposed = copy.deepcopy(baseline)
        proposed["breast-shell"]["era"] = "builder"
        proposed["breast-shell"]["identity"]["era"] = "builder"
        proposed["breast-shell"]["identity"]["materials"][0]["surfaceEra"] = "builder"
        proposed["breast-shell"]["identity"]["materials"][0]["name"] = "builder-shell"
        report = SCOPE.compare_scenes(baseline, proposed)
        self.assertFalse(report["pass"])
        self.assertTrue(report["eraIdentityChanges"])

    def test_added_or_removed_objects_fail(self):
        baseline = {"breast-shell": record(region="breast")}
        proposed = {
            **copy.deepcopy(baseline),
            "breast-shell-new": record(region="breast"),
        }
        report = SCOPE.compare_scenes(baseline, proposed)
        self.assertFalse(report["pass"])
        self.assertEqual(report["addedObjects"], ["breast-shell-new"])


if __name__ == "__main__":
    unittest.main()
