/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /offline-bundle.js                                                    *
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
factories['app.js'] = function (load, exports) {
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

const {CartPoleEnvironment} = load('cartpole-env.js');
const {DQNAgent} = load('dqn-agent.js');
const {STATE_INDEX} = load('config.js');
const {createCanvasRenderer} = load('canvas-renderer.js');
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
  canvas: getRequiredElement("cartpoleCanvas"),
  chart: getRequiredElement("scoreChart"),
  trainingLog: getRequiredElement("trainingLog"),
  startButton: getRequiredElement("startBtn"),
  episodeButton: getRequiredElement("episodeBtn"),
  pauseButton: getRequiredElement("pauseBtn"),
  resetButton: getRequiredElement("resetBtn"),
  clearLogButton: getRequiredElement("clearLogBtn"),
  agentModeButton: getRequiredElement("agentModeBtn"),
  manualModeButton: getRequiredElement("manualModeBtn"),
  leftButton: getRequiredElement("leftBtn"),
  rightButton: getRequiredElement("rightBtn"),
  manualControls: getRequiredElement("manualControls"),
  modeText: getRequiredElement("modeText"),
  statusText: getRequiredElement("statusText"),
  episodeCount: getRequiredElement("episodeCount"),
  scoreValue: getRequiredElement("scoreValue"),
  averageScore: getRequiredElement("averageScore"),
  bestScore: getRequiredElement("bestScore"),
  epsilonValue: getRequiredElement("epsilonValue"),
  memoryValue: getRequiredElement("memoryValue"),
  cartPosition: getRequiredElement("cartPosition"),
  cartVelocity: getRequiredElement("cartVelocity"),
  poleAngle: getRequiredElement("poleAngle"),
  poleVelocity: getRequiredElement("poleVelocity"),
  chartRunCount: getRequiredElement("chartRunCount"),
  chartDescription: getRequiredElement("chart-description"),
});

const { drawCartPole, drawChart } = createCanvasRenderer(
  elements.canvas,
  elements.chart,
);

