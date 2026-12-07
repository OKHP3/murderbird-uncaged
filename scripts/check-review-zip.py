#!/usr/bin/env python3
"""Bounded, local ZIP inspection for check-review-package.mjs; never extracts."""

import importlib.util
import io
import json
from pathlib import Path
import stat
import sys
import zipfile

# Reuse the retained-archive gate's path, type, encryption, exact membership and
# streaming size/hash checks without invoking its download or receipt workflow.
spec = importlib.util.spec_from_file_location(
    "model_retention", Path(__file__).with_name("check-model-retention.py"))
retention = importlib.util.module_from_spec(spec)
spec.loader.exec_module(retention)

MAX_MEMBERS = 10000
MAX_HEADER_BYTES = 2 * 1024 * 1024


def inspect(header, payload):
    retention.require(len(payload) == header["bytes"], "archive input size mismatch")
    selected = {}
    for entry in header["selected"]:
        retention.pin(entry, "selected file")
        name = retention.safe_path(entry["path"])
        retention.require(name not in selected, "duplicate selected file")
        # The shared verifier includes a category in its returned retention
        # rows. These local results are discarded; no retention category is
        # asserted or inferred from the review package's different kind names.
        selected[name] = {**entry, "category": "local-review-file"}
    members = header["members"]
    retention.require(isinstance(members, list) and 0 < len(members) <= MAX_MEMBERS,
                      "archive member selection required")
    retention.require(all(isinstance(p, str) and p in selected for p in members),
                      "archive member absent from selection")
    retention.require(len(set(members)) == len(members), "duplicate archive assignment")
    with zipfile.ZipFile(io.BytesIO(payload)) as zipped:
        infos = zipped.infolist()
        retention.require(len(infos) <= MAX_MEMBERS, "ZIP entry count exceeds safety limit")
        retention.require(sum(info.file_size for info in infos) <= retention.MAX_SELECTED_BYTES,
                          "ZIP expanded size exceeds safety limit")
        for info in infos:
            # ZipInfo.filename truncates at NUL; inspect the unmodified name too.
            retention.require(info.orig_filename == info.filename, "unsafe archive member path")
            retention.safe_path(info.filename[:-1] if info.is_dir() else info.filename)
            mode = stat.S_IFMT(info.external_attr >> 16)
            retention.require(mode != stat.S_IFDIR or info.is_dir(),
                              "ZIP directory type/path mismatch")
            retention.require(not info.is_dir() or mode in (0, stat.S_IFDIR),
                              "ZIP directory type/path mismatch")
            retention.require(not info.is_dir() or info.file_size == 0,
                              "ZIP directory contains data")
    retention.verify_members(payload, {"members": members}, selected)


def main():
    try:
        line = sys.stdin.buffer.readline(MAX_HEADER_BYTES + 1)
        retention.require(len(line) <= MAX_HEADER_BYTES and line.endswith(b"\n"),
                          "archive inspection metadata exceeds safety limit")
        header = json.loads(line)
        size = header["bytes"]
        retention.require(type(size) is int and 0 < size <= retention.MAX_ARCHIVE_BYTES,
                          "archive exceeds safety limit")
        payload = sys.stdin.buffer.read(size + 1)
        inspect(header, payload)
        print(json.dumps({"ok": True}))
        return 0
    except Exception as error:
        # No traceback, filesystem path or raw parser error in structured output.
        detail = (str(error) if isinstance(error, retention.GateError)
                  else f"invalid ZIP or inspection input ({type(error).__name__})")
        print(json.dumps({"ok": False, "detail": detail}))
        return 1


if __name__ == "__main__":
    sys.exit(main())
