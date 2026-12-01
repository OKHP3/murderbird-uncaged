"""Material-lane inventory and self-contained final visual review.

Does not edit the global manifest, original laboratory package, geometry lane,
viewer or camera contract. Binary outputs remain excluded from Git/deployment.
"""
import base64
import hashlib
import html
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = HERE / "outputs"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def record(path, kind):
    return {"path": str(path.relative_to(ROOT)), "bytes": path.stat().st_size,
            "sha256": sha(path), "kind": kind}


def main():
    target = HERE / "materials-01.json"
    page = OUT / "surface-review.html"
    if target.exists() or page.exists():
        raise FileExistsError("Preserve the frozen material delivery")
    load = lambda name: json.loads((OUT / name).read_text())
    geometry = load("geometry-check.json")
    natives = load("native-check.json")
    packing = load("packed-natives.json")
    captures = load("capture-02/receipt.json")
    panels = load("review-01/panels-receipt.json")
    diagnostics = load("review-01/surface-diagnostics.json")
    warnings = [
        {"id": run["id"], **run["repeatability"]}
        for run in captures["runs"] if not run["repeatability"]["exactReloadPixels"]
    ]
    pictures = []
    for name, caption in (
        ("all-eras-neutral", "Fixed canon camera, neutral light: before, Maker, Mechanic, Advanced."),
        ("all-eras-exhibit", "Same camera and geometry under the frozen exhibit light."),
        ("maker-hero", "Maker: newly worked metal and dark optics. Art / before / after."),
        ("mechanic-hero", "Mechanic: inherited patina and rougher corroded repairs. Art / before / after."),
        ("builder-hero", "Advanced: inherited shell retained, selective housing upgrades and small orange optics."),
        ("builder-head", "The July camera is head-only. No camera or head-geometry change."),
    ):
        path = OUT / f"review-01/{name}.png"
        data = base64.b64encode(path.read_bytes()).decode()
        pictures.append(f'<figure><img src="data:image/png;base64,{data}" alt="{html.escape(caption)}">'
                        f'<figcaption>{html.escape(caption)}</figcaption></figure>')
    rows = []
    for m in diagnostics["rows"]:
        rows.append("<tr>" + "".join(
            f"<td>{html.escape(str(value))}</td>" for value in
            (m["era"], m["lighting"], m["region"],
             f'{m["before"]["paleFraction"]*100:.2f}%',
             f'{m["after"]["paleFraction"]*100:.2f}%',
             f'{m["after"]["darkFraction"]*100:.2f}%')) + "</tr>")
    repeat = "".join(
        f'<li>{html.escape(w["id"])}: {w["changedPixels"]} / 432,000 pixels changed after reload; '
        f'maximum channel difference {w["maxChannelDifference"]} / 255. Exact repeatability did not pass.</li>'
        for w in warnings) or "<li>All reload pixels matched exactly.</li>"
    text = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Three-era materials — fixed-geometry review candidate</title>
