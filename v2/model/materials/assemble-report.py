"""Package self-contained laboratory evidence and editable maps for handoff."""
import base64
import hashlib
import html
import json
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "outputs"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    page = OUT / "surface-laboratory.html"
    archive = OUT / "material-source-pack.zip"
    inventory = OUT / "delivery-receipt.json"
    if any(p.exists() for p in (page, archive, inventory)):
        raise FileExistsError("Preserve the retained handoff")
    for required in ("maps-01/maps-receipt.json", "material-check.json",
                     "export-check.json", "swatches-receipt.json"):
        if not (OUT / required).is_file():
            raise FileNotFoundError(required)
    panels = []
    for mode in ("neutral", "exhibit"):
        data = base64.b64encode((OUT / f"swatches-{mode}.png").read_bytes()).decode()
        panels.append(f'<section><h2>{html.escape(mode.title())} laboratory light</h2>'
                      '<p>Columns: Head · Neck · Breast · Wings · Legs · Feet · Repair · Upgrade.<br>'
                      'Rows: Maker · Mechanic · Advanced. Test spheres only.</p>'
                      f'<img alt="Three rows of regional metal swatches in {mode} laboratory lighting" '
                      f'src="data:image/png;base64,{data}"></section>')
    text = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Three-era materials — laboratory evidence only</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#171d20;color:#e7e5df;
font:16px/1.55 system-ui,sans-serif}main{max-width:1500px;margin:auto;padding:clamp(16px,4vw,56px)}
h1{line-height:1.15;font-size:clamp(28px,4vw,46px)}h2{font-size:24px}
.status{border-left:4px solid #bd965a;padding:14px 20px;background:#252d30}
img{display:block;width:100%;height:auto;border:1px solid #3b464b}section{margin-top:36px}
li{margin:8px 0}code{overflow-wrap:anywhere}p{max-width:100ch}
</style><main><p>Material history · Unreviewed proposal</p>
<h1>Maker / Mechanic / Advanced</h1>
<div class="status"><strong>MAP AND SHADER VALIDATION ONLY — CHARACTER APPLICATION BLOCKED.</strong>
<p>The frozen secondary bird is absent from this task workspace. These spheres show editable
surface recipes, not MurderBird, not its silhouette and not fixed-camera before/after gains.</p></div>
<ul><li>168 authored maps: eight surfaces × three eras × seven channels, at 512 × 512.</li>
<li>Maker: worked bronze, no underwater patina, unlit optics.</li>
<li>Mechanic: inherited muted patina, darker rougher industrial repair metal, unlit optics.</li>
<li>Advanced: identical inherited shell and repair map bytes, selective sensor housing finish,
restrained orange optics. The ordinary spheres do not depict optic emission.</li>
<li>Normal, roughness, metallic and micro-cavity AO carry fine detail. Height is editable
source, never displacement. AO is not a character bake.</li></ul>
""" + "".join(panels) + """
<section><h2>What was checked</h2><p>All map byte/hash identities, PNG dimensions and CRCs,
determinism, normalized normals, packed ORM channel correspondence, inherited-map identity,
dark early-era optics, no body emission, no displacement, explicit region rejection, write-once
outputs, and stock glTF texture/optic export on separate test fixtures passed.</p>
<h2>What has not been checked</h2><p>No material was applied to the frozen bird.
The whole-bird pale-surface correction, six-region coverage, planar UV seams, body/neck and
leg/foot material boundaries, optical housing identification, exact exported triangles, and
fixed-camera neutral/exhibit gains remain unverified. Lighting here borrows the reference
palette but is not exposure-calibrated to the Three.js comparison renderer.</p>
<p>No source donor, forms, camera contract, viewer, live exhibit or global manifest was edited.
No dependency, service, LFS transfer or publication was used. Likeness is not accepted.</p>
</section></main></html>"""
    page.write_text(text)
    sources = sorted(p for p in HERE.iterdir() if p.suffix in (".py", ".json", ".md"))
    artifacts = sorted((OUT / "maps-01").rglob("*.png"))
    artifacts += [OUT / name for name in (
        "maps-01/maps-receipt.json", "material-check.json", "export-check.json",
        "swatches-receipt.json", "swatches-neutral.png", "swatches-exhibit.png",
        "surface-laboratory.html")]
    with zipfile.ZipFile(archive, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as package:
        for path in sources + artifacts:
            package.write(path, str(path.relative_to(HERE)))
    records = [
        {"path": str(p.relative_to(HERE.parents[2])), "bytes": p.stat().st_size, "sha256": sha(p)}
        for p in sources + [page, archive]
    ]
    receipt = {
        "status": "PARTIAL handoff; maps/shaders validated, character application and comparisons BLOCKED",
        "files": records, "sourceSha256": sha(Path(__file__)),
        "archiveContainsCharacter": False,
        "retention": "Excluded binaries are local, not merged or backed up by Git; download the package to retain them.",
    }
    inventory.write_text(json.dumps(receipt, indent=2)+"\n")
    print("DELIVERY_RECEIPT_WRITTEN", inventory, flush=True)


if __name__ == "__main__":
    main()
