#!/usr/bin/env python3
"""Install the latest fork release in a stable unpacked Chrome directory."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile

BASE = "https://github.com/gentslava/2fa/releases"
DEFAULT = Path.home() / "Library/Application Support/Authenticator Fork/extension"


def fetch(asset):
    with urlopen(f"{BASE}/{asset}", timeout=60) as response:
        return response.read()


def version(folder):
    value = json.loads((folder / "manifest.json").read_bytes())["version"]
    if not re.fullmatch(r"[0-9]+(?:\.[0-9]+){1,3}", value):
        raise ValueError("Invalid manifest version")
    return value


def inventory(folder):
    files = []
    for path in sorted(folder.rglob("*"), key=lambda item: item.relative_to(folder).as_posix()):
        if path.is_symlink():
            raise ValueError(f"Unexpected symlink: {path}")
        if path.is_file():
            files.append(f"{sha256(path.read_bytes()).hexdigest()}  {path.relative_to(folder)}\n")
    return "".join(files).encode()


def install(target):
    if target.is_symlink():
        raise ValueError("Select the original extension directory")
    target.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=target.parent) as temp:
        new = Path(temp) / "new"
        data = fetch("latest/download/authenticator.zip")
        digest = fetch("latest/download/authenticator.zip.sha256")
        if digest.strip() != f"{sha256(data).hexdigest()}  authenticator.zip".encode():
            raise ValueError("ZIP checksum mismatch")
        with ZipFile(BytesIO(data)) as archive:
            archive.extractall(new)
        release = version(new)
        if target.exists():
            old = version(target)
            if tuple(map(int, old.split("."))) > tuple(map(int, release.split("."))):
                raise ValueError("Refusing to downgrade the installed extension")
            current = inventory(target)
            if current == inventory(new):
                print(f"Already up to date (v{release}).")
                return
            # Only replace an exact, previously published build. Never remove
            # unrelated files, even if a directory has a matching manifest.
            if current != fetch(f"download/v{old}/SHA256SUMS-v{old}.txt"):
                raise ValueError("Modified or unknown installation. Nothing replaced.")
            previous = Path(temp) / "previous"
            target.rename(previous)
            try:
                new.rename(target)
            except BaseException:
                previous.rename(target)
                raise
            print(f"Updated to v{release}. Click Reload at chrome://extensions.")
        else:
            new.rename(target)
            print(f"Installed v{release}. Enable Developer mode at chrome://extensions.")
            print(f"Choose Load unpacked and select this folder:\n{target}")


if __name__ == "__main__":
    if len(sys.argv) > 2:
        sys.exit("Usage: update.command [existing extension directory]")
    try:
        install(Path(sys.argv[1]).absolute() if len(sys.argv) == 2 else DEFAULT)
    except Exception as error:
        sys.exit(f"Update failed: {error}")
