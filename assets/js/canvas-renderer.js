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

import { STATE_INDEX } from "./config.js";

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

export function createCanvasRenderer(canvas, chart) {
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
