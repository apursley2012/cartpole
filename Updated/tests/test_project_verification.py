#*******************************************************************************
# * CartPole Balance Lab                                                       *
# * File: /test_project_verification.py                                        *
# * Purpose: Tests static deployment integrity and Python source syntax.       *
# * Author: Alysha Pursley                                                     *
# * Copyright: (c) 2026 Alysha Pursley.                                        *
# * License: Proprietary; see LICENSE                                          *
# * Third-party: See THIRD_PARTY_NOTICES.md                                    *
#*******************************************************************************

"""Regression checks for the packaged static site and original Python sources."""

import ast
import json
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT


class ProjectVerificationTests(unittest.TestCase):
    def test_deployment_links_and_routes(self):
        result = subprocess.run(
            [sys.executable, "-S", str(ROOT / "Updated/scripts/check-deployment.py")],
            capture_output=True, text=True, cwd=ROOT, check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_python_sources_parse(self):
        for path in [ROOT / "Original/cartpole.py",
                     ROOT / "Original/scores/score_logger.py",
                     ROOT / "Updated/scripts/build-offline.py",
                     ROOT / "Updated/scripts/check-deployment.py"]:
            with self.subTest(path=path):
                ast.parse(path.read_text(encoding="utf-8"), filename=str(path))

    def test_notebook_python_cells_parse(self):
        notebook = json.loads((ROOT / "Original/cartpole.ipynb").read_text(encoding="utf-8"))
        for index, cell in enumerate(notebook["cells"]):
            if cell["cell_type"] != "code":
                continue
            source = "".join(cell["source"])
            if source.strip() and not source.lstrip().startswith(("!", "%")):
                with self.subTest(cell=index):
                    ast.parse(source)

    def test_generated_bundles_match_editable_source(self):
        import runpy

        generator = runpy.run_path(str(ROOT / "Updated/scripts/build-offline.py"))
        compile_bundle = generator["compile_bundle"]
        for filename, entries in (
            ("offline-bundle.js", ("app.js", "components/site-shell.js")),
            ("offline-shell.js", ("components/site-shell.js",)),
        ):
            with self.subTest(bundle=filename):
                actual = (ROOT / "assets/js" / filename).read_text(encoding="utf-8")
                self.assertEqual(actual, compile_bundle(entries))

    def test_source_header_metadata_width(self):
        extensions = {".html", ".css", ".js", ".mjs", ".py", ".txt"}
        fields = ("File: /", "Purpose:", "Author:", "Copyright:", "License:")
        for path in ROOT.rglob("*"):
            if not path.is_file() or path.suffix not in extensions:
                continue
            lines = path.read_text(encoding="utf-8").splitlines()[:15]
            with self.subTest(file=path.relative_to(ROOT)):
                for field in fields:
                    matching = [line for line in lines if field in line]
                    self.assertTrue(matching, field)
                    self.assertEqual(len(matching[0]), 80)

    def test_required_demo_artifacts(self):
        for relative in ("index.html", "demo.html",
                         "assets/js/offline-bundle.js",
                         "assets/js/offline-shell.js"):
            with self.subTest(file=relative):
                self.assertTrue((SITE / relative).is_file())


if __name__ == "__main__":
    unittest.main()