<style>:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#171c20;color:#ece9df;
font:16px/1.55 system-ui,sans-serif}main{max-width:1500px;margin:auto;padding:clamp(16px,4vw,48px)}
h1{font-size:clamp(28px,4vw,44px);line-height:1.15}h2{margin-top:36px}
.notice{padding:16px 22px;border-left:4px solid #be985d;background:#262f33}
figure{margin:28px 0}img{display:block;width:100%;height:auto}figcaption{padding:10px 0;color:#c9c4b7}
li{margin:7px 0}code{overflow-wrap:anywhere}.table{overflow:auto}table{border-collapse:collapse;min-width:700px}
th,td{text-align:left;padding:7px 14px;border-bottom:1px solid #3d474b;font-size:14px}
p{max-width:100ch}</style><main><p>Surface lane · Refrozen input · Unreviewed whole-bird candidate</p>
<h1>One inherited body, three material histories</h1>
<div class="notice"><strong>The material laboratory is approved for use.
The finished bird and rebuilt silhouette are not artistically accepted.</strong>
<p>All three replacement input hashes were verified. These images show actual material
derivatives of the owner-supplied rebuilt secondary model, not laboratory spheres or an older donor.</p></div>
<ul><li>672 mesh nodes and 382,790 oriented triangles match the refrozen GLB exactly in all three eras.</li>
<li>Native geometry, transforms and camera data match exactly. Each editable delivery packs 24 texture images.</li>
<li>One unchanged W2 camera contract: 22 views per model, six regions in both lights and all eight angles.</li>
<li>All nine silhouette masks match exactly in each era. No per-era scaling, recropping, relighting or geometry edits.</li>
<li>168 source maps; tangent normals, roughness, metallic and micro-cavity AO carry detail. No displacement or new internals.</li></ul>
""" + "".join(pictures) + """
<h2>Remaining visible surface and shape limits</h2>
<ul><li>Metallic reflections can still create bright head-cap and plate highlights; these are not pale albedo resets.</li>
<li>Neck, leg recesses and toe contact surfaces remain quite dark under the locked lighting. Side views and region sheets
must be judged with that limitation visible, not exposure-corrected away.</li>
<li>Patina tiles and dominant-face UV projection can read as directional streaks or seams. The inherited shoulder
repair is localized and may be partly occluded in the canon view.</li>
<li>Advanced shell maps are deliberately identical to Mechanic. The optic and existing sensor housings, not a clean body
replacement, provide the selective upgrade.</li>
<li>The original head outline, chest crease, cap artifacts and thigh/wing occlusion remain geometry issues.
Materials neither repaired nor artistically approved them.</li></ul>
<h2>Software-render repeatability</h2><p>Camera matrices, geometry and silhouette masks passed exact comparisons.
The first capture attempt was retained after a textured reload difference. The bounded second attempt is delivered;
no third attempt or tolerance-based exact-pass claim was made.</p><ul>""" + repeat + """
</ul><p>All captures use Chromium/SwiftShader. They are not hardware-GPU performance or physical-device measurements.</p>
<h2>Regional pale/dark diagnostics</h2><p>These are surface checks, not likeness scores or anatomical segmentation.
The fixed rectangular foreground estimate excludes near-background pixels. “Pale” means minimum sRGB channel ≥180
and channel spread ≤45; “dark” means maximum channel ≤18. Bright reflections and shadowed gaps can meet those tests.</p>
<div class="table"><table><thead><tr><th>Era</th><th>Light</th><th>Region</th>
<th>Before pale</th><th>After pale</th><th>After dark</th></tr></thead><tbody>""" + "".join(rows) + """
</tbody></table></div><h2>Handoff and retention</h2>
<p>All-era hero/head sheets, six-region before/after sheets, matched eight-angle sheets, exact geometry/native checks,
capture receipts and editable sources are indexed in <code>v2/model/materials/materials-01.json</code>.
The portable natives end in <code>-packed.blend</code>; runtime derivatives end in <code>.glb</code>.
The earlier unbundled natives and failed checks are retained but are not the portable delivery.</p>
<p>Native, GLB, texture and render bytes remain local and excluded from Git/deployment; their hashes are not a backup.
The coordinator must retain or transfer them before retiring this workspace. No live exhibit, viewer, source geometry,
shared camera or global manifest was edited; no publication or new dependency/service was used.</p></main></html>"""
    page.write_text(text)
    files = []
    for p in sorted(HERE.iterdir()):
        if p.suffix in (".py", ".mjs", ".json", ".md") and p != target:
            files.append(record(p, "editable-source-or-contract"))
    for r in geometry["eras"]:
        files.append(record(ROOT / r["path"], "runtime-glb"))
    for r in natives["eras"]:
        files.append(record(ROOT / r["path"], "portable-native"))
    for f in load("maps-01/maps-receipt.json")["files"]:
        files.append(record(ROOT / f["path"], "texture-map"))
    for f in captures["files"]:
        files.append(record(ROOT / f["path"], "fixed-camera-evidence"))
    for f in panels["files"]:
        files.append(record(ROOT / f["path"], "comparison-sheet"))
    for relative in ("maps-01/maps-receipt.json", "geometry-check.json", "native-check.json", "packed-natives.json",
                     "capture-02/receipt.json", "review-01/panels-receipt.json",
                     "review-01/surface-diagnostics.json", "review-01/regions.csv", "surface-review.html"):
        files.append(record(OUT / relative, "receipt-or-report"))
    artifact = {
        "schemaVersion": 1, "id": "materials-01",
        "status": "Three-era material review candidate; laboratory approved, whole-bird likeness NOT ACCEPTED",
        "inputs": json.loads((HERE / "input-refreeze.json").read_text()),
        "cameraContractSha256": sha(ROOT / "v2/compare/contract.json"),
        "lookBibleSha256": sha(ROOT / "v2/reference/look-bible.md"),
        "producerSourceNote": "Exact source hashes bind this delivery. Coordinator must add the eventual producer commit; none is guessed.",
        "eras": geometry["eras"], "editableNatives": natives["eras"], "files": files,
        "repeatabilityWarnings": warnings,
        "iteration": "One material application; two bounded capture attempts; no third capture or extra material iteration.",
        "retention": "Binary files are excluded from Git and deployment; local bytes require coordinator retention/transfer.",
        "limits": ["Rebuilt input is not original-byte recovery", "No artistic likeness or rebuilt-silhouette acceptance",
                   "Micro-cavity AO is not character-baked occlusion", "Root/live-exhibit verification belongs to downstream QA"]
    }
    with target.open("x") as f:
        f.write(json.dumps(artifact, indent=2)+"\n")
    print("MATERIAL_DELIVERY_WRITTEN", target, len(files), "pinned files", flush=True)


if __name__ == "__main__":
    main()
