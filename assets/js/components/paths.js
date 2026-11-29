/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /paths.js                                                             *
 * Purpose: Resolves repository-relative page and notebook links.              *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

/** Identify the current HTML page for navigation highlighting.
 * @returns {string} Last pathname segment, defaulting to index.html.
 */
export function currentPage() {
  return window.location.pathname.split("/").pop() || "index.html";
}

/** Resolve a sibling website page without assuming a GitHub Pages domain root.
 * @param {string} filename - HTML page filename.
 * @returns {string} Relative link to that HTML page.
 */
export function pageHref(filename) {
  return `./${filename}`;
}

/** Link to the separately maintained Python/Jupyter notebook.
 * @returns {string} Relative path from any website page at the repository root.
 */
export function notebookHref() {
  return "./Original/cartpole.ipynb";
}
