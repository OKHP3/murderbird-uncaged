"""Propose stable Node, npm and Python development runtimes."""

import argparse
import json
import re
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
NODE_RELEASES = "https://nodejs.org/dist/index.json"
NPM_RELEASE = "https://registry.npmjs.org/npm/latest"
PYTHON_RELEASES = "https://www.python.org/downloads/"


def retrieve(url):
    with urlopen(url, timeout=40) as response:
        return response.read().decode()


def numbers(value):
    return tuple(map(int, value.split(".")))


def exact(value):
    if not re.fullmatch(r"\d+\.\d+\.\d+", value):
        raise ValueError(f"Expected a stable, exact release, received {value!r}")
    return value


def stable_targets(get=retrieve):
    node = max((tag["version"][1:] for tag in json.loads(get(NODE_RELEASES))
                if re.fullmatch(r"v\d+\.\d+\.\d+", tag["version"])), key=numbers)
    npm = exact(json.loads(get(NPM_RELEASE))["version"])
    releases = re.findall(r"(?:Download Python|Latest Python 3 Release - Python)\s+"
                          r"(\d+\.\d+\.\d+)(?![\w.-])", get(PYTHON_RELEASES))
    python = max(releases, key=numbers)
    return dict(node=node, npm=npm, python=python)


def forward(old, new):
    if numbers(old) > numbers(new):
        raise ValueError(f"Refusing to downgrade {old} to {new}")
    return new


def proposals(root, target):
    def load(name):
        return (root / name).read_text()

    def pretty(value):
        return json.dumps(value, indent=2, ensure_ascii=False) + "\n"

    result = {}
    for name, runtime in [(".nvmrc", "node"), (".python-version", "python")]:
        result[name] = forward(load(name).strip(), target[runtime]) + "\n"

    package = json.loads(load("package.json"))
    lock = json.loads(load("package-lock.json"))
    old_npm = re.fullmatch(r"npm@(\d+\.\d+\.\d+)", package["packageManager"])
    if not old_npm:
        raise ValueError("Unknown npm declaration in package.json")
    package["packageManager"] = "npm@" + forward(old_npm[1], target["npm"])
    engines = package["engines"]["node"]
    bounds = re.fullmatch(r">=(\d+) <(\d+)", engines)
    if not bounds or lock["packages"][""]["engines"]["node"] != engines:
        raise ValueError("Node engine range or lockfile needs review")
    if numbers(target["node"])[0] >= int(bounds[2]):
        new_range = f">={bounds[1]} <{numbers(target['node'])[0] + 1}"
        package["engines"]["node"] = lock["packages"][""]["engines"]["node"] = new_range
        result["package-lock.json"] = pretty(lock)
    result["package.json"] = pretty(package)

    return {name: value for name, value in result.items() if load(name) != value}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="write candidate pins")
    args = parser.parse_args()
    targets = stable_targets()
    updates = proposals(ROOT, targets)
    print("Verified candidate releases:", json.dumps(targets, sort_keys=True))
    print("Changed files:", ", ".join(sorted(updates)) or "none")
    if args.write:
        for path, content in updates.items():
            (ROOT / path).write_text(content)
