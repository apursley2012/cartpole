#!/usr/bin/env python3
#*******************************************************************************
# * CartPole Balance Lab                                                       *
# * File: /build-offline.py                                                    *
# * Purpose: Generates offline scripts from editable JavaScript modules.       *
# * Author: Alysha Pursley                                                     *
# * Copyright: (c) 2026 Alysha Pursley.                                        *
# * License: Proprietary; see LICENSE                                          *
# * Third-party: See THIRD_PARTY_NOTICES.md                                    *
#*******************************************************************************

"""Generate offline browser bundles from the editable JavaScript modules.

The dependency-ordered classic scripts avoid file-origin module restrictions
when the static HTML is opened without a server. Run this script after
changing JavaScript source; do not edit the generated bundles directly.

Maintainer: Alysha Pursley. Copyright (c) 2026 Alysha Pursley.
"""
from __future__ import annotations

from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "assets/js"
OUTPUT = SOURCE / "offline-bundle.js"
SHELL_OUTPUT = SOURCE / "offline-shell.js"
ENTRIES = ("app.js", "components/site-shell.js")
IMPORT = re.compile(r"""^import\s*\{([^}]+)\}\s*from\s*["\']([^"\']+)["\'];\s*$""", re.M)
EXPORT = re.compile(r'^export\s+(class|function|const)\s+([A-Za-z_$][\w$]*)', re.M)


def compile_bundle(entries: tuple[str, ...] = ENTRIES) -> str:
    modules: dict[str, tuple[str, list[str]]] = {}

    def add(relative: str) -> None:
        relative = Path(relative).as_posix()
        if relative in modules:
            return
        source = SOURCE / relative
        if not source.is_file() or not source.resolve().is_relative_to(SOURCE.resolve()):
            raise ValueError(f"Unexpected module: {relative}")
        text = source.read_text(encoding="utf-8")
        imports: list[str] = []

        def convert_import(match: re.Match[str]) -> str:
            names, dependency = match.groups()
            # Path(...).as_posix() does not collapse '..'; resolve against source.
            absolute = (source.parent / dependency).resolve()
            if not absolute.is_relative_to(SOURCE.resolve()):
                raise ValueError(f"Import outside source: {dependency}")
            target = absolute.relative_to(SOURCE.resolve()).as_posix()
            imports.append(target)
            return f'const {{{names.strip()}}} = load({target!r});'

        text = IMPORT.sub(convert_import, text)
        exports = EXPORT.findall(text)
        text = EXPORT.sub(lambda match: f"{match.group(1)} {match.group(2)}", text)
        if re.search(r'^\s*(?:import|export)\s', text, re.M):
            raise ValueError(f"Unsupported module syntax in {relative}")
        text += chr(10) + chr(10).join(f"exports.{name} = {name};" for _, name in exports)
        modules[relative] = (text, imports)
        for dependency in imports:
            add(dependency)

    for entry in entries:
        add(entry)

    filename = "offline-shell.js" if entries == ("components/site-shell.js",) else "offline-bundle.js"
    # Keep generated files consistent with the bordered source-file headers.
    header_fields = [
        "CartPole Balance Lab",
        f"File: /{filename}",
        "Purpose: Bundles editable browser modules for offline use.",
        "Author: Alysha Pursley",
        "Copyright: (c) 2026 Alysha Pursley.",
        "License: Proprietary; see LICENSE",
        "Third-party: See THIRD_PARTY_NOTICES.md",
    ]
    border = "  " + "*" * 78
    header = ["/*".ljust(80), border]
    for field in header_fields:
        header.append(" * " + field.ljust(75) + " *")
    header.extend([border, " */".ljust(80), ""])
    lines = header + [
        "(function () {",
        '"use strict";',
        "const factories = Object.create(null);",
        "const cache = Object.create(null);",
        "function load(name) {",
        "  if (cache[name]) return cache[name];",
        "  const factory = factories[name];",
        "  if (!factory) throw new Error(`Missing bundled module: ${name}`);",
        "  const exports = Object.create(null);",
        "  cache[name] = exports;",
        "  factory(load, exports);",
        "  return exports;",
        "}",
    ]
    for name, (code, _) in modules.items():
        lines.append(f"factories[{name!r}] = function (load, exports) {{")
        lines.append(code)
        lines.append("};")
    for entry in entries:
        lines.append(f"load({entry!r});")
    lines.append("})();")
    return chr(10).join(lines) + chr(10)


if __name__ == "__main__":
    OUTPUT.write_text(compile_bundle(), encoding="utf-8")
    SHELL_OUTPUT.write_text(compile_bundle(("components/site-shell.js",)), encoding="utf-8")
    print(f"Built {OUTPUT.relative_to(ROOT)} and {SHELL_OUTPUT.relative_to(ROOT)}")
