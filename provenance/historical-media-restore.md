# Restoring retained historical media

The three retained import ledgers pin the source commit, source-relative path,
byte count, and SHA-256 for each imported file. If a fresh checkout contains
Git LFS pointer files or is missing these payloads, restore them with:

```sh
npm run restore:media
```

The restore uses GitHub's public media endpoint first, then the public raw-file
endpoint for sources not stored in Git LFS. It does not use the destination
repository's Git LFS credentials or the Replit internal backup. Each response
is downloaded to a temporary file, checked against the exact manifest byte
count and SHA-256, then atomically replaces the destination. LFS pointer text,
failed downloads, and mismatched payloads are never accepted as restored.

The full independent integrity check remains:

```sh
python3 scripts/verify-media-import.py
```

For targeted recovery, pass `--only path/to/file` to
`scripts/restore-media-import.py`. The default source repository for the CG
production ledger is `OKHP3/murderbird-uncaged`; the OverKill Hill and Skillz
ledgers each name their own source repository.
