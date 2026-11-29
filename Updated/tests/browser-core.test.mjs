/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /browser-core.test.mjs                                                *
 * Purpose: Tests the CartPole environment, replay sampling, and DQN behavior. *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

import test from "node:test";
import assert from "node:assert/strict";
import { CartPoleEnvironment } from "../../assets/js/cartpole-env.js";
import { ReplayBuffer } from "../../assets/js/replay-buffer.js";
import { DQNAgent } from "../../assets/js/dqn-agent.js";
import { CARTPOLE_DEFAULTS } from "../../assets/js/config.js";
import { pageHref, notebookHref, currentPage } from "../../assets/js/components/paths.js";

test("environment reset, step, and action validation", () => {
  const env = new CartPoleEnvironment();
  const initial = env.reset();
  assert.equal(initial.length, 4);
  assert.ok(initial.every(Number.isFinite));
  const outcome = env.step(1);
  assert.equal(outcome.state.length, 4);
  assert.ok(outcome.state.every(Number.isFinite));
  assert.equal(outcome.reward, 1);
  assert.equal(env.steps, 1);
  assert.throws(() => env.step(2), RangeError);
  assert.throws(() => new CartPoleEnvironment({ ...CARTPOLE_DEFAULTS, gravity: 0 }), RangeError);
  assert.throws(() => new CartPoleEnvironment({ ...CARTPOLE_DEFAULTS, maxSteps: 0 }), RangeError);
});

test("step-limit termination is reported consistently", () => {
  const env = new CartPoleEnvironment({ ...CARTPOLE_DEFAULTS, maxSteps: 1 });
  env.reset();
  env.state = [0, 0, 0, 0];
  const result = env.step(1);
  assert.equal(result.terminal, true);
  assert.equal(result.truncated, true);
  assert.equal(result.terminated, false);
});

test("replay capacity, ordering, sampling, and invalid inputs", () => {
  assert.throws(() => new ReplayBuffer(0), RangeError);
  assert.throws(() => new ReplayBuffer(2 ** 32), RangeError);
  const buffer = new ReplayBuffer(3);
  for (const n of [1, 2, 3, 4]) buffer.push(n);
  assert.equal(buffer.length, 3);
  assert.deepEqual([buffer.at(0), buffer.at(1), buffer.at(2)], [2, 3, 4]);
  assert.deepEqual(buffer.sampleWithReplacement(2, () => 0), [2, 2]);
  const unique = buffer.sampleWithoutReplacement(3, () => 0);
  assert.deepEqual(unique, [2, 3, 4]);
  assert.throws(() => buffer.sampleWithoutReplacement(4), RangeError);
  assert.throws(() => buffer.sampleWithReplacement(1, () => 1), RangeError);
  assert.throws(() => buffer.sampleWithoutReplacement(-1), RangeError);
  assert.throws(() => buffer.sampleWithReplacement(1, null), TypeError);
  assert.throws(() => buffer.sampleWithoutReplacement(1, null), TypeError);
});

test("large replay buffer supports sparse unique sampling", () => {
  const buffer = new ReplayBuffer(100_000);
  for (let i = 0; i < 100_000; i++) buffer.push(i);
  const sample = buffer.sampleWithoutReplacement(40, () => 0.25);
  assert.equal(sample.length, 40);
  assert.equal(new Set(sample).size, 40);
});

for (const trainingMode of ["legacy", "full-backprop"]) {
  test(`agent can predict, act, remember and replay (${trainingMode})`, () => {
    const agent = new DQNAgent({
      trainingMode, memorySize: 10, batchSize: 2,
      explorationRate: 0, explorationMin: 0, explorationDecay: 0.9,
    });
    const state = [0, 0, 0, 0];
    assert.equal(agent.predict(state).length, 2);
    assert.ok([0, 1].includes(agent.act(state)));
    agent.remember(state, 1, 1, state, false);
    agent.remember(state, 0, 1, state, true);
    assert.equal(agent.memory.length, 2);
    agent.experienceReplay();
    assert.ok(agent.predict(state).every(Number.isFinite));
  });
}
test("agent rejects malformed configurations", () => {
  assert.throws(() => new DQNAgent({ gamma: 2 }), RangeError);
  assert.throws(() => new DQNAgent({ batchSize: 0 }), RangeError);
  assert.throws(() => new DQNAgent({ trainingMode: "invalid" }), RangeError);
});

test("agent rejects malformed replay transitions before storing them", () => {
  const agent = new DQNAgent({ memorySize: 10, batchSize: 2 });
  const state = [0, 0, 0, 0];
  const remember = (from, action, reward, to, terminal) =>
    agent.remember(from, action, reward, to, terminal);

  assert.throws(() => remember([0, 0], 0, 1, state, false), TypeError);
  assert.throws(() => remember(state, 0, 1, [0, NaN, 0, 0], false), TypeError);
  assert.throws(() => remember(state, 2, 1, state, false), RangeError);
  assert.throws(() => remember(state, 0, Infinity, state, false), TypeError);
  assert.throws(() => remember(state, 0, 1, state, 0), TypeError);
  assert.equal(agent.memory.length, 0);
  remember(state, 0, 1, state, false);
  assert.equal(agent.memory.length, 1);
});


test("agent validates observations before predicting or choosing actions", () => {
  const exploring = new DQNAgent({ explorationRate: 1 });
  const exploiting = new DQNAgent({ explorationRate: 0, explorationMin: 0 });
  for (const malformed of [null, [], [0, 0, 0], [0, NaN, 0, 0], [0, Infinity, 0, 0]]) {
    assert.throws(() => exploring.act(malformed), TypeError);
    assert.throws(() => exploiting.predict(malformed), TypeError);
    assert.throws(() => exploiting.predictTarget(malformed), TypeError);
  }
});

test("shared navigation paths remain relative under a GitHub Pages project URL", () => {
  const previousWindow = globalThis.window;
  try {
    for (const route of [
      "/cartpole-project/index.html",
      "/cartpole-project/demo.html",
      "/cartpole-project/articles.html",
      "/cartpole-project/policy-gradient-pseudocode.html",
    ]) {
      globalThis.window = { location: { pathname: route } };
      const pageBase = `https://example.github.io${route}`;
      for (const file of ["index.html", "demo.html", "case-study.html", "articles.html"]) {
        const href = pageHref(file);
        assert.equal(href, `./${file}`);
        assert.ok(new URL(href, pageBase).pathname.startsWith("/cartpole-project/"));
      }
      assert.equal(
        new URL(notebookHref(), pageBase).pathname,
        "/cartpole-project/Original/cartpole.ipynb",
      );
      assert.equal(currentPage(), route.split("/").pop());
    }
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
