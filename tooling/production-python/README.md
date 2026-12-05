# Living Plates authoring environment

This Linux x86_64 environment installs the six packages imported by the plate producer and pins their transitive dependencies and wheel hashes in `uv.lock`. It supports CPython 3.12–3.14. ONNX Runtime 1.32.0 publishes wheels through 3.14. Extend the interpreter range and CI matrix when the dependency set has binary support for a new minor.

From the repository root, exercise inference, layer generation, WebP encoding and image read-back using four synthetic images and the local ONNX fixture:

```sh
uv run --locked --project tooling/production-python --python 3.14 python tooling/production-python/smoke.py
```

For a new authoring run, hydrate the source images referenced in `records/living-plates-2026-11-14.json`. Supply a reviewed ONNX file and a fresh output directory, for example:

```sh
uv run --locked --project tooling/production-python --python 3.14 python scripts/build-living-plates.py \
  --model /path/to/depth-anything-v2-small.onnx --output-dir /tmp/new-plates
```

Refresh with `uv lock --upgrade --directory tooling/production-python` and run the smoke test. The dependency declarations permit stable major upgrades, and the checked-in lock fixes the exact wheels for each authoring run. The model and the historical production record have independent asset provenance.