function log(message) {
  const item = document.createElement("li");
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
  const average = scores.reduce((total, value) => total + value, 0) / scores.length;
  elements.chartDescription.textContent =
    `${episode} completed ${episode === 1 ? "episode" : "episodes"}. ` +
    `Latest score: ${score}. Average of the last ${scores.length} ` +
    `${scores.length === 1 ? "score" : "scores"}: ${average.toFixed(1)}.`;
  log(
    `Run ${episode}: exploration ${agent.explorationRate.toFixed(3)}, ` +
    `score ${score}`,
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
      result.terminal,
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
  setText(elements.bestScore, scores.length > 0 ? String(Math.max(...scores)) : "0");
  setText(elements.epsilonValue, agent.explorationRate.toFixed(3));
  setText(elements.memoryValue, agent.memory.length.toLocaleString());
  setText(elements.cartPosition, state[STATE_INDEX.cartPosition].toFixed(3));
  setText(elements.cartVelocity, state[STATE_INDEX.cartVelocity].toFixed(3));
  setText(elements.poleAngle, `${(
      state[STATE_INDEX.poleAngle] *
      180 /
      Math.PI
    ).toFixed(2)}°`);
  setText(elements.poleVelocity, state[STATE_INDEX.poleAngularVelocity].toFixed(3));
  setText(elements.chartRunCount, `${episode} ${episode === 1 ? "RUN" : "RUNS"}`);

  setText(elements.statusText, running
      ? "Training"
      : pendingSingleEpisode
        ? "Running Episode"
        : manualMode
          ? "Manual Control"
          : "Ready");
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
  elements.agentModeButton.classList.toggle("active", !manualMode);
  elements.manualModeButton.classList.toggle("active", manualMode);
  elements.agentModeButton.setAttribute(
    "aria-pressed",
    String(!manualMode),
  );
  elements.manualModeButton.setAttribute(
    "aria-pressed",
    String(manualMode),
  );
  elements.manualControls.hidden = !manualMode;
  elements.modeText.textContent =
    manualMode ? "Manual Mode" : "AI Agent Mode";
}

function selectAgentMode() {
  manualMode = false;
  running = false;
  pendingSingleEpisode = false;
  setModeUI();
  log("AI agent mode selected.");
}

function selectManualMode() {
  manualMode = true;
  running = false;
  pendingSingleEpisode = false;
  state = environment.reset();
  setModeUI();
  log("Manual control selected.");
}

elements.startButton.addEventListener("click", () => {
  manualMode = false;
  running = true;
  pendingSingleEpisode = false;
  setModeUI();
  log("Continuous training started.");
});

elements.episodeButton.addEventListener("click", () => {
  manualMode = false;
  running = false;
  pendingSingleEpisode = true;
  setModeUI();
  log("Running one training episode.");
});

elements.pauseButton.addEventListener("click", () => {
  running = false;
  pendingSingleEpisode = false;
  log("Simulation paused.");
});

elements.resetButton.addEventListener("click", () => {
  running = false;
  pendingSingleEpisode = false;
  episode = 0;
  scores = [];
  lastChartEpisode = -1;
  elements.chartDescription.textContent = "No completed episodes yet.";
  agent = new DQNAgent();
  state = environment.reset();
  elements.trainingLog.replaceChildren();
  log("Simulation reset. The agent is ready.");
});

elements.clearLogButton.addEventListener("click", () => {
  elements.trainingLog.replaceChildren();
});

elements.agentModeButton.addEventListener("click", selectAgentMode);
elements.manualModeButton.addEventListener("click", selectManualMode);
elements.leftButton.addEventListener("click", () => {
  if (manualMode) takeStep(0);
});
elements.rightButton.addEventListener("click", () => {
  if (manualMode) takeStep(1);
});

window.addEventListener("keydown", event => {
  // Do not hijack arrow keys while users operate other controls or edit text.
  const target = event.target;
  if (
    !manualMode ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (target instanceof Element &&
      target.closest("button, a, input, select, textarea, [contenteditable]"))
  ) {
    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    takeStep(0);
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    takeStep(1);
  }
});

setModeUI();
loop();


};
factories['cartpole-env.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /cartpole-env.js                                                      *
 * Purpose: Implements CartPole physics and episode termination in the         *
 *          browser.                                                           *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

/*
 * CartPole physics follow the Gym/Gymnasium classic-control formulation.
 * Source: https://github.com/Farama-Foundation/Gymnasium/blob/main/gymnasium/envs/classic_control/cartpole.py
 * License and attribution details: ../../../../THIRD_PARTY_NOTICES.md
 */
const {CARTPOLE_DEFAULTS} = load('config.js');
/**
 * Browser implementation of the CartPole-v1 dynamics used by the original
 * interactive project.
 */
class CartPoleEnvironment {
  constructor(config = CARTPOLE_DEFAULTS) {
    if (!config || typeof config !== "object") {
      throw new TypeError("CartPole configuration must be an object.");
    }
    const positiveFields = [
      "gravity",
      "massCart",
      "massPole",
      "poleHalfLength",
      "forceMagnitude",
      "timeStepSeconds",
      "thetaThresholdDegrees",
      "xThreshold",
    ];
    for (const key of positiveFields) {
      if (typeof config[key] !== "number" ||
        !Number.isFinite(config[key]) || config[key] <= 0) {
        throw new RangeError(`${key} must be a positive finite number.`);
      }
    }
    if (config.thetaThresholdDegrees >= 90) {
      throw new RangeError("thetaThresholdDegrees must be below 90.");
    }
    if (!Number.isSafeInteger(config.maxSteps) || config.maxSteps <= 0) {
      throw new RangeError("maxSteps must be a positive safe integer.");
    }
    this.gravity = config.gravity;
    this.massCart = config.massCart;
    this.massPole = config.massPole;
    this.totalMass = this.massPole + this.massCart;
    this.length = config.poleHalfLength;
    this.poleMassLength = this.massPole * this.length;
    this.forceMag = config.forceMagnitude;
    this.tau = config.timeStepSeconds;
    this.thetaThresholdRadians =
      config.thetaThresholdDegrees * Math.PI / 180;
    this.xThreshold = config.xThreshold;
    this.maxSteps = config.maxSteps;

    this.reset();
  }

  /**
   * Reset the environment using the same random initialization range as the
   * original implementation.
   *
   * @returns {number[]} A copy of the four-value environment state.
   */
  reset() {
    this.state = Array.from(
      { length: 4 },
      () => Math.random() * 0.1 - 0.05,
    );
    this.steps = 0;

    return [...this.state];
  }

  /**
   * Advance the environment by one action.
   *
   * `terminal` is retained for backward compatibility. `terminated` and
   * `truncated` are additional metadata and do not change existing behavior.
   *
   * @param {0|1} action 0 applies left force; 1 applies right force.
   * @returns {{
   *   state: number[],
   *   reward: number,
   *   terminal: boolean,
   *   terminated: boolean,
   *   truncated: boolean,
   *   score: number
   * }}
   */
  step(action) {
    if (action !== 0 && action !== 1) {
      throw new RangeError(`Action must be 0 or 1; received ${String(action)}.`);
    }

    const [x, xDot, theta, thetaDot] = this.state;
    const force = action === 1 ? this.forceMag : -this.forceMag;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    /*
     * Keep the equation order close to Gymnasium's classic-control source so
     * the browser physics can be compared directly with the referenced model.
     */
    const temp =
      (
        force +
        this.poleMassLength * thetaDot * thetaDot * sinTheta
      ) / this.totalMass;

    const thetaAcc =
      (this.gravity * sinTheta - cosTheta * temp) /
      (
        this.length *
        (
          4 / 3 -
          this.massPole * cosTheta * cosTheta / this.totalMass
        )
      );

    const xAcc =
      temp -
      this.poleMassLength * thetaAcc * cosTheta / this.totalMass;

    // Use explicit Euler integration to match the referenced CartPole model.
    this.state = [
      x + this.tau * xDot,
      xDot + this.tau * xAcc,
      theta + this.tau * thetaDot,
      thetaDot + this.tau * thetaAcc,
    ];
    this.steps += 1;

    /*
     * Track physical failure separately from the 500-step time limit while
     * retaining the combined `terminal` flag used by the existing agent.
     */
    const terminated =
      Math.abs(this.state[0]) > this.xThreshold ||
      Math.abs(this.state[2]) > this.thetaThresholdRadians;
    const truncated = this.steps >= this.maxSteps;
    const terminal = terminated || truncated;

    return {
      state: [...this.state],
      // Preserve the original reward rule exactly.
      reward: terminal && this.steps < this.maxSteps ? -1 : 1,
      terminal,
      terminated,
      truncated,
      score: this.steps,
    };
  }
}

exports.CartPoleEnvironment = CartPoleEnvironment;
};
factories['config.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /config.js                                                            *
 * Purpose: Centralizes physics, agent defaults and neural-network dimensions. *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

/**
 * Shared configuration for the browser CartPole experience.
 *
 * The learning defaults follow the attributed CartPole DQN starter values.
 * Source lineage: https://github.com/gsurma/cartpole
 * License details: ../../../../THIRD_PARTY_NOTICES.md.
 */
/**
 * @typedef {object} AgentSettings
 * @property {number} gamma
 * @property {number} learningRate
 * @property {number} memorySize
 * @property {number} batchSize
 * @property {number} explorationRate
 * @property {number} explorationMin
 * @property {number} explorationDecay
 * @property {"legacy" | "full-backprop"} trainingMode
 * @property {number} targetSyncInterval
 */

/** @type {Readonly<AgentSettings>} Agent learning and replay defaults. */
const AGENT_DEFAULTS = Object.freeze({
  gamma: 0.95,
  learningRate: 0.001,
  memorySize: 1_000_000,
  batchSize: 20,
  explorationRate: 1.0,
  explorationMin: 0.01,
  explorationDecay: 0.995,
  trainingMode: "legacy",
  targetSyncInterval: 100,
});

// Dense network dimensions mirror the maintained source model.
const NETWORK_SHAPE = Object.freeze({
  input: 4,
  hidden1: 24,
  hidden2: 24,
  output: 2,
});

// Browser physics constants for the CartPole-v1-style environment.
const CARTPOLE_DEFAULTS = Object.freeze({
  gravity: 9.8,
  massCart: 1.0,
  massPole: 0.1,
  poleHalfLength: 0.5,
  forceMagnitude: 10.0,
  timeStepSeconds: 0.02,
  thetaThresholdDegrees: 12,
  xThreshold: 2.4,
  maxSteps: 500,
});

// Named positions keep state-vector access readable across UI/rendering code.
const STATE_INDEX = Object.freeze({
  cartPosition: 0,
  cartVelocity: 1,
  poleAngle: 2,
  poleAngularVelocity: 3,
});

exports.AGENT_DEFAULTS = AGENT_DEFAULTS;
exports.NETWORK_SHAPE = NETWORK_SHAPE;
exports.CARTPOLE_DEFAULTS = CARTPOLE_DEFAULTS;
exports.STATE_INDEX = STATE_INDEX;
};
factories['dqn-agent.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /dqn-agent.js                                                         *
 * Purpose: Implements action selection, replay and neural-network updates.    *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

/*
 * The DQN architecture and core hyperparameter lineage follow the CartPole
 * starter implementation associated with Grzegorz Surma's MIT-licensed source:
 * https://github.com/gsurma/cartpole
 * License details: ../../../../THIRD_PARTY_NOTICES.md
 *
 * The browser implementation, compatibility mode, and full-backprop option
 * are maintained as project-specific JavaScript source.
 */
const {AGENT_DEFAULTS, NETWORK_SHAPE} = load('config.js');
const {ReplayBuffer} = load('replay-buffer.js');
const TEMPORAL_DIFFERENCE_ERROR_LIMIT = 10;
const LEGACY_HIDDEN_LAYER_UPDATE_SCALE = 0.2;
const WEIGHT_INITIALIZATION_RANGE = 0.16;

/** Reject malformed observations before they can enter prediction or policy logic. */
function requireFiniteState(state) {
  if (
    !Array.isArray(state) ||
    state.length !== NETWORK_SHAPE.input ||
    !state.every(Number.isFinite)
  ) {
    throw new TypeError("State must contain four finite numbers.");
  }
}

/**
 * Small neural-network DQN agent used by the browser demo.
 *
 * The default `legacy` training mode intentionally preserves the project's
 * original learning behavior. A standards-oriented `full-backprop` mode is
 * available as an opt-in without changing the existing demo's default logic.
 */
class DQNAgent {

  constructor(config = {}) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new TypeError("Agent configuration must be an object.");
    }

    const settings = { ...AGENT_DEFAULTS, ...config };

    const isFiniteNumber = value =>
      typeof value === "number" && Number.isFinite(value);
    const isProbability = value =>
      isFiniteNumber(value) && value >= 0 && value <= 1;

    if (!isProbability(settings.gamma)) {
      throw new RangeError("gamma must be between 0 and 1.");
    }
    if (!isFiniteNumber(settings.learningRate) || settings.learningRate <= 0) {
      throw new RangeError("learningRate must be a positive finite number.");
    }
    for (const key of ["memorySize", "batchSize", "targetSyncInterval"]) {
      if (!Number.isSafeInteger(settings[key]) || settings[key] <= 0) {
        throw new RangeError(`${key} must be a positive safe integer.`);
      }
    }
    if (settings.batchSize > settings.memorySize) {
      throw new RangeError("batchSize must not exceed memorySize.");
    }
    if (
      !isProbability(settings.explorationRate) ||
      !isProbability(settings.explorationMin) ||
      !isProbability(settings.explorationDecay) ||
      settings.explorationRate < settings.explorationMin
    ) {
      throw new RangeError("Exploration settings must be valid probabilities, with explorationRate at least explorationMin.");
    }
    if (!["legacy", "full-backprop"].includes(settings.trainingMode)) {
      throw new RangeError("trainingMode must be legacy or full-backprop.");
    }

    this.gamma = settings.gamma;
    this.learningRate = settings.learningRate;
    this.memorySize = settings.memorySize;
    this.batchSize = settings.batchSize;
    this.explorationRate = settings.explorationRate;
    this.explorationMin = settings.explorationMin;
    this.explorationDecay = settings.explorationDecay;
    this.trainingMode = settings.trainingMode;
    this.targetSyncInterval = settings.targetSyncInterval;
    this.trainingSteps = 0;

    this.memory = new ReplayBuffer(this.memorySize);
    this.w1 = this.createWeightMatrix(
      NETWORK_SHAPE.input,
      NETWORK_SHAPE.hidden1,
    );
    this.b1 = new Array(NETWORK_SHAPE.hidden1).fill(0);
    this.w2 = this.createWeightMatrix(
      NETWORK_SHAPE.hidden1,
      NETWORK_SHAPE.hidden2,
    );
    this.b2 = new Array(NETWORK_SHAPE.hidden2).fill(0);
    this.w3 = this.createWeightMatrix(
      NETWORK_SHAPE.hidden2,
      NETWORK_SHAPE.output,
    );
    this.b3 = new Array(NETWORK_SHAPE.output).fill(0);

    this.syncTargetNetwork();
  }

  /**
   * Create a randomly initialized weight matrix using the same initialization
   * range as the original implementation.
   */
  createWeightMatrix(rows, columns) {
    return Array.from(
      { length: rows },
      () => Array.from(
        { length: columns },
        () => (Math.random() - 0.5) * WEIGHT_INITIALIZATION_RANGE,
      ),
    );
  }

  /**
   * Apply a dense layer.
   *
   * @param {number[]} input
   * @param {number[][]} weights
   * @param {number[]} bias
   * @param {boolean} useRelu
   * @returns {number[]}
   */
  dense(input, weights, bias, useRelu = true) {
    return bias.map((biasValue, outputIndex) => {
      let sum = biasValue;

      for (let inputIndex = 0; inputIndex < input.length; inputIndex += 1) {
        sum += input[inputIndex] * weights[inputIndex][outputIndex];
      }

      return useRelu ? Math.max(0, sum) : sum;
    });
  }

  /** Predict Q-values for the two actions using the active network.
   * @param {number[]} state - Cart position, velocity, angle, and angular velocity.
   * @returns {number[]} Q-values ordered by action (left, right).
   */
  predict(state) {
    return this.predictWithWeights(
      state,
      this.w1,
      this.b1,
      this.w2,
      this.b2,
      this.w3,
      this.b3,
    );
  }

  /** Predict next-state Q-values using the periodically synchronized target network.
   * @param {number[]} state - Four-element CartPole state.
   * @returns {number[]} Q-values for the two actions.
   */
  predictTarget(state) {
    return this.predictWithWeights(
      state,
      this.targetW1,
      this.targetB1,
      this.targetW2,
      this.targetB2,
      this.targetW3,
      this.targetB3,
    );
  }

  predictWithWeights(state, w1, b1, w2, b2, w3, b3) {
    requireFiniteState(state);
    const hidden1 = this.dense(state, w1, b1, true);
    const hidden2 = this.dense(hidden1, w2, b2, true);

    return this.dense(hidden2, w3, b3, false);
  }

  /**
   * Select an action using the original epsilon-greedy policy.
   *
   * @param {number[]} state
   * @returns {0|1}
   */
  act(state) {
    requireFiniteState(state);
    if (Math.random() < this.explorationRate) {
      return Math.random() < 0.5 ? 0 : 1;
    }

    const qValues = this.predict(state);
    return qValues[1] > qValues[0] ? 1 : 0;
  }

  /** Store a transition for replay. Terminal includes failure and step-limit episodes.
   * @param {number[]} state - State before the action.
   * @param {0|1} action - Selected action.
   * @param {number} reward - Immediate reward.
   * @param {number[]} nextState - State after the action.
   * @param {boolean} terminal - Whether the episode has ended.
   * @returns {void}
   */
  remember(state, action, reward, nextState, terminal) {
    if (
      !Array.isArray(state) ||
      !Array.isArray(nextState) ||
      state.length !== NETWORK_SHAPE.input ||
      nextState.length !== NETWORK_SHAPE.input ||
      !state.every(Number.isFinite) ||
      !nextState.every(Number.isFinite)
    ) {
      throw new TypeError("Transitions require two finite four-number states.");
    }
    if (action !== 0 && action !== 1) {
      throw new RangeError("Transition action must be 0 or 1.");
    }
    if (typeof reward !== "number" || !Number.isFinite(reward)) {
      throw new TypeError("Transition reward must be a finite number.");
    }
    if (typeof terminal !== "boolean") {
      throw new TypeError("Transition terminal flag must be a boolean.");
    }

    this.memory.push({
      state: [...state],
      action,
      reward,
      nextState: [...nextState],
      terminal,
    });
  }

  /**
   * Train one transition.
   *
   * Legacy mode preserves the exact update behavior of the original browser
   * implementation, including updating only the second hidden and output
   * layers. Full-backprop mode is an opt-in corrected implementation.
   */
  trainSample(sample) {
    if (this.trainingMode === "full-backprop") {
      this.trainSampleWithFullBackprop(sample);
      return;
    }

    this.trainSampleLegacy(sample);
  }

  trainSampleLegacy(sample) {
    const hidden1 = this.dense(sample.state, this.w1, this.b1, true);
    const hidden2 = this.dense(hidden1, this.w2, this.b2, true);
    const output = this.dense(hidden2, this.w3, this.b3, false);
    const nextQ = this.predict(sample.nextState);
    const target =
      sample.reward +
      (
        sample.terminal
          ? 0
          : this.gamma * Math.max(...nextQ)
      );
    // Bound temporal-difference errors to prevent unusually large updates.
    const error = Math.max(
      -TEMPORAL_DIFFERENCE_ERROR_LIMIT,
      Math.min(TEMPORAL_DIFFERENCE_ERROR_LIMIT, target - output[sample.action]),
    );

    for (let i = 0; i < NETWORK_SHAPE.hidden2; i += 1) {
      this.w3[i][sample.action] +=
        this.learningRate * error * hidden2[i];
    }
    this.b3[sample.action] += this.learningRate * error;

    // Preserve original ordering: hidden error uses the just-updated w3 value.
    const hidden2Error = this.w3.map(
      row => row[sample.action] * error,
    );

    for (let i = 0; i < NETWORK_SHAPE.hidden2; i += 1) {
      if (hidden2[i] <= 0) {
        continue;
      }

      for (let j = 0; j < NETWORK_SHAPE.hidden1; j += 1) {
        // Preserve the original 0.2 layer-specific update multiplier.
        this.w2[j][i] +=
          this.learningRate *
          hidden2Error[i] *
          hidden1[j] *
          LEGACY_HIDDEN_LAYER_UPDATE_SCALE;
      }

      this.b2[i] +=
        this.learningRate * hidden2Error[i] * LEGACY_HIDDEN_LAYER_UPDATE_SCALE;
    }
  }

  trainSampleWithFullBackprop(sample) {
    const hidden1 = this.dense(sample.state, this.w1, this.b1, true);
    const hidden2 = this.dense(hidden1, this.w2, this.b2, true);
    const output = this.dense(hidden2, this.w3, this.b3, false);
    const nextQ = this.predictTarget(sample.nextState);
    const target =
      sample.reward +
      (
        sample.terminal
          ? 0
          : this.gamma * Math.max(...nextQ)
      );
    // Bound temporal-difference errors to prevent unusually large updates.
    const error = Math.max(
      -TEMPORAL_DIFFERENCE_ERROR_LIMIT,
      Math.min(TEMPORAL_DIFFERENCE_ERROR_LIMIT, target - output[sample.action]),
    );

    // Use the same pre-update weights for every gradient; in-place updates would change backpropagation.
    const outputGradient = error;
    const hidden2Gradient = new Array(NETWORK_SHAPE.hidden2).fill(0);
    const hidden1Gradient = new Array(NETWORK_SHAPE.hidden1).fill(0);

    for (let i = 0; i < NETWORK_SHAPE.hidden2; i += 1) {
      hidden2Gradient[i] =
        hidden2[i] > 0
          ? this.w3[i][sample.action] * outputGradient
          : 0;
    }

    for (let j = 0; j < NETWORK_SHAPE.hidden1; j += 1) {
      if (hidden1[j] <= 0) {
        continue;
      }

      let propagatedError = 0;

      for (let i = 0; i < NETWORK_SHAPE.hidden2; i += 1) {
        propagatedError += this.w2[j][i] * hidden2Gradient[i];
      }

      hidden1Gradient[j] = propagatedError;
    }

    for (let i = 0; i < NETWORK_SHAPE.hidden2; i += 1) {
      this.w3[i][sample.action] +=
        this.learningRate * outputGradient * hidden2[i];
    }
    this.b3[sample.action] += this.learningRate * outputGradient;

    for (let j = 0; j < NETWORK_SHAPE.hidden1; j += 1) {
      for (let i = 0; i < NETWORK_SHAPE.hidden2; i += 1) {
        this.w2[j][i] +=
          this.learningRate * hidden2Gradient[i] * hidden1[j];
      }
    }

    for (let i = 0; i < NETWORK_SHAPE.hidden2; i += 1) {
      this.b2[i] += this.learningRate * hidden2Gradient[i];
    }

    for (let k = 0; k < NETWORK_SHAPE.input; k += 1) {
      for (let j = 0; j < NETWORK_SHAPE.hidden1; j += 1) {
        this.w1[k][j] +=
          this.learningRate *
          hidden1Gradient[j] *
          sample.state[k];
      }
    }

    for (let j = 0; j < NETWORK_SHAPE.hidden1; j += 1) {
      this.b1[j] += this.learningRate * hidden1Gradient[j];
    }

    this.trainingSteps += 1;

    if (this.trainingSteps % this.targetSyncInterval === 0) {
      this.syncTargetNetwork();
    }
  }

  /** Train a replay batch only after enough experiences have accumulated.
   * @returns {void}
   */
  experienceReplay() {
    if (this.memory.length < this.batchSize) {
      return;
    }

    /*
     * Legacy mode keeps the original with-replacement batch semantics.
     * The opt-in full-backprop path uses unique samples per replay batch.
     */
    const batch =
      this.trainingMode === "full-backprop"
        ? this.memory.sampleWithoutReplacement(this.batchSize)
        : this.memory.sampleWithReplacement(this.batchSize);

    for (const sample of batch) {
      this.trainSample(sample);
    }

    this.explorationRate = Math.max(
      this.explorationMin,
      this.explorationRate * this.explorationDecay,
    );
  }

  syncTargetNetwork() {
    /*
     * Target weights are consumed only by full-backprop mode; synchronizing
     * them does not alter the default legacy training path.
     */
    this.targetW1 = this.cloneMatrix(this.w1);
    this.targetB1 = [...this.b1];
    this.targetW2 = this.cloneMatrix(this.w2);
    this.targetB2 = [...this.b2];
    this.targetW3 = this.cloneMatrix(this.w3);
    this.targetB3 = [...this.b3];
  }

  cloneMatrix(matrix) {
    return matrix.map(row => [...row]);
  }
}

