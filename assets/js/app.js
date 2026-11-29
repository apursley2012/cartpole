/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /app.js                                                               *
 * Purpose: Coordinates simulation state, training controls and score          *
 *          displays.                                                          *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

import { CartPoleEnvironment } from './cartpole-env.js';
import { DQNAgent } from './dqn-agent.js';
import { STATE_INDEX } from './config.js';
import { createCanvasRenderer } from './canvas-renderer.js';

const SCORE_HISTORY_LIMIT = 100;
const TRAINING_LOG_LIMIT = 200;
const CONTINUOUS_STEPS_PER_FRAME = 4;

const environment = new CartPoleEnvironment();
let agent = new DQNAgent();
let state = environment.reset();
let running = false;
let manualMode = false;
let episode = 0;
// Keep only the rolling score window shown by the UI and chart.
let scores = [];
let pendingSingleEpisode = false;
// The score chart changes only when an episode completes or history resets.
let lastChartEpisode = -1;
let lastDrawnState = null;

/**
 * Return a required DOM element and fail with a useful message if markup and
 * JavaScript ever drift out of sync.
 *
 * @param {string} id
 * @returns {HTMLElement}
 */
function getRequiredElement(id) {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error(`Missing required element: #${id}`);
  }

  return element;
}

const elements = Object.freeze({
  canvas: getRequiredElement('cartpoleCanvas'),
  chart: getRequiredElement('scoreChart'),
  trainingLog: getRequiredElement('trainingLog'),
  startButton: getRequiredElement('startBtn'),
  episodeButton: getRequiredElement('episodeBtn'),
  pauseButton: getRequiredElement('pauseBtn'),
  resetButton: getRequiredElement('resetBtn'),
  clearLogButton: getRequiredElement('clearLogBtn'),
  agentModeButton: getRequiredElement('agentModeBtn'),
  manualModeButton: getRequiredElement('manualModeBtn'),
  leftButton: getRequiredElement('leftBtn'),
  rightButton: getRequiredElement('rightBtn'),
  manualControls: getRequiredElement('manualControls'),
  modeText: getRequiredElement('modeText'),
  statusText: getRequiredElement('statusText'),
  episodeCount: getRequiredElement('episodeCount'),
  scoreValue: getRequiredElement('scoreValue'),
  averageScore: getRequiredElement('averageScore'),
  bestScore: getRequiredElement('bestScore'),
  epsilonValue: getRequiredElement('epsilonValue'),
  memoryValue: getRequiredElement('memoryValue'),
  cartPosition: getRequiredElement('cartPosition'),
  cartVelocity: getRequiredElement('cartVelocity'),
  poleAngle: getRequiredElement('poleAngle'),
  poleVelocity: getRequiredElement('poleVelocity'),
  chartRunCount: getRequiredElement('chartRunCount'),
  chartDescription: getRequiredElement('chart-description'),
});

const { drawCartPole, drawChart } = createCanvasRenderer(
  elements.canvas,
  elements.chart
);

function log(message) {
  const item = document.createElement('li');
  item.textContent = message;
  elements.trainingLog.prepend(item);

  // Keep recent diagnostics visible without retaining an unlimited DOM history.
  while (elements.trainingLog.children.length > TRAINING_LOG_LIMIT) {
    elements.trainingLog.lastElementChild.remove();
  }
}

function finishEpisode() {
  const score = environment.steps;

  scores.push(score);

  if (scores.length > SCORE_HISTORY_LIMIT) {
    scores.shift();
  }

  episode += 1;
  const average =
    scores.reduce((total, value) => total + value, 0) / scores.length;
  elements.chartDescription.textContent =
    `${episode} completed ${episode === 1 ? 'episode' : 'episodes'}. ` +
    `Latest score: ${score}. Average of the last ${scores.length} ` +
    `${scores.length === 1 ? 'score' : 'scores'}: ${average.toFixed(1)}.`;
  log(
    `Run ${episode}: exploration ${agent.explorationRate.toFixed(3)}, ` +
      `score ${score}`
  );

  state = environment.reset();
  pendingSingleEpisode = false;

  /*
   * Compatibility note: the original browser implementation performs one
   * additional replay pass when an episode ends. It is intentionally retained.
   */
  if (!manualMode) {
    agent.experienceReplay();
  }
}

function takeStep(action) {
  const previousState = [...state];
  const result = environment.step(action);

  state = result.state;

  if (!manualMode) {
    agent.remember(
      previousState,
      action,
      result.reward,
      state,
      result.terminal
    );
    agent.experienceReplay();
  }

  if (result.terminal) {
    finishEpisode();
  }
}

