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

import { pageHref } from './paths.js';

/** Create the shared brand anchor and image-based mark.
 * @returns {HTMLAnchorElement} Brand link with its accessible name.
 */
export function createBrand() {
  const link = document.createElement('a');
  link.className = 'brand';
  link.href = pageHref('index.html');

  const mark = document.createElement('span');
  mark.className = 'brand-mark';
  mark.setAttribute('aria-hidden', 'true');

  const icon = document.createElement('img');
  icon.className = 'brand-icon-image';
  icon.src = './assets/images/cartpole-logo.png?v=original-selected';
  icon.alt = '';
  icon.width = 48;
  icon.height = 48;
  mark.append(icon);

  const text = document.createElement('span');
  const eyebrow = document.createElement('small');
  eyebrow.textContent = 'Interactive Reinforcement Learning';
  text.append(eyebrow, document.createTextNode('CartPole // Balance Lab'));

  link.append(mark, text);
  return link;
}
