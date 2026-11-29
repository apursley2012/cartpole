<!--                                                                            
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /README.md                                                            *
 * Purpose: Explains the original Python training exercise and setup.          *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
-->                                                                             

# Original CartPole Python Project

I maintain my original Python/Jupyter CartPole Deep Q-Learning exercise here. It predates my browser-based presentation in `../`, which is a separate HTML/CSS/JavaScript implementation of the same control problem.

## What is here

- `cartpole.py` — runnable Python training entry point.
- `cartpole.ipynb` — notebook form of the maintained training workflow.
- `scores/score_logger.py` — score persistence, chart generation, and solve-condition reporting.
- `requirements.txt` — Python runtime dependencies.

My original notebook used `scores.score_logger.ScoreLogger`. I include that required module here so the training source has its expected logger dependency. The logger follows the MIT-licensed upstream implementation described in `../THIRD_PARTY_NOTICES.md`.

## Running the source project

Python 3.10+ is recommended.

```bash
cd Original  # from the CartPole folder
python -m venv .venv
```

Activate the virtual environment using the command for the local operating system, then install dependencies and run:

```bash
python -m pip install -r requirements.txt
python cartpole.py
```

The training loop is stochastic and can run for a substantial amount of time. Generated `scores.csv`, `scores.png`, `solved.csv`, and `solved.png` files are runtime output and are not part of the packaged source.

## Preserved behavior

The maintained source keeps the established project behavior that matters to the learning exercise:

- CartPole-v1 environment
- four observations and two actions
- 24-unit ReLU hidden layer
- second 24-unit ReLU hidden layer
- linear two-action output
- gamma `0.95`
- learning rate `0.001`
- replay capacity `1,000,000`
- replay batch size `20`
- epsilon-greedy exploration from `1.0` to `0.01`
- exploration decay `0.995`
- terminal reward inversion
- score goal of `195` averaged across `100` consecutive runs

Compatibility updates use Gymnasium's current reset/step API, current Keras optimizer arguments, explicit environment cleanup, and Python 3 syntax.

## Source attribution

The DQN starter structure and score-logging behavior closely follow Grzegorz Surma's MIT-licensed CartPole implementation. The complete citation and license notice are in `../THIRD_PARTY_NOTICES.md`.

Gymnasium provides the CartPole environment itself and is separately attributed there.
