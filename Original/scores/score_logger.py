#*******************************************************************************
# * CartPole Balance Lab                                                       *
# * File: /score_logger.py                                                     *
# * Purpose: Persists training scores and generates performance plots.         *
# * Author: Alysha Pursley                                                     *
# * Copyright: (c) 2026 Alysha Pursley.                                        *
# * License: Proprietary; see LICENSE                                          *
# * Third-party: See THIRD_PARTY_NOTICES.md                                    *
#*******************************************************************************

"""Persist CartPole training scores and generate plots for the Python DQN.

Keeps CSV output, solve criteria, and Matplotlib resource management separate
from agent training. Maintained by Alysha Pursley.

Based on Grzegorz Surma's MIT-licensed score logger; see
../../THIRD_PARTY_NOTICES.md for original authorship and license text.
"""

import csv
from collections import deque
from pathlib import Path
from statistics import mean

import matplotlib

# Render charts directly to files so training does not depend on a GUI backend.
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np


# Output Paths

SCORES_DIR = Path(__file__).resolve().parent
SCORES_CSV_PATH = SCORES_DIR / "scores.csv"
SCORES_PNG_PATH = SCORES_DIR / "scores.png"
SOLVED_CSV_PATH = SCORES_DIR / "solved.csv"
SOLVED_PNG_PATH = SCORES_DIR / "solved.png"

# Solve Criteria

AVERAGE_SCORE_TO_SOLVE = 195
CONSECUTIVE_RUNS_TO_SOLVE = 100


# Score Persistence and Chart Generation

class ScoreLogger:
    """Persist run scores and generate the original project charts."""

    def __init__(self, env_name):
        self.scores = deque(maxlen=CONSECUTIVE_RUNS_TO_SOLVE)
        self.env_name = env_name

        for path in (SCORES_PNG_PATH, SCORES_CSV_PATH):
            path.unlink(missing_ok=True)

    def add_score(self, score, run):
        """Record one run and return True when the solve condition is met."""
        if isinstance(score, bool) or not isinstance(score, int) or score <= 0:
            raise ValueError("Score must be a positive integer.")
        if isinstance(run, bool) or not isinstance(run, int) or run <= 0:
            raise ValueError("Run number must be a positive integer.")

        self._save_csv(SCORES_CSV_PATH, score)
        self._save_png(
            input_path=SCORES_CSV_PATH,
            output_path=SCORES_PNG_PATH,
            x_label="runs",
            y_label="scores",
            average_of_n_last=CONSECUTIVE_RUNS_TO_SOLVE,
            show_goal=True,
            show_trend=True,
            show_legend=True,
        )

        self.scores.append(score)
        mean_score = mean(self.scores)
        print(
            "Scores: "
            f"(min: {min(self.scores)}, "
            f"avg: {mean_score}, "
            f"max: {max(self.scores)})\n"
        )

        solved = (
            mean_score >= AVERAGE_SCORE_TO_SOLVE
            and len(self.scores) >= CONSECUTIVE_RUNS_TO_SOLVE
        )
        if not solved:
            return False

        # ============================================================================
        # Match the established logger definition: the solve point is the run
        # preceding the 100-run window whose average first reaches the goal.
        # ============================================================================
        solve_score = run - CONSECUTIVE_RUNS_TO_SOLVE
        print(f"Solved in {solve_score} runs, {run} total runs.")

        self._save_csv(SOLVED_CSV_PATH, solve_score)
        self._save_png(
            input_path=SOLVED_CSV_PATH,
            output_path=SOLVED_PNG_PATH,
            x_label="trials",
            y_label="steps before solve",
            average_of_n_last=None,
            show_goal=False,
            show_trend=False,
            show_legend=False,
        )
        return True

    def _save_png(
        self,
        input_path,
        output_path,
        x_label,
        y_label,
        average_of_n_last,
        show_goal,
        show_trend,
        show_legend,
    ):
        x_values, y_values = self._read_scores(input_path)

        figure, axis = plt.subplots()
        try:
            axis.plot(x_values, y_values, label="score per run")

            average_range = (
                average_of_n_last
                if average_of_n_last is not None
                else len(x_values)
            )
            average_values = y_values[-average_range:]
            axis.plot(
                x_values[-average_range:],
                [np.mean(average_values)] * len(average_values),
                linestyle="--",
                label=f"last {average_range} runs average",
            )

            if show_goal:
                axis.plot(
                    x_values,
                    [AVERAGE_SCORE_TO_SOLVE] * len(x_values),
                    linestyle=":",
                    label=f"{AVERAGE_SCORE_TO_SOLVE} score average goal",
                )

            # A linear trend needs at least two post-initial data points.
            if show_trend and len(x_values) > 2:
                trend_x = x_values[1:]
                coefficients = np.polyfit(
                    np.array(trend_x),
                    np.array(y_values[1:]),
                    1,
                )
                trend = np.poly1d(coefficients)
                axis.plot(
                    trend_x,
                    trend(trend_x),
                    linestyle="-.",
                    label="trend",
                )

            axis.set_title(self.env_name)
            axis.set_xlabel(x_label)
            axis.set_ylabel(y_label)

            if show_legend:
                axis.legend(loc="upper left")

            figure.savefig(output_path, bbox_inches="tight")
        finally:
            plt.close(figure)

    @staticmethod
    def _read_scores(path):
        with path.open("r", newline="", encoding="utf-8") as scores_file:
            rows = csv.reader(scores_file)
            y_values = []
            for line_number, row in enumerate(rows, start=1):
                if len(row) != 1:
                    raise ValueError(
                        f"Invalid score CSV {path} at row {line_number}: "
                        "expected exactly one integer score."
                    )
                try:
                    y_values.append(int(row[0]))
                except ValueError as error:
                    raise ValueError(
                        f"Invalid score CSV {path} at row {line_number}: "
                        "score must be an integer."
                    ) from error

        if not y_values:
            raise ValueError(f"Score CSV is empty: {path}")

        return list(range(len(y_values))), y_values

    @staticmethod
    def _save_csv(path, score):
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", newline="", encoding="utf-8") as scores_file:
            csv.writer(scores_file).writerow([score])
