import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("runtime_versions", ROOT / "scripts/update-runtime-versions.py")
runtime = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runtime)


class RuntimeVersionsTest(unittest.TestCase):
    def setUp(self):
        self.feeds = {
            runtime.NODE_RELEASES: '[{"version":"v27.1.0-rc.1"},{"version":"v26.14.0"},{"version":"v26.9.0"}]',
            runtime.NPM_RELEASE: '{"version":"12.2.3"}',
            runtime.PYTHON_RELEASES: 'Download Python 3.16.0a1 Download Python 3.15.2',
            runtime.MODULES: """modulesList = [
              (import ./nodejs { nodejs = nodejs-28; })
              (import ./nodejs { nodejs = nodejs-26; })
              (import ./nodejs { nodejs = pkgs-master.nodejs_24; })
              (import ./python-base { python = pkgs.python313; })
              (import ./python { python = pkgs.python315; })
            ];""",
            runtime.CHANNELS: '{"nixpkgs-25.05": {}, "nixpkgs-25.11": {}, "nixpkgs-unstable": {}}',
        }

    def test_uses_published_stable_versions_and_actual_module_families(self):
        self.assertEqual(runtime.stable_targets(self.feeds.__getitem__, lambda ch: ch == '25.11'),
                         dict(node='26.14.0', npm='12.2.3', python='3.15.2', node_module='26',
                              python_module='3.13', channel='25.11'))

    def test_refuses_unpublished_channel_or_unstable_npm_tag(self):
        with self.assertRaisesRegex(ValueError, 'archive'):
            runtime.stable_targets(self.feeds.__getitem__, lambda _: False)
        self.feeds[runtime.NPM_RELEASE] = '{"version":"13.0.0-beta.1"}'
        with self.assertRaisesRegex(ValueError, 'stable'):
            runtime.stable_targets(self.feeds.__getitem__, lambda _: True)

    def test_future_major_updates_matching_engine_and_lock_only_once(self):
        target = runtime.stable_targets(self.feeds.__getitem__, lambda _: True)
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp)
            pins = {'.nvmrc': '24.1.0\n', '.python-version': '3.13.1\n',
                    '.replit': 'modules = ["nodejs-24", "web", "python-base-3.12"]\n[nix]\nchannel = "stable-25_05"\n',
                    'package.json': json.dumps({'packageManager': 'npm@11.1.0', 'engines': {'node': '>=24 <26'}}),
                    'package-lock.json': json.dumps({'packages': {'': {'engines': {'node': '>=24 <26'}}}})}
            for name, content in pins.items():
                (path / name).write_text(content)
            updates = runtime.proposals(path, target)
            self.assertEqual(set(updates), set(pins))
            self.assertIn('"node": ">=24 <27"', updates['package-lock.json'])
            self.assertIn('nodejs-26', updates['.replit'])
            self.assertIn('python-base-3.13', updates['.replit'])
            self.assertIn('stable-25_11', updates['.replit'])
            for name, content in updates.items():
                (path / name).write_text(content)
            self.assertEqual(runtime.proposals(path, target), {})
            with self.assertRaisesRegex(ValueError, 'downgrade'):
                runtime.proposals(path, {**target, 'node': '24.9.1'})


if __name__ == '__main__':
    unittest.main()
