#!/usr/bin/env python3
"""Acquire only plan-pinned originals, capture deterministic frames, or verify offline."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import urllib.request
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parents[2]
HERE = ROOT / "v2/reference"
BIN = HERE / "binaries"
MANIFEST = HERE / "manifest.json"
BASE = "https://okhp3.github.io/murderbird-uncaged/"
IDS = ["locked-canon", "candidate03", "july-head", "maker", "mechanic", "builder", "first-choice"]
SCOPES = [
    "full-bird canon", "prior common body; subordinate to locked-canon",
    "head identity only; body and hanging wing train excluded",
    "Maker finish", "Mechanic finish", "Advanced finish; builder is the retained key",
    "surface continuity and screen presence only; not motion or geometry authority",
]


def run(*args):
    return subprocess.check_output(args, cwd=ROOT, text=True).strip()


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def receipt(path, **extra):
    return {"path": str(path.relative_to(ROOT)), "bytes": path.stat().st_size,
            "sha256": digest(path), **extra}


def excluded():
    probe = "v2/reference/binaries/exclusion-probe.png"
    assert run("git", "check-ignore", probe) == probe
    lines = (ROOT / ".replitignore").read_text().splitlines()
    assert "v2/reference/binaries/" in lines, "Deployment exclusion missing"
    BIN.mkdir(parents=True, exist_ok=True)


def acquire():
    assert not MANIFEST.exists(), "Frozen manifest exists; use --verify, not reacquisition"
    plan = (ROOT / "records/v2-look-first-execution-plan.md").read_text()
    rows = re.findall(r"\| `((?:cg/references/|assets/)[^`]+)` \| (\d+) \| `([a-f0-9]{64})`", plan)
    assert len(rows) == 7, "Missing exact pins: STOP"
    assert [Path(row[0]).name for row in rows[:6]] == [
        "locked-canon.jpg", "candidate03.png", "july-head.png",
        "maker.png", "mechanic.png", "builder.png"]
    assert rows[6][0] == "assets/murderbird-first-choice-635f0e15-bcDFbUvI.mp4"
    ledger = json.loads((ROOT / "records/v2--asset-ledger.json").read_text())
    ledger_pins = {(a["sha256"], a["bytes"]) for a in ledger["assets"]}
    excluded()
    originals = []
    for ident, scope, (live, size, sha) in zip(IDS, SCOPES, rows):
        assert (sha, int(size)) in ledger_pins, "Plan/ledger pin mismatch: STOP"
        target = BIN / Path(live).name
        assert not target.exists(), f"Refuse overwrite: {target}"
        url = BASE + live
        # No retry or fallback. A partial file cannot pass the subsequent hash check.
        with urllib.request.urlopen(url, timeout=45) as response, target.open("xb") as out:
            assert response.status == 200
            assert response.url == url, "Unexpected redirect: STOP"
            while chunk := response.read(1024 * 1024):
                out.write(chunk)
        assert target.stat().st_size == int(size) and digest(target) == sha, f"PIN MISMATCH: STOP {ident}"
        originals.append(receipt(target, id=ident, url=url, scope=scope,
                                  retrieved_at=datetime.now(timezone.utc).isoformat(),
                                  expected_bytes=int(size), expected_sha256=sha))
        print("PASS", ident, size, sha)
    data = {
        "schema_version": 1, "status": "reference contract; likeness NOT ACCEPTED",
        "source_commit": run("git", "rev-parse", "HEAD"),
        "source_plan_sha256": digest(ROOT / "records/v2-look-first-execution-plan.md"),
        "path_base": "repository root; do not resolve paths relative to manifest",
        "regions": ["head", "neck", "breast", "wings", "legs", "feet"],
        "era_keys": ["maker", "mechanic", "builder"],
        "originals": originals,
        "frames": [], "sheets": [],
    }
    MANIFEST.write_text(json.dumps(data, indent=2) + "\n")


def verify(data):
    assert data["schema_version"] == 1
    assert len(data["originals"]) == 7
    assert [a["id"] for a in data["originals"]] == IDS
    plan = ROOT / "records/v2-look-first-execution-plan.md"
    assert digest(plan) == data["source_plan_sha256"], "Authority changed: coordinator recheck required"
    pins = re.findall(r"\| `((?:cg/references/|assets/)[^`]+)` \| (\d+) \| `([a-f0-9]{64})`",
                      plan.read_text())
    assert len(pins) == 7
    for item, scope, (live, size, sha) in zip(data["originals"], SCOPES, pins):
        assert item["url"] == BASE + live and item["sha256"] == sha
        assert item["bytes"] == int(size) and item["scope"] == scope
    if data["frames"]:
        assert [f["frame_index"] for f in data["frames"]] == [0, 48, 96, 144]
        assert [f["timestamp_seconds"] for f in data["frames"]] == [
            "0.000000", "2.000000", "4.000000", "6.000000"]
        assert all(f["source_sha256"] == data["originals"][-1]["sha256"]
                   for f in data["frames"])
    for item in data["originals"] + data["frames"] + data["sheets"]:
        path = ROOT / item["path"]
        assert path.resolve().is_relative_to(BIN.resolve()), "Binary outside excluded leaf"
        assert path.stat().st_size == item["bytes"] and digest(path) == item["sha256"], item["path"]
        if "expected_sha256" in item:
            assert item["sha256"] == item["expected_sha256"]
            assert item["bytes"] == item["expected_bytes"]
        run("git", "check-ignore", item["path"])
    print("PASS offline identity/exclusion check:", len(data["originals"]), "originals,",
          len(data["frames"]), "frames,", len(data["sheets"]), "sheets")


def capture(data):
    assert not data["frames"] and not data["sheets"], "Refuse to replace frozen capture"
    output = BIN / "capture-02"
    output.mkdir(exist_ok=False)
    video = ROOT / data["originals"][-1]["path"]
    probe = json.loads(run("ffprobe", "-v", "error", "-select_streams", "v:0",
                          "-show_streams", "-show_format", "-of", "json", str(video)))
    timestamps = json.loads(run("ffprobe", "-v", "error", "-select_streams", "v:0",
                               "-show_frames", "-show_entries", "frame=best_effort_timestamp_time",
                               "-of", "json", str(video)))["frames"]
    stream = probe["streams"][0]
    assert len(timestamps) > 0
    data["video"] = {
        "duration_seconds": probe["format"]["duration"],
        "width": stream["width"], "height": stream["height"],
        "frame_rate": stream["avg_frame_rate"], "decoded_frames": len(timestamps),
        "ffmpeg": run("ffmpeg", "-version").splitlines()[0],
        "frame_selection": "zero-based decoded frames 0, 48, 96, 144; native size, no crop/grading",
    }
    for index in [0, 48, 96, 144]:
        target = output / f"first-choice-frame-{index:03d}.png"
        run("ffmpeg", "-v", "error", "-n", "-i", str(video), "-vf",
            f"select=eq(n\\,{index})", "-frames:v", "1", "-fps_mode", "vfr",
            "-threads", "1", str(target))
        data["frames"].append(receipt(
            target, frame_index=index,
            timestamp_seconds=timestamps[index]["best_effort_timestamp_time"],
            source_sha256=data["originals"][-1]["sha256"],
            scope="continuity/screen presence only"))
    # ImageMagick fits complete images; no inferred masks, mirrored originals, or crops.
    tiles = []
    entries = data["originals"][:6] + data["frames"]
    for i, entry in enumerate(entries):
        label = (entry.get("id") or f'First Choice {entry["timestamp_seconds"]}s')
        tile = output / f"sheet-tile-{i:02d}.jpg"
        run("magick", str(ROOT / entry["path"]), "-thumbnail", "430x310",
            "-background", "#151719", "-gravity", "center", "-extent", "450x330",
            "-fill", "white", "-font", "DejaVu-Sans", "-pointsize", "15",
            "-gravity", "south", "-background", "#151719", "-splice", "0x34",
            "-annotate", "+0+8", label, str(tile))
        tiles.append(str(tile))
    for name, subset, layout in [
        ("reference-sheet.jpg", tiles[:6], "3x2"),
        ("first-choice-sheet.jpg", tiles[6:], "2x2"),
    ]:
        path = output / name
        run("magick", "montage", "-font", "DejaVu-Sans", *subset, "-tile", layout, "-geometry", "+8+8",
            "-background", "#151719", str(path))
        data["sheets"].append(receipt(path, scope="navigation derivative; originals control"))
    MANIFEST.write_text(json.dumps(data, indent=2) + "\n")
    print(json.dumps(data["video"], indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["acquire", "capture", "verify"])
    args = parser.parse_args()
    excluded()
    if args.action == "acquire":
        acquire()
    else:
        manifest = json.loads(MANIFEST.read_text())
        verify(manifest)
        if args.action == "capture":
            capture(manifest)
            verify(manifest)
