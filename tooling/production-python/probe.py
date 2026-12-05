"""Propose a wider Python range after stable wheels exist and the real producer passes."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import tomllib
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent
MANIFEST = HERE / "pyproject.toml"
LOCK = HERE / "uv.lock"
NO_WHEEL = 3


def read_url(url):
    request = Request(url, headers={"User-Agent": "murderbird-production-python"})
    with urlopen(request, timeout=40) as response:
        return response.read()


def latest_python():
    page = read_url("https://www.python.org/downloads/").decode()
    versions = re.findall(r"(?:Download Python|Latest Python 3 Release - Python)\s+(3\.\d+\.\d+)(?![\w.-])", page)
    if not versions:
        raise ValueError("Python.org did not identify a stable CPython release")
    return max(versions, key=lambda version: tuple(map(int, version.split("."))))


def wheel_check(dependencies):
    # Run inside the prospective interpreter so its ABI and host tags are authoritative.
    from packaging.requirements import Requirement
    from packaging.specifiers import SpecifierSet
    from packaging.tags import sys_tags
    from packaging.utils import parse_wheel_filename
    from packaging.version import Version

    compatible = set(sys_tags())
    runtime = Version(".".join(map(str, sys.version_info[:3])))
    missing = []
    for value in dependencies:
        requirement = Requirement(value)
        if requirement.marker and not requirement.marker.evaluate():
            continue
        name = requirement.name
        project = json.loads(read_url(f"https://pypi.org/pypi/{name}/json"))
        version = Version(project["info"]["version"])
        if version.is_prerelease or version.is_devrelease:
            raise ValueError(f"{name}: the PyPI latest endpoint returned an unstable version")
        if not project["urls"]:
            raise ValueError(f"{name}: empty release metadata")
        for asset in project["urls"]:
            if asset["packagetype"] != "bdist_wheel" or asset["yanked"]:
                continue
            python_range = asset.get("requires_python") or project["info"].get("requires_python") or ""
            if runtime in SpecifierSet(python_range) and compatible & parse_wheel_filename(asset["filename"])[3]:
                break
        else:
            missing.append(f"{name} {version}")
    if missing:
        print(f"Deferred CPython {runtime}: no compatible stable wheels for {', '.join(missing)}.", flush=True)
        return NO_WHEEL
    return 0


def supported_minors(project):
    bounds = re.fullmatch(r">=3\.(\d+),<3\.(\d+)", project["requires-python"])
    if not bounds:
        raise ValueError("Expected a contiguous CPython 3 minor range")
    return range(int(bounds[1]), int(bounds[2]))


def propose(project, target):
    if not re.fullmatch(r"3\.\d+\.\d+", target):
        raise ValueError(f"Expected a stable CPython 3 release, got {target!r}")
    supported = supported_minors(project)
    minor = int(target.split(".")[1])
    if minor < supported.stop:
        print(f"CPython {target} is within or below the existing {project['requires-python']} range.")
        return

    original = MANIFEST.read_bytes()
    locked = LOCK.read_bytes()
    packages = tomllib.loads(locked.decode())["package"]
    packaging = next(pkg["version"] for pkg in packages if pkg["name"] == "packaging")
    candidates = [f"3.{value}" for value in range(supported.stop, minor)] + [target]
    for candidate in candidates:
        command = ["uv", "run", "--no-project", "--python", candidate, "--with", f"packaging=={packaging}",
                   "python", str(Path(__file__).resolve()), "--check-wheels"]
        observed = subprocess.run(command)
        if observed.returncode == NO_WHEEL:
            return
        observed.check_returncode()

    with tempfile.TemporaryDirectory(dir=HERE) as tmp:
        stage = Path(tmp)
        new_range = f">=3.{supported.start},<3.{minor + 1}"
        updated = original.decode().replace(f'"{project["requires-python"]}"', f'"{new_range}"', 1)
        (stage / MANIFEST.name).write_text(updated)
        (stage / LOCK.name).write_bytes(locked)
        env = {**os.environ, "UV_PROJECT_ENVIRONMENT": str(stage / ".venv")}
        subprocess.run(["uv", "lock", "--upgrade", "--project", str(stage), "--python", target], env=env, check=True)
        for candidate in candidates:
            subprocess.run(["uv", "run", "--locked", "--project", str(stage), "--python", candidate,
                            "python", str(HERE / "smoke.py")], env=env, check=True)
        if MANIFEST.read_bytes() != original or LOCK.read_bytes() != locked:
            raise RuntimeError("The producer environment changed during the probe; rerun on the new head")
        for path in (MANIFEST, LOCK):
            (stage / path.name).replace(path)
    print(f"Verified {', '.join(candidates)} with binary wheels and the plate producer. Proposed {new_range}.")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    modes = cli.add_mutually_exclusive_group()
    modes.add_argument("--target", help="stable CPython patch version; defaults to Python.org")
    modes.add_argument("--matrix", action="store_true", help="print the supported CI minor series")
    modes.add_argument("--check-wheels", action="store_true", help=argparse.SUPPRESS)
    args = cli.parse_args()
    project = tomllib.loads(MANIFEST.read_text())["project"]
    if args.matrix:
        print(json.dumps([f"3.{minor}" for minor in supported_minors(project)]))
    elif args.check_wheels:
        sys.exit(wheel_check(project["dependencies"]))
    else:
        propose(project, args.target or latest_python())


if __name__ == "__main__":
    main()
