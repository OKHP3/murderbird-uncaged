# Living Plates authoring environment

This Linux x86_64 environment installs the six packages imported by the plate producer and pins their transitive dependencies and wheel hashes in `uv.lock`. It supports CPython 3.12–3.14. ONNX Runtime 1.32.0 publishes wheels through 3.14. The weekly compatibility probe checks the newest stable CPython against all six current PyPI wheel sets on Linux. A compatible candidate must also resolve the complete binary lock and produce and decode all 12 layers in isolation. Only then does the updater propose the wider interpreter range and lock for review. CI reads its matrix from that range.

From the repository root, exercise inference, layer generation, WebP encoding and image read-back using four synthetic images and the local ONNX fixture:

```sh
uv run --locked --project tooling/production-python --python 3.14 python tooling/production-python/smoke.py
```

For a new authoring run, hydrate the source images referenced in `records/living-plates-2026-11-14.json`. Supply a reviewed ONNX file and a fresh output directory, for example:

```sh
uv run --locked --project tooling/production-python --python 3.14 python scripts/build-living-plates.py \
  --model /path/to/depth-anything-v2-small.onnx --output-dir /tmp/new-plates
```

Run `python3 tooling/production-python/probe.py` to check interpreter support. Missing compatible wheels defer the update with package names. Network errors, failed solves and failed smoke checks exit unsuccessfully.

Refresh dependencies with `uv lock --upgrade --directory tooling/production-python` and run the smoke test. The dependency declarations permit stable major upgrades, and the checked-in lock fixes the exact wheels for each authoring run. The model and the historical production record have independent asset provenance.
