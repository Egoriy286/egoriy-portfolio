"use strict";

const waveCanvas = document.querySelector("#wave-field");
const meshCanvas = document.querySelector("#mesh-field");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

function prepare(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * density);
  const pixelHeight = Math.round(height * density);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  const context = canvas.getContext("2d");
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
  return { context, width, height };
}

function stroke(context, points) {
  context.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();
}

let phase = 0;
let waveFrame = 0;

function drawWave() {
  waveFrame = 0;
  const { context, width, height } = prepare(waveCanvas);
  const size = Math.min(width * .36, height * .48);
  const gridLines = 34;
  const samples = 92;

  context.fillStyle = "rgba(151, 185, 140, .22)";
  for (let x = 25; x < width - 18; x += 15) {
    for (let y = 22; y < height - 14; y += 15) {
      context.fillRect(x, y, 1, 1);
    }
  }

  const scale = 1.21;
  const domain = Array.from({ length: samples + 1 }, (_, index) => -scale + 2 * scale * index / samples);
  const project = (x, y) => {
    const radiusA = Math.hypot(x + .37, y + .14);
    const radiusB = Math.hypot(x - .53, y - .27);
    const interference = .31 * Math.cos(15 * radiusA + phase) / (1 + 1.8 * radiusA)
      + .26 * Math.cos(17 * radiusB - phase) / (1 + 2 * radiusB);

    return [
      width * .503 + size * (x * 1.05 - y * .75),
      height * .52 + size * (x * .44 + y * .53 - interference * 1.24),
    ];
  };

  context.lineWidth = Math.max(.54, width / 920);
  const diffusion = context.createLinearGradient(0, height, width, 0);
  diffusion.addColorStop(0, "rgba(84, 131, 98, .13)");
  diffusion.addColorStop(.33, "rgba(138, 197, 149, .63)");
  diffusion.addColorStop(.61, "rgba(222, 251, 148, .9)");
  diffusion.addColorStop(1, "rgba(124, 191, 157, .28)");
  context.strokeStyle = diffusion;

  for (let line = 0; line <= gridLines; line += 1) {
    const parameter = -scale + 2 * scale * line / gridLines;
    stroke(context, domain.map(value => project(parameter, value)));
    stroke(context, domain.map(value => project(value, parameter)));
  }

  const fade = context.createLinearGradient(0, 0, 0, height);
  fade.addColorStop(0, "rgba(21, 28, 24, .3)");
  fade.addColorStop(.44, "rgba(21, 28, 24, 0)");
  fade.addColorStop(.71, "rgba(21, 28, 24, 0)");
  fade.addColorStop(1, "rgba(21, 28, 24, .56)");
  context.fillStyle = fade;
  context.fillRect(0, 0, width, height);
}

function drawMesh() {
  const { context, width, height } = prepare(meshCanvas);
  const scale = Math.min(width * .27, height * .46);
  const holedPart = Array.from({ length: 60 }, (_, index) => {
    const angle = Math.PI * 2 * index / 60;
    const radius = [1, 1.11, 1.11, 1, 1, 1][index % 6];
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const circle = (radius, offsetX = 0, offsetY = 0) => Array.from({ length: 60 }, (_, index) => {
    const angle = Math.PI * 2 * index / 60;
    return [offsetX + Math.cos(angle) * radius, offsetY + Math.sin(angle) * radius];
  });
  const projection = ([x, y], layer) => [
    width * .5 + scale * (.92 * x - .52 * y),
    height * .51 + scale * (.30 * x + .54 * y - layer),
  ];

  context.fillStyle = "rgba(154, 193, 149, .24)";
  for (let x = 13; x < width - 8; x += 13) {
    for (let y = 13; y < height - 7; y += 13) {
      context.fillRect(x, y, 1, 1);
    }
  }

  const outlines = [holedPart, circle(.36), circle(.77)];
  for (let hole = 0; hole < 5; hole += 1) {
    const angle = 2 * Math.PI * hole / 5;
    outlines.push(circle(.10, .57 * Math.cos(angle), .57 * Math.sin(angle)));
  }

  context.lineWidth = .7;
  outlines.forEach(points => {
    context.strokeStyle = "rgba(143, 191, 136, .4)";
    const bottom = points.map(point => projection(point, -.11));
    const top = points.map(point => projection(point, .11));
    stroke(context, [...bottom, bottom[0]]);
    context.strokeStyle = "rgba(191, 232, 161, .46)";
    top.forEach((point, index) => {
      if (index % 3 === 0) stroke(context, [point, bottom[index]]);
    });
    context.strokeStyle = "rgba(215, 251, 169, .85)";
    stroke(context, [...top, top[0]]);
  });
}

function updatePhase(event) {
  if (reduceMotion.matches || event.pointerType !== "mouse") return;
  const bounds = waveCanvas.getBoundingClientRect();
  phase = ((event.clientX - bounds.left) / bounds.width - .5) * 2.4;
  if (!waveFrame) waveFrame = requestAnimationFrame(drawWave);
}

new ResizeObserver(drawWave).observe(waveCanvas);
new ResizeObserver(drawMesh).observe(meshCanvas);
waveCanvas.addEventListener("pointermove", updatePhase);
