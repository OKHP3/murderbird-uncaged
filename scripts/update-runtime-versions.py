"""Propose stable development runtimes and the latest published Replit equivalents."""

import argparse
import json
import re
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
NODE_RELEASES = "https://nodejs.org/dist/index.json"
NPM_RELEASE = "https://registry.npmjs.org/npm/latest"
PYTHON_RELEASES = "https://www.python.org/downloads/"
MODULES = "https://raw.githubusercontent.com/replit/nixmodules/main/pkgs/modules/default.nix"
CHANNELS = "https://raw.githubusercontent.com/replit/nixpkgs-replit/main/nix/sources.json"


def retrieve(url):
    with urlopen(url, timeout=40) as response:
        return response.read().decode()


def published_archive(channel):
    url = f"https://storage.googleapis.com/replit-nixpkgs/nixpkgs-{channel}.tar.gz"
    with urlopen(Request(url, method="HEAD"), timeout=40) as response:
        return response.status == 200


def numbers(value):
    return tuple(map(int, value.split(".")))


def exact(value):
    if not re.fullmatch(r"\d+\.\d+\.\d+", value):
        raise ValueError(f"Expected a stable, exact release, received {value!r}")
    return value


def stable_targets(get=retrieve, archive_exists=published_archive):
    node = max((tag["version"][1:] for tag in json.loads(get(NODE_RELEASES))
                if re.fullmatch(r"v\d+\.\d+\.\d+", tag["version"])), key=numbers)
    npm = exact(json.loads(get(NPM_RELEASE))["version"])
    releases = re.findall(r"(?:Download Python|Latest Python 3 Release - Python)\s+"
                          r"(\d+\.\d+\.\d+)(?![\w.-])", get(PYTHON_RELEASES))
    python = max(releases, key=numbers)
    # Consider only entries in Replit's active module set. Compatibility aliases
    # and references inside modules for other languages do not establish a runtime.
    catalog = re.search(r"\bmodulesList\s*=\s*\[(.*?)^\s*\];", get(MODULES), re.M | re.S)
    if not catalog:
        raise ValueError("Cannot identify the Replit active module list")
    node_modules = re.findall(r"\(import\s+\./nodejs\s+\{\s*nodejs\s*=\s*"
                              r"(?:[\w.-]+\.)?nodejs[-_](\d+)\s*;", catalog[1])
    python_modules = re.findall(r"\(import\s+\./python-base\s+\{\s*python\s*=\s*"
                                r"pkgs\.python(3)(\d+)\s*;", catalog[1])
    node_line = max(int(line) for line in node_modules if int(line) <= numbers(node)[0])
    py_line = max((f"{a}.{b}" for a, b in python_modules
                   if (int(a), int(b)) <= numbers(python)[:2]), key=numbers)
    channels = [name.removeprefix("nixpkgs-") for name in json.loads(get(CHANNELS))
                if re.fullmatch(r"nixpkgs-\d{2}\.(?:05|11)", name)]
    channel = max(channels, key=numbers)
    if not archive_exists(channel):
        raise ValueError(f"No published Replit archive for {channel}")
    return dict(node=node, npm=npm, python=python, node_module=str(node_line),
                python_module=py_line, channel=channel)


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

    replit = load(".replit")
    for pattern, value in [(r'(?m)(^modules\s*=\s*\[[^\]\n]*"nodejs-)(\d+)(")', target["node_module"]),
                           (r'(?m)(^modules\s*=\s*\[[^\]\n]*"python-base-)(\d+\.\d+)(")', target["python_module"]),
                           (r'(?m)(^channel\s*=\s*"stable-)(\d{2}_\d{2})(")', target["channel"].replace(".", "_"))]:
        matches = list(re.finditer(pattern, replit))
        if len(matches) != 1:
            raise ValueError(f"Unknown .replit declaration for {value}")
        match = matches[0]
        forward(match[2].replace("_", "."), value.replace("_", "."))
        replit = replit[:match.start(2)] + value + replit[match.end(2):]
    result[".replit"] = replit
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
