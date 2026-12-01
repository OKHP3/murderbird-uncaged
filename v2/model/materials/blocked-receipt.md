# Era surfaces — blocked input receipt

## Resolution — 2026-12-01

The owner supplied rebuilt secondary outputs, explicitly identified them as
**not the original bytes**, and authorized their use for materials and
fixed-camera comparisons. All three replacement byte counts and hashes were
verified. The current input contract is `input-refreeze.json`; the applicator
pins those exact files, including the build receipt. The geometry lane's
`geometry-handoff.md` contains the matching refreeze note.

**The missing-input blocker below is resolved.** It is retained as historical
evidence only; its old pins are not current inputs. The owner-approved material
laboratory remains frozen. New era-native/GLB derivatives and their comparisons
are separate from that laboratory. Rebuilt silhouette and whole-bird likeness
are not thereby accepted.

---

## Historical blocker (superseded by the refreeze above)

## Status

**PARTIALLY IMPLEMENTED / NOT COMPLETE.** Regional texture sets, shader/export
tests and laboratory swatches have now been produced independently; see
`README.md` and `outputs/`. No character material derivative, native export
or whole-bird before/after render has been produced. No whole-bird artistic
improvement is claimed.

The assigned surface lane is activated, but its required frozen secondary
geometry binaries are absent from this fork. The geometry handoff explicitly
requires receiving and verifying the retained native, not rebuilding or
substituting an older donor. The execution plan requires stopping on an
unavailable required input.

## Checked inputs

Checkout inspected: `a4fb68c881c5ece9469f3693c06c94825e942b55`.
Entry working tree was clean. A workspace-wide filename search, excluding
Git internals and dependencies, found none of the three secondary outputs
listed below. `v2/model/secondary/outputs/` itself is absent.

Required transfer from the geometry-producing workspace, using the paths and
pins already declared in `../secondary/geometry-handoff.md`:

| Repository-relative destination | Bytes | Expected SHA-256 |
|---|---:|---|
| `v2/model/secondary/outputs/secondary-01.blend` | 5744910 | `dab487fa402ad11dc2ef2b282009567516fe7b974548df19c6f41a430db42e10` |
| `v2/model/secondary/outputs/secondary-01.glb` | 16918108 | `5f16bf0b6332e9a7fefdd618f2f9a031586b1b7020f23e9b500d422c5e91db24` |
| `v2/model/secondary/outputs/secondary-01-build.json` | unknown | unknown; obtain the producer's retained receipt and verify its model/input pins |

The native and GLB are needed for material editing and exact exported-baseline
comparison respectively. The build receipt records regional object membership
and the retained input identities. Unknown receipt identity is not a pass.

Available tracked contracts were read and hashed:

| Input | SHA-256 |
|---|---|
| `v2/model/secondary/secondary-01.json` | `39257a70c62c44c4b61bddff3de499ad2421ca3156a87a9c7078db7c639a56ab` |
| `v2/model/secondary/geometry-handoff.md` | `b85f47a7e212f385983e27b809c9bc5f3bf7b19e1039aeb78df918daba523649` |
| `v2/reference/look-bible.md` | `2dc7110802c334b9d7104f20b2c211ceee560bb1c2829899407ddb47558b1832` |
| `v2/reference/manifest.json` | `50a50857244a2152a1b2db065feba37644b2a36cfe0587a5935241f49527d0a3` |
| `v2/compare/contract.json` | `6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae` |

## Validation and boundaries

- **PASS:** tracked manifest and handoff agree on the frozen GLB identity.
- **PASS:** existing Git and deployment exclusion rules cover
  `v2/model/**/outputs/`; `git check-ignore` confirms the materials output leaf.
- **BLOCKED:** native/GLB identity and native openability; required bytes absent.
- **PASS independent authoring:** 168 regional texture maps, all 24 regional
  shader graphs, three-era optics and stock glTF texture export on isolated
  test fixtures; exact Mechanic/Advanced inherited map identity.
- **NOT RUN:** character material application, exported geometry equivalence,
  six-region bird surface review and fixed-camera neutral/exhibit evidence.
- **NOT RUN:** root builds/browser/runtime checks; no application or asset
  reference changed, and downstream exhibit verification owns that work.
- Only materials-lane authoring sources, receipts and excluded outputs were
  added. No original source, donor, geometry,
  camera, viewer, global manifest, dependency, service or LFS change.
- No billing/mode selection or publication action was taken. Actual mode and
  billed cost remain unknown.

## Exact next action

Coordinator: transfer the three retained outputs from the geometry-producing
workspace without regenerating them or committing the binaries. Supply the
producer receipt's identity. Resume this task only after checking those bytes.
Then create a separate material derivative under `v2/model/materials/outputs/`,
preserving geometry and cameras and producing all three eras' fixed-view
before/after evidence. The primary head-outline drift and chest crease remain
disclosed geometry limitations, not defects to conceal with materials.

The existing downstream exhibit verification and owner-review packaging cover
the planned next steps; no overlapping follow-up tasks were proposed.