exports.DQNAgent = DQNAgent;
};
factories['replay-buffer.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /replay-buffer.js                                                     *
 * Purpose: Stores bounded transitions and provides replay sampling methods.   *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

/**
 * Fixed-capacity replay memory backed by a circular buffer.
 *
 * This replaces Array#shift() while preserving the same logical behavior:
 * once full, the oldest experience is discarded when a new one is added.
 */
function randomIndex(random, length) {
  const value = random();

  if (typeof value !== "number" || !Number.isFinite(value) ||
    value < 0 || value >= 1) {
    throw new RangeError("Random source must return a number in [0, 1).");
  }

  return Math.floor(value * length);
}

class ReplayBuffer {
  // Circular-buffer state. #start always identifies the oldest stored item.
  #items;
  #start = 0;
  #size = 0;

  /** @param {number} capacity - Positive integer; invalid values throw RangeError. */
  constructor(capacity) {
    if (!Number.isSafeInteger(capacity) || capacity <= 0 || capacity > 0xFFFFFFFF) {
      throw new RangeError("ReplayBuffer capacity must be an integer between 1 and 4294967295.");
    }

    this.capacity = capacity;
    this.#items = new Array(capacity);
  }

  get length() {
    return this.#size;
  }

  /** Add an experience, overwriting the oldest entry once capacity is reached.
 * @param {*} value - Experience stored by the agent.
 * @returns {void}
 */
  push(value) {
    const writeIndex = (this.#start + this.#size) % this.capacity;

    if (this.#size < this.capacity) {
      this.#items[writeIndex] = value;
      this.#size += 1;
      return;
    }

    this.#items[this.#start] = value;
    this.#start = (this.#start + 1) % this.capacity;
  }

  /** @param {number} index - Logical oldest-first index.
 * @returns {*|undefined} Stored experience, or undefined outside the buffer.
 */
  at(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.#size) {
      return undefined;
    }

    return this.#items[(this.#start + index) % this.capacity];
  }

  // Legacy browser training samples with replacement to preserve behavior.
  /** Sample with replacement to preserve legacy replay semantics.
 * @param {number} count - Non-negative requested sample size.
 * @param {() => number} random - Random value in [0, 1).
 * @returns {Array<*>} Experiences; throws on invalid counts or empty source.
 */
  sampleWithReplacement(count, random = Math.random) {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError("Sample count must be a non-negative integer.");
    }
    if (count > 0 && this.#size === 0) {
      throw new RangeError("Cannot sample from an empty replay buffer.");
    }

    if (typeof random !== "function") {
      throw new TypeError("Random source must be a function.");
    }

    return Array.from(
      { length: count },
      () => this.at(randomIndex(random, this.#size)),
    );
  }

  /** Sample unique experiences for the opt-in full-backprop training mode.
 * @param {number} count - Must not exceed the stored experience count.
 * @param {() => number} random - Random value in [0, 1).
 * @returns {Array<*>} Experiences; throws RangeError for invalid counts.
 */
  sampleWithoutReplacement(count, random = Math.random) {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError("Sample count must be a non-negative integer.");
    }
    if (count > this.#size) {
      throw new RangeError("Cannot sample more unique items than the buffer contains.");
    }

    if (typeof random !== "function") {
      throw new TypeError("Random source must be a function.");
    }

    // A sparse partial Fisher-Yates shuffle keeps the same uniform
    // sampling semantics without allocating an index for every stored item.
    // This matters when replay memory approaches its million-entry capacity.
    const swappedIndices = new Map();
    const samples = [];

    for (let i = 0; i < count; i += 1) {
      const swapIndex = i + randomIndex(random, this.#size - i);
      const selectedIndex = swappedIndices.get(swapIndex) ?? swapIndex;
      const currentIndex = swappedIndices.get(i) ?? i;

      swappedIndices.set(swapIndex, currentIndex);
      samples.push(this.at(selectedIndex));
    }

    return samples;
  }
}

exports.ReplayBuffer = ReplayBuffer;
};
factories['canvas-renderer.js'] = function (load, exports) {
/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /canvas-renderer.js                                                   *
 * Purpose: Owns canvas drawing for the simulation and score chart.            *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

const {STATE_INDEX} = load('config.js');
const DRAWING = Object.freeze({
  trackStartX: 70,
  trackEndX: 850,
  trackY: 420,
  trackTickCount: 20,
  trackTickSpacing: 39,
  positionScale: 125,
  cartY: 370,
  cartHalfWidth: 78,
  cartHalfHeight: 37,
  cartWidth: 156,
  cartHeight: 74,
  cartRadius: 20,
  wheelOffsetX: 55,
  wheelOffsetY: 45,
  wheelRadius: 21,
  wheelHubRadius: 9,
  poleLength: 180,
  poleBaseOffsetY: 45,
  poleWidth: 18,
  pivotRadius: 21,
  pivotHubRadius: 9,
});

const COLORS = Object.freeze({
  paper: "#FFFDF6",
  ink: "#11172B",
  line: "#D7DCE8",
  coral: "#FF5F57",
  yellow: "#FFD65A",
  blue: "#4E78FF",
});

const CHART = Object.freeze({
  gridStartY: 30,
  gridSpacingY: 45,
  plotStartX: 48,
  plotEndPaddingX: 20,
  plotBottomPadding: 24,
  plotHorizontalPadding: 70,
  plotVerticalPadding: 48,
  // Keep the chart scale stable until scores exceed the CartPole-v1 step cap.
  minimumScoreScale: 500,
});

function createCanvasRenderer(canvas, chart) {
  const context = canvas.getContext("2d");
  const chartContext = chart.getContext("2d");

  if (!context || !chartContext) {
    throw new Error("Canvas rendering is not supported by this browser.");
  }

  function drawCartPole(state) {
    context.clearRect(
      0,
      0,
      canvas.width,
      canvas.height,
    );
    context.fillStyle = COLORS.paper;
    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height,
    );

    drawTrack();
    drawCart(state);
  }

  function drawTrack() {
    context.strokeStyle = COLORS.line;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(DRAWING.trackStartX, DRAWING.trackY);
    context.lineTo(DRAWING.trackEndX, DRAWING.trackY);
    context.stroke();

    for (let i = 0; i <= DRAWING.trackTickCount; i += 1) {
      const tickX =
        DRAWING.trackStartX + i * DRAWING.trackTickSpacing;

      context.beginPath();
      context.moveTo(tickX, DRAWING.trackY - 10);
      context.lineTo(tickX, DRAWING.trackY + 10);
      context.stroke();
    }
  }

  function drawCart(state) {
    const cartX =
      canvas.width / 2 +
      state[STATE_INDEX.cartPosition] * DRAWING.positionScale;
    const cartY = DRAWING.cartY;

    context.fillStyle = COLORS.coral;
    drawRoundedRectangle(
      context,
      cartX - DRAWING.cartHalfWidth,
      cartY - DRAWING.cartHalfHeight,
      DRAWING.cartWidth,
      DRAWING.cartHeight,
      DRAWING.cartRadius,
    );
    context.fill();

    drawWheels(cartX, cartY);
    drawPole(cartX, cartY, state);
  }

  function drawWheels(cartX, cartY) {
    context.fillStyle = COLORS.ink;

    for (const wheelX of [
      cartX - DRAWING.wheelOffsetX,
      cartX + DRAWING.wheelOffsetX,
    ]) {
      context.beginPath();
      context.arc(
        wheelX,
        cartY + DRAWING.wheelOffsetY,
        DRAWING.wheelRadius,
        0,
        Math.PI * 2,
      );
      context.fill();

      context.fillStyle = COLORS.paper;
      context.beginPath();
      context.arc(
        wheelX,
        cartY + DRAWING.wheelOffsetY,
        DRAWING.wheelHubRadius,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.fillStyle = COLORS.ink;
    }
  }

  function drawPole(cartX, cartY, state) {
    const baseY = cartY - DRAWING.poleBaseOffsetY;
    const angle = state[STATE_INDEX.poleAngle];
    const tipX = cartX + Math.sin(angle) * DRAWING.poleLength;
    const tipY = baseY - Math.cos(angle) * DRAWING.poleLength;

    context.strokeStyle = COLORS.yellow;
    context.lineWidth = DRAWING.poleWidth;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(cartX, baseY);
    context.lineTo(tipX, tipY);
    context.stroke();

    context.fillStyle = COLORS.ink;
    context.beginPath();
    context.arc(
      cartX,
      baseY,
      DRAWING.pivotRadius,
      0,
      Math.PI * 2,
    );
    context.fill();

    context.fillStyle = COLORS.paper;
    context.beginPath();
    context.arc(
      cartX,
      baseY,
      DRAWING.pivotHubRadius,
      0,
      Math.PI * 2,
    );
    context.fill();
  }

  function drawRoundedRectangle(
    drawingContext,
    x,
    y,
    width,
    height,
    radius,
  ) {
    drawingContext.beginPath();
    drawingContext.roundRect(x, y, width, height, radius);
  }

  function drawChart(scores) {
    chartContext.clearRect(
      0,
      0,
      chart.width,
      chart.height,
    );
    chartContext.fillStyle = COLORS.paper;
    chartContext.fillRect(
      0,
      0,
      chart.width,
      chart.height,
    );

    chartContext.strokeStyle = COLORS.line;
    chartContext.lineWidth = 1;

    for (
      let y = CHART.gridStartY;
      y < chart.height;
      y += CHART.gridSpacingY
    ) {
      chartContext.beginPath();
      chartContext.moveTo(CHART.plotStartX, y);
      chartContext.lineTo(chart.width - CHART.plotEndPaddingX, y);
      chartContext.stroke();
    }

    if (!scores.length) {
      return;
    }

    const maximumScore = Math.max(CHART.minimumScoreScale, ...scores);

    chartContext.strokeStyle = COLORS.blue;
    chartContext.lineWidth = 3;
    chartContext.beginPath();

    scores.forEach((score, index) => {
      const x =
        CHART.plotStartX +
        (
          index / Math.max(1, scores.length - 1)
        ) * (chart.width - CHART.plotHorizontalPadding);
      const y =
        chart.height -
        CHART.plotBottomPadding -
        (score / maximumScore) *
        (chart.height - CHART.plotVerticalPadding);

      if (index === 0) {
        chartContext.moveTo(x, y);
      } else {
        chartContext.lineTo(x, y);
      }
    });

    chartContext.stroke();
  }

  return { drawCartPole, drawChart };
}

exports.createCanvasRenderer = createCanvasRenderer;
};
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
load('app.js');
load('components/site-shell.js');
})();
