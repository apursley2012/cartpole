<!--                                                                            
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /README.md                                                            *
 * Purpose: Explains the browser demo, testing, and deployment.                *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
-->                                                                             

# CartPole — Website Development

I maintain the browser website at the **repository root**, separately from the Python/Jupyter implementation in `../Original/`. This `Updated/` directory contains website development scripts and tests, not a second copy of the site.

## Open locally

I run the static site locally from the repository root:

```sh
python3 -m http.server 8000
```

I then open `http://localhost:8000/` and select **Live Demo**. This serves the relative module and asset paths consistently.

The HTML pages link to external stylesheets in `../assets/css/`. No CSS is embedded in HTML, and no CSS compilation is required after editing. Keep the entire `../assets/` directory together so relative paths resolve.

## Project structure

- `../*.html`: website pages, including the homepage, demo, case study, articles, development record, privacy, accessibility, and legal.
- `../assets/css/`: shared and page-specific stylesheets.
- `../assets/js/`: JavaScript source modules and browser-ready bundles.
- `scripts/build-offline.py`: rebuilds the JavaScript bundles in `../assets/js/` when JS source changes.

The CSS stylesheets are linked in dependency order from each HTML page. Edit the appropriate `.css` file directly; no formatter or CSS refresh script is needed.

To rebuild the JavaScript bundles after editing source modules, run `python3 -S scripts/build-offline.py` from this directory.

I document the Python implementation separately in `../Original/README.md`.

## GitHub Pages deployment

I publish the static website directly from the repository's `main` branch. The `CartPole/` folder in the ZIP is a packaging folder: when creating the GitHub repository, I place **its contents at the repository root**. There is no need to upload the outer `CartPole/` folder.

The root `index.html` is the website homepage. The other website pages and `assets/` are also at the repository root. All website resources use relative paths to support project repositories hosted under a GitHub Pages subpath. GitHub Pages uses the root `404.html` for unavailable routes.

To publish the website:

1. Push the project files to the `main` branch.
2. Open **Settings → Pages** in the repository.
3. Under **Build and deployment**, choose **Deploy from a branch**, then select **main** and **/(root)**, and save.
4. After GitHub publishes the site, check the homepage, demo, navigation, page refreshes, and browser console.

The verification workflow runs source tests, bundle-parity checks and deployment-path checks on pushes and pull requests. GitHub Pages branch deployment remains independent of the workflow; requiring successful checks before merging is a repository setting.

**Runtime boundary:** GitHub Pages hosts the HTML, CSS, and JavaScript companion. It does not execute `Original/cartpole.py` or run the Python training process. I run that implementation separately using `../Original/README.md`.

**Local checks:** From the repository root:

```bash
python3 -S Updated/scripts/build-offline.py
python3 -S Updated/scripts/check-deployment.py
node --test Updated/tests/browser-core.test.mjs
python3 -m unittest discover -s Updated/tests -p 'test_*.py'
```

The already-generated JavaScript bundles in `../assets/js/` are included, so visitors need no Python, Node.js, or build tools to use the published website.

## Project documentation and permissions

I keep the project overview in the repository-root `README.md`. The root `LICENSE` explains permissions for project-authored material, and `THIRD_PARTY_NOTICES.md` contains the complete upstream license notices and only third-party attribution. The website also includes legal, privacy, and accessibility pages.
