# Preservation check for the merged #163 verifier

On December 5, 2026, two local production builds compared baseline `754bfe7a28c3898c80e8e108103af47854fa906e` with the actual squash merge of [#163](https://github.com/OKHP3/murderbird-uncaged/pull/163), `f0c2b9b32cca031ad893427e7f2901dc2120ee9e`.

**Contract PASS** on all 11 checks. **Literal comparison FAIL** with 168 of 169 emitted paths byte-identical. Both builds emitted exactly the same paths. Only `release.json` differed. Its full file inventory, repository and status matched. The revision and observed working-tree state differed.

| Build | Git working tree at measurement | release.json bytes | SHA-256 |
|---|---|---:|---|
| Baseline | Dirty after the verifier copied verified media into its temporary worktree | 29,001 | `4a5d6e72987154115152520263ca7e9ad3c01309c9382235b66c37663a62c5bc` |
| #163 merge | Clean after checkout through Git LFS | 29,002 | `c00d1e22e528f58c5a66fe06b543cead88c08979bfbb16883a1f77fce0c9a28f` |

Both builds used Node 26.14.0, npm 12.2.3, Vite 8.4.1 and Three.js 0.187.0. Both emitted the pinned 36,267-byte Living Plates file with SHA-256 `dd1c0faf0b2f8778521d1d3f2b2c5a6d67dddbf0ad86ead72a636c5a54fc703f`.

## Recovering the build inputs

A Git checkout with LFS smudging disabled initially supplied pointers for all 114 required inputs. The input verifier reported zero verified files. The published inventory at revision `914956e32b5496600652ed2406b8a80e0eb1f857` supplied a matching byte count and SHA-256 for each input. The inspected inventory was 26,710 bytes, SHA-256 `ad34e97da74a4f0e01ed6a8733b1b61b7256a27806a9f3b2cc1116aa9858bcf1`. [Published release manifest](https://okhp3.github.io/murderbird-uncaged/release.json)

Each URL in [the retrieval table](retrieval.tsv) supplied bytes matching the corresponding repository pin before use. The 114 source paths totaled 403,607,607 bytes. A direct copy into the first checkout left Git reporting the hydrated files as modified. For the archived run, the verified objects were placed in the local LFS store and checked out through Git LFS. Git reported a clean candidate before verification. The baseline worktree used the copy operation built into the verifier. The emitted manifests retain both observed states.

## Reproducing and reading the results

Run the following from the exact #163 merge with the verified inputs checked out and the pinned Node and npm installed.

```sh
bash scripts/project-npm.sh ci
node v2/verify/preflight-preservation.mjs --installed
node v2/verify/run-preservation.mjs
```

The dependency install and preflight succeeded. The preservation runner exited 0. The inner literal comparison exited 1 as required to record the measured difference. Both builds emitted Vite's bundle-size warning.

| Archived evidence | Contents |
|---|---|
| [Install](install.txt) and [preflight](preflight.json) | Locked installation and six source/installed-lock checks |
| [Inputs](inputs.json) | Source path, verified bytes and SHA-256 for every reconstruction input |
| [Commands](commands.json) | Commands, working directories and observed exit codes |
| [Literal](literal.json) | Unmodified per-path comparison and both complete release manifests |
| [Result](result.json) | Contract checks, observed revisions and remaining differences |
| [SHA256SUMS](SHA256SUMS) | Digests of the evidence files, including the README |

The five command logs named in `commands.json` are archived alongside it as `command-1.txt` through `command-5.txt`. Their bytes are unchanged. The fifth command succeeded without output. To verify the archived files, run `sha256sum -c SHA256SUMS` in this directory.

This run measured local reconstruction of two specified revisions. Deployment and artistic acceptance remain separate decisions.