function setText(element, value) {
  if (element.textContent !== value) {
    element.textContent = value;
  }
}

function updateUI() {
  const average =
    scores.length > 0
      ? scores.reduce((sum, value) => sum + value, 0) / scores.length
      : 0;

  setText(elements.episodeCount, String(episode));
  setText(elements.scoreValue, String(environment.steps));
  setText(elements.averageScore, average.toFixed(1));
  setText(
    elements.bestScore,
    scores.length > 0 ? String(Math.max(...scores)) : '0'
  );
  setText(elements.epsilonValue, agent.explorationRate.toFixed(3));
  setText(elements.memoryValue, agent.memory.length.toLocaleString());
  setText(elements.cartPosition, state[STATE_INDEX.cartPosition].toFixed(3));
  setText(elements.cartVelocity, state[STATE_INDEX.cartVelocity].toFixed(3));
  setText(
    elements.poleAngle,
    `${((state[STATE_INDEX.poleAngle] * 180) / Math.PI).toFixed(2)}°`
  );
  setText(
    elements.poleVelocity,
    state[STATE_INDEX.poleAngularVelocity].toFixed(3)
  );
  setText(
    elements.chartRunCount,
    `${episode} ${episode === 1 ? 'RUN' : 'RUNS'}`
  );

  setText(
    elements.statusText,
    running
      ? 'Training'
      : pendingSingleEpisode
        ? 'Running Episode'
        : manualMode
          ? 'Manual Control'
          : 'Ready'
  );
}

function loop() {
  if (running || pendingSingleEpisode) {
    /*
     * Continuous mode advances faster than one-episode mode so training remains
     * practical while the animation loop still owns all visible updates.
     */
    const stepsPerFrame = running ? CONTINUOUS_STEPS_PER_FRAME : 1;

    for (let i = 0; i < stepsPerFrame; i += 1) {
      takeStep(agent.act(state));
    }
  }

  if (lastDrawnState !== state) {
    drawCartPole(state);
    lastDrawnState = state;
  }
  if (lastChartEpisode !== episode) {
    drawChart(scores);
    lastChartEpisode = episode;
  }
  updateUI();
  requestAnimationFrame(loop);
}

function setModeUI() {
  elements.agentModeButton.classList.toggle('active', !manualMode);
  elements.manualModeButton.classList.toggle('active', manualMode);
  elements.agentModeButton.setAttribute('aria-pressed', String(!manualMode));
  elements.manualModeButton.setAttribute('aria-pressed', String(manualMode));
  elements.manualControls.hidden = !manualMode;
  elements.modeText.textContent = manualMode ? 'Manual Mode' : 'AI Agent Mode';
}

function selectAgentMode() {
  manualMode = false;
  running = false;
  pendingSingleEpisode = false;
  setModeUI();
  log('AI agent mode selected.');
}

function selectManualMode() {
  manualMode = true;
  running = false;
  pendingSingleEpisode = false;
  state = environment.reset();
  setModeUI();
  log('Manual control selected.');
}

elements.startButton.addEventListener('click', () => {
  manualMode = false;
  running = true;
  pendingSingleEpisode = false;
  setModeUI();
  log('Continuous training started.');
});

elements.episodeButton.addEventListener('click', () => {
  manualMode = false;
  running = false;
  pendingSingleEpisode = true;
  setModeUI();
  log('Running one training episode.');
});

elements.pauseButton.addEventListener('click', () => {
  running = false;
  pendingSingleEpisode = false;
  log('Simulation paused.');
});

elements.resetButton.addEventListener('click', () => {
  running = false;
  pendingSingleEpisode = false;
  episode = 0;
  scores = [];
  lastChartEpisode = -1;
  elements.chartDescription.textContent = 'No completed episodes yet.';
  agent = new DQNAgent();
  state = environment.reset();
  elements.trainingLog.replaceChildren();
  log('Simulation reset. The agent is ready.');
});

elements.clearLogButton.addEventListener('click', () => {
  elements.trainingLog.replaceChildren();
});

elements.agentModeButton.addEventListener('click', selectAgentMode);
elements.manualModeButton.addEventListener('click', selectManualMode);
elements.leftButton.addEventListener('click', () => {
  if (manualMode) takeStep(0);
});
elements.rightButton.addEventListener('click', () => {
  if (manualMode) takeStep(1);
});

window.addEventListener('keydown', (event) => {
  // Do not hijack arrow keys while users operate other controls or edit text.
  const target = event.target;
  if (
    !manualMode ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (target instanceof Element &&
      target.closest('button, a, input, select, textarea, [contenteditable]'))
  ) {
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    takeStep(0);
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    takeStep(1);
  }
});

setModeUI();
loop();
