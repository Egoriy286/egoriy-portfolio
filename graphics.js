"use strict";

const meshCanvas = document.querySelector("#mesh-field");
const attentionCanvas = document.querySelector("#attention-field");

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

function drawAttention() {
  const { context, width, height } = prepare(attentionCanvas);
  const count = 15;
  const cell = Math.min(width, height) * .049;
  const gap = cell * .17;
  const edge = (cell + gap) * count - gap;
  const left = (width - edge) / 2;
  const top = (height - edge) / 2;

  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      const distance = row - column;
      const weight = distance >= 0 ? Math.exp(-distance / 4) * .77 + .12 : .055;
      context.fillStyle = 'rgba(190, 245, 158, ' + weight + ')';
      context.fillRect(left + column * (cell + gap), top + row * (cell + gap), cell, cell);
    }
  }
}

new ResizeObserver(drawMesh).observe(meshCanvas);
new ResizeObserver(drawAttention).observe(attentionCanvas);
