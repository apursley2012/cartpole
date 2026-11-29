#!/usr/bin/env python3
#*******************************************************************************
# * CartPole Balance Lab                                                       *
# * File: /check-deployment.py                                                 *
# * Purpose: Checks static deployment paths, links and required resources.     *
# * Author: Alysha Pursley                                                     *
# * Copyright: (c) 2026 Alysha Pursley.                                        *
# * License: Proprietary; see LICENSE                                          *
# * Third-party: See THIRD_PARTY_NOTICES.md                                    *
#*******************************************************************************

"""Verify local links and assets for GitHub Pages project-subpath deployment."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT
# Project pages live at /<repository>/ on GitHub Pages, not the domain root.
PAGES_ORIGIN = "https://example.github.io/cartpole-project/"


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.ids.add(values["id"])
        for attribute in ("href", "src", "action", "poster"):
            if values.get(attribute):
                self.links.append(values[attribute])
        if values.get("srcset"):
            for entry in values["srcset"].split(","):
                self.links.append(entry.strip().split()[0])


def main():
    problems = []
    pages = sorted(ROOT.glob("*.html"))
    parsed = {}
    for page in pages:
        parser = PageParser()
        parser.feed(page.read_text(encoding="utf-8"))
        parsed[page.resolve()] = parser

    def check(source, value, *, html_anchor=False):
        value = value.strip()
        if not value:
            return
        parts = urlsplit(value)
        if parts.scheme in ("http", "https", "mailto", "tel", "data", "blob"):
            return
        if parts.scheme or value.startswith("//"):
            problems.append(f"{source.relative_to(ROOT)}: unsupported resource URL {value}")
            return
        if parts.path.startswith(("/", "\\\\")):
            problems.append(f"{source.relative_to(ROOT)}: root-relative URL breaks project Pages: {value}")
            return

        target = (source.parent / unquote(parts.path)).resolve() if parts.path else source.resolve()
        if not target.is_file() or not target.is_relative_to(ROOT.resolve()):
            problems.append(f"{source.relative_to(ROOT)}: missing or mis-cased relative resource {value}")
            return
        if html_anchor and parts.fragment and target in parsed:
            if unquote(parts.fragment) not in parsed[target].ids:
                problems.append(f"{source.relative_to(ROOT)}: missing anchor {value}")

        # A relative link must also resolve inside the project, not at / on github.io.
        document_url = urljoin(PAGES_ORIGIN, source.relative_to(ROOT).as_posix())
        resolved_url = urljoin(document_url, value)
        if not urlsplit(resolved_url).path.startswith("/cartpole-project/"):
            problems.append(f"{source.relative_to(ROOT)}: URL escapes the GitHub Pages project: {value}")

    for page, parser in parsed.items():
        for value in parser.links:
            check(page, value, html_anchor=True)

    # Stylesheets can reference fonts/images that an HTML-only check misses.
    css_url = re.compile(r"""url\(\s*['"]?([^)'"]+)""")
    css_import = re.compile(r"""@import\s+['"]([^'"]+)['"]""")
    for sheet in (ROOT / "assets/css").rglob("*.css"):
        content = sheet.read_text(encoding="utf-8")
        for value in css_url.findall(content) + css_import.findall(content):
            check(sheet, value)

    # JavaScript source uses ESM imports; the offline bundles are generated.
    js_import = re.compile(r"""\b(?:import|export)\s+(?:[^;]*?\s+from\s+)?['"]([^'"]+)['"]""")
    for script in (ROOT / "assets/js").rglob("*.js"):
        if script.name.startswith("offline-"):
            continue
        for value in js_import.findall(script.read_text(encoding="utf-8")):
            if value.startswith(("./", "../")):
                check(script, value)
            elif not value.startswith(("node:", "https:", "http:")):
                problems.append(f"{script.relative_to(ROOT)}: non-relative JavaScript import {value}")

    # Links to project files in the repository documentation must resolve too.
    markdown_link = re.compile(r"""(?<!!)\[[^\]]+\]\(([^\s)]+)(?:\s+['"][^'"]+['"])?\)""")
    for doc in ROOT.rglob("*.md"):
        for value in markdown_link.findall(doc.read_text(encoding="utf-8")):
            check(doc, value)

    # Navigation and brand links are generated dynamically by shared JavaScript.
    for filename in (
        "index.html", "demo.html", "case-study.html", "articles.html",
        "dqn-cartpole.html", "reinforce-a2c-cartpole.html",
        "policy-gradient-pseudocode.html", "project-record.html",
        "privacy.html", "legal.html", "accessibility.html",
    ):
        check(ROOT / "index.html", f"./{filename}")
    check(ROOT / "index.html", "./Original/cartpole.ipynb")
    check(ROOT / "index.html", "./assets/images/cartpole-logo.png")

    # The root 404 page may be served at an arbitrary nested URL on Pages.
    # Its tiny inline script sets a relative base so links still reach the repo.
    fallback = (ROOT / "404.html").read_text(encoding="utf-8")
    from hashlib import sha256
    from base64 import b64encode
    script_match = re.search(r"<script>(.*?)</script>", fallback, re.S)
    if script_match:
        signature = b64encode(sha256(script_match.group(1).encode()).digest()).decode()
        if f"'sha256-{signature}'" not in fallback:
            problems.append("404.html: CSP does not authorize its inline fallback-path script")
        for route, expected_base in (
            ("/cartpole-project/missing", "./"),
            ("/cartpole-project/nested/missing", "../"),
            ("/cartpole-project/nested/missing/", "../../"),
        ):
            segments = [x for x in route.split("/") if x]
            folder_depth = len(segments) - (0 if route.endswith("/") else 1)
            relative_base = "../" * max(0, folder_depth - 1) or "./"
            if relative_base != expected_base:
                problems.append(f"404.html: incorrect nested-route base at {route}")
            resolved = urljoin(
                urljoin(f"https://example.github.io{route}", relative_base),
                "index.html",
            )
            if resolved != urljoin(PAGES_ORIGIN, "index.html"):
                problems.append(f"404.html: broken nested-route link at {route}")
    else:
        problems.append("404.html: missing nested-route base handling")

    for required in (
        ROOT / "index.html", ROOT / "404.html",
        ROOT / "demo.html", ROOT / "articles.html",
        ROOT / "assets/js/offline-bundle.js",
        ROOT / "assets/js/offline-shell.js",
    ):
        if not required.is_file():
            problems.append(f"Missing deployment entry/resource: {required.relative_to(ROOT)}")

    if problems:
        print("\n".join(problems), file=sys.stderr)
        return 1
    print(
        f"GitHub Pages project-subpath checks passed: {len(pages)} HTML pages, "
        "CSS assets, JavaScript imports, documentation links, and shared navigation."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
