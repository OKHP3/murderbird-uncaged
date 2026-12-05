#!/usr/bin/env python3
"""Match a trusted byte count and SHA-256 in one explicitly selected local source.

On macOS or Linux, select either an ordinary directory tree or the direct members
of one ZIP. Archives encountered inside a directory or ZIP are ordinary files.
Results omit filenames unless --show-names is requested. Exit 0: match, 1: no
match in this source, 2: incomplete scan or invalid input. A byte match by itself
does not establish provenance, permission or full source-history coverage.
Use a stable source or a snapshot. Changes observed during enumeration make the
scan incomplete; an ordinary filesystem traversal is not an atomic snapshot.
"""

import argparse
import hashlib
import json
import lzma
import os
import re
import stat
import sys
import zipfile
import zlib
from collections import Counter
from contextlib import contextmanager
from pathlib import Path


ARCHIVE_ERRORS = (OSError, RuntimeError, ValueError, zipfile.BadZipFile, EOFError, zlib.error, lzma.LZMAError)


class DirectoryChanged(OSError):
    """An enumerated directory changed while examining its entries."""


@contextmanager
def opened(path, *, directory=False, parent=None):
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    fd = os.open(path, flags | (os.O_DIRECTORY if directory else 0), dir_fd=parent)
    try:
        yield fd
    finally:
        os.close(fd)


def selected_root(path, directory, visit):
    # Resolve every supplied path component with O_NOFOLLOW, including ancestors.
    if '..' in path.parts:
        raise ValueError("select a path without parent traversal")
    absolute = path.absolute()
    parts = absolute.parts[1:]
    with opened(absolute.anchor, directory=True) as start:
        fd = os.dup(start)
        try:
            for part in parts[:-1]:
                following = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
                os.close(fd)
                fd = following
            with opened(parts[-1] if parts else '.', directory=directory, parent=fd) as root:
                visit(root)
        finally:
            os.close(fd)


def scan(path, kind, size, expected, show_names):
    errors = Counter()
    result = {"source": kind, "bytes": size, "sha256": expected, "regularFiles": 0, "sizeCandidates": 0, "matches": 0}
    if show_names:
        result["matchedNames"] = []

    def hash_matches(source):
        digest = hashlib.sha256()
        count = 0
        while block := source.read(min(1024 * 1024, size - count + 1)):
            count += len(block)
            if count > size:
                return False
            digest.update(block)
        return count == size and digest.hexdigest() == expected

    def matched(name):
        result["matches"] += 1
        if show_names:
            result["matchedNames"].append(name)

    def walk(fd, prefix):
        before_listing = os.fstat(fd)
        for name in sorted(os.listdir(fd)):
            relative = prefix / name
            try:
                entry = os.stat(name, dir_fd=fd, follow_symlinks=False)
                if stat.S_ISDIR(entry.st_mode):
                    with opened(name, directory=True, parent=fd) as child:
                        walk(child, relative)
                elif stat.S_ISREG(entry.st_mode):
                    result["regularFiles"] += 1
                    if entry.st_size != size:
                        continue
                    result["sizeCandidates"] += 1
                    with opened(name, parent=fd) as file_fd:
                        before = os.fstat(file_fd)
                        if not stat.S_ISREG(before.st_mode) or not os.path.samestat(entry, before) or before.st_size != size:
                            raise OSError("candidate changed during scan")
                        with os.fdopen(file_fd, 'rb', closefd=False) as file:
                            identical = hash_matches(file)
                        after = os.fstat(file_fd)
                        if (before.st_size, before.st_ctime_ns) != (after.st_size, after.st_ctime_ns):
                            raise OSError("candidate changed during read")
                        if identical:
                            matched(str(relative))
            except OSError as error:
                errors[type(error).__name__] += 1
        after_listing = os.fstat(fd)
        if (before_listing.st_mtime_ns, before_listing.st_ctime_ns) != (after_listing.st_mtime_ns, after_listing.st_ctime_ns):
            raise DirectoryChanged()

    def archive(fd):
        before = os.fstat(fd)
        if not stat.S_ISREG(before.st_mode):
            raise ValueError("selected ZIP must be a regular file")
        with os.fdopen(fd, 'rb', closefd=False) as file, zipfile.ZipFile(file) as zipped:
            for info in zipped.infolist():
                entry_type = stat.S_IFMT(info.external_attr >> 16)
                if info.is_dir() or entry_type not in (0, stat.S_IFREG):
                    continue
                result["regularFiles"] += 1
                if info.file_size != size:
                    continue
                result["sizeCandidates"] += 1
                try:
                    with zipped.open(info) as source:
                        if hash_matches(source):
                            matched(info.filename)
                except ARCHIVE_ERRORS as error:
                    errors[type(error).__name__] += 1
        after = os.fstat(fd)
        if (before.st_size, before.st_ctime_ns) != (after.st_size, after.st_ctime_ns):
            raise OSError("selected ZIP changed during scan")

    try:
        if kind == "directory":
            selected_root(path, True, lambda fd: walk(fd, Path()))
        else:
            selected_root(path, False, archive)
    except ARCHIVE_ERRORS as error:
        errors[type(error).__name__] += 1
    result["errors"] = dict(errors)
    result["status"] = "incomplete" if errors else "match" if result["matches"] else "no_match"
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sources = parser.add_mutually_exclusive_group(required=True)
    sources.add_argument("--directory", type=Path)
    sources.add_argument("--zip", type=Path)
    parser.add_argument("--bytes", type=int, required=True)
    parser.add_argument("--sha256", required=True)
    parser.add_argument("--show-names", action="store_true", help="include matching names for local use")
    args = parser.parse_args()
    if args.bytes < 0 or not re.fullmatch(r'[0-9A-Fa-f]{64}', args.sha256):
        parser.error("expected a nonnegative byte count and exactly 64 hexadecimal SHA-256 digits")
    if os.name != "posix" or not hasattr(os, "O_NOFOLLOW"):
        parser.error("this locator requires POSIX no-follow support (e.g. macOS or Linux)")
    result = scan(args.directory or args.zip, "directory" if args.directory else "zip",
                  args.bytes, args.sha256.lower(), args.show_names)
    print(json.dumps(result, sort_keys=True))
    return {"match": 0, "no_match": 1, "incomplete": 2}[result["status"]]


if __name__ == "__main__":
    sys.exit(main())
