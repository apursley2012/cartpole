/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /offline-shell.js                                                     *
 * Purpose: Bundles editable browser modules for offline use.                  *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

(function () {
"use strict";
const factories = Object.create(null);
const cache = Object.create(null);
function load(name) {
  if (cache[name]) return cache[name];
  const factory = factories[name];
  if (!factory) throw new Error(`Missing bundled module: ${name}`);
  const exports = Object.create(null);
  cache[name] = exports;
  factory(load, exports);
  return exports;
}
factories['components/site-shell.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /site-shell.js                                                        *
 * Purpose: Assembles shared site header and footer on each page.              *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

const {renderFooter} = load('components/site-footer.js');
const {renderHeader} = load('components/site-header.js');
renderHeader();
renderFooter();


};
factories['components/site-footer.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /site-footer.js                                                       *
 * Purpose: Builds the shared footer and its informational links.              *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

const {pageHref} = load('components/paths.js');
/** Insert the shared footer into its existing page target.
 * @returns {void}
 */
function renderFooter() {
  const target = document.querySelector("[data-site-footer]");
  if (!target) return;

  target.classList.add("site-footer");

  const summary = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = "CartPole // Balance Lab";
  const description = document.createElement("p");
  description.textContent =
    "An interactive reinforcement-learning experience built from my " +
    "CartPole-v1 Deep Q-Learning implementation.";
  summary.append(title, description);

  const links = document.createElement("div");
  links.className = "footer-links";

  [
    ["Home", "index.html"],
    ["Live Demo", "demo.html"],
    ["Case Study", "case-study.html"],
    ["Articles", "articles.html"],
    ["Development Record", "project-record.html"],
    ["Privacy", "privacy.html"],
    ["Credits & Legal", "legal.html"],
    ["Accessibility", "accessibility.html"],
  ].forEach(([label, filename]) => {
    const link = document.createElement("a");
    link.href = pageHref(filename);
    link.textContent = label;
    links.append(link);
  });

  const copyright = document.createElement("p");
  const year = document.createElement("span");
  year.dataset.currentYear = "";
  year.textContent = String(new Date().getFullYear());
  copyright.append(
    "© ",
    year,
    " Alysha Pursley. Project-authored portions are all rights reserved.",
  );

  target.replaceChildren(summary, links, copyright);
}

exports.renderFooter = renderFooter;
};
factories['components/paths.js'] = function (load, exports) {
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
function currentPage() {
  return window.location.pathname.split("/").pop() || "index.html";
}

/** Resolve a sibling website page without assuming a GitHub Pages domain root.
 * @param {string} filename - HTML page filename.
 * @returns {string} Relative link to that HTML page.
 */
function pageHref(filename) {
  return `./${filename}`;
}

/** Link to the separately maintained Python/Jupyter notebook.
 * @returns {string} Relative path from any website page at the repository root.
 */
function notebookHref() {
  return "./Original/cartpole.ipynb";
}

exports.currentPage = currentPage;
exports.pageHref = pageHref;
exports.notebookHref = notebookHref;
};
factories['components/site-header.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /site-header.js                                                       *
 * Purpose: Builds the shared site header and navigation container.            *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

const {createBrand} = load('components/brand.js');
const {createNavigation} = load('components/navigation.js');
/** Insert the shared header and attach mobile-navigation controls.
 * @returns {void}
 */
function renderHeader() {
  const target = document.querySelector("[data-site-header]");
  if (!target) return;

  target.classList.add("site-header");

  const navigation = createNavigation();
  navigation.id = "primary-navigation";

  const toggle = document.createElement("button");
  toggle.className = "mobile-nav-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-controls", navigation.id);
  toggle.setAttribute("aria-expanded", "false");
  toggle.textContent = "Menu";

  toggle.addEventListener("click", () => {
    const isOpen = navigation.dataset.open === "true";
    navigation.dataset.open = String(!isOpen);
    toggle.setAttribute("aria-expanded", String(!isOpen));
    toggle.textContent = isOpen ? "Menu" : "Close";
  });

  /*
   * Escape closes the mobile menu and returns focus to its trigger.
   * Closing after a navigation choice avoids leaving an expanded menu state
   * if a client-side navigation mechanism is introduced later.
   */
  navigation.addEventListener("keydown", event => {
    if (event.key === "Escape" && navigation.dataset.open === "true") {
      navigation.dataset.open = "false";
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
      toggle.focus();
    }
  });

  navigation.addEventListener("click", event => {
    if (
      event.target instanceof Element &&
      event.target.closest("a") &&
      navigation.dataset.open === "true"
    ) {
      navigation.dataset.open = "false";
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "Menu";
    }
  });

  target.replaceChildren(createBrand(), toggle, navigation);
}

exports.renderHeader = renderHeader;
};
factories['components/brand.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /brand.js                                                             *
 * Purpose: Creates the shared brand element used by the site shell.           *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

const {pageHref} = load('components/paths.js');
/** Create the shared brand anchor and image-based mark.
 * @returns {HTMLAnchorElement} Brand link with its accessible name.
 */
function createBrand() {
  const link = document.createElement("a");
  link.className = "brand";
  link.href = pageHref("index.html");

  const mark = document.createElement("span");
  mark.className = "brand-mark";
  mark.setAttribute("aria-hidden", "true");

  const icon = document.createElement("img");
  icon.className = "brand-icon-image";
  icon.src = "./assets/images/cartpole-logo.png?v=original-selected";
  icon.alt = "";
  icon.width = 48;
  icon.height = 48;
  mark.append(icon);

  const text = document.createElement("span");
  const eyebrow = document.createElement("small");
  eyebrow.textContent = "Interactive Reinforcement Learning";
  text.append(eyebrow, document.createTextNode("CartPole // Balance Lab"));

  link.append(mark, text);
  return link;
}

exports.createBrand = createBrand;
};
factories['components/navigation.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /navigation.js                                                        *
 * Purpose: Creates navigation links and identifies the active page.           *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

const {currentPage, notebookHref, pageHref} = load('components/paths.js');
const navigationItems = [
  { label: "Home", filename: "index.html", matches: ["index.html"] },
  { label: "Live Demo", filename: "demo.html", matches: ["demo.html"] },
  {
    label: "Case Study",
    filename: "case-study.html",
    matches: ["case-study.html"],
  },
  {
    label: "Articles",
    filename: "articles.html",
    matches: ["articles.html", "dqn-cartpole.html", "reinforce-a2c-cartpole.html", "policy-gradient-pseudocode.html"],
  },
  {
    label: "Development Record",
    filename: "project-record.html",
    matches: ["project-record.html"],
  },
];

/** Build the shared page navigation with the active section indicated.
 * @returns {HTMLElement} Navigation container for the current page.
 */
function createNavigation() {
  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Primary navigation");
  const page = currentPage();

  navigationItems.forEach(({ label, filename, matches }) => {
    const link = document.createElement("a");
    link.href = pageHref(filename);
    link.textContent = label;
    if (matches.includes(page)) {
      link.setAttribute("aria-current", "page");
    }
    nav.append(link);
  });

  const notebook = document.createElement("a");
  notebook.className = "nav-source";
  notebook.href = notebookHref();
  notebook.textContent = "Open Notebook ↗";
  nav.append(notebook);

  return nav;
}

exports.createNavigation = createNavigation;
};
load('components/site-shell.js');
})();
