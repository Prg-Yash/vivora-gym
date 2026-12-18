export const clamp = (x) => Math.max(0, Math.min(1, x));
export function ramp(x, a, b) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

const grid = document.querySelector('#grid');
const wire = document.querySelector('#wire');
const heat = document.querySelector('#heat');
const surface = grid.getContext('2d');
const line = wire.getContext('2d');
const fire = heat.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let width, height, field;
let lastTime = -100,
  lastPosition = -1;

function size() {
  width = innerWidth;
  height = innerHeight;
  for (const canvas of [grid, wire]) {
    const density = Math.min(devicePixelRatio, 1.6);
    canvas.width = width * density;
    canvas.height = height * density;
    canvas.getContext('2d').scale(density, density);
  }
  field = surface.createRadialGradient(
    width * 0.88,
    height * 0.4,
    0,
    width * 0.85,
    height * 0.46,
    width * 0.96,
  );
  field.addColorStop(0, '#1b200e');
  field.addColorStop(0.67, '#0c0e09');
  field.addColorStop(1, '#080a0b');
  lastPosition = -1;
}
size();
addEventListener('resize', size);

function wall(p, time) {
  const ctx = surface;
  const intensity = 1 - ramp(p, 1.14, 1.79);
  ctx.fillStyle = '#080a0d';
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = intensity;
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(207,216,169,.04)';
  ctx.lineWidth = 0.85;
  for (let i = 0; i < 37; i++) {
    ctx.beginPath();
    for (let j = 0; j <= 70; j++) {
      const t = j * 0.09,
        r = width * (0.33 + 0.11 * Math.cos(i * 1.26 + t * 3) + 0.09 * Math.sin(t * 4 + time * 0.05));
      ctx.lineTo(width * 0.37 + Math.cos(t + i * 0.41) * r, height * 0.49 + Math.sin(t + i * 0.41) * r);
    }
    ctx.stroke();
  }
  const columns = width > 760 ? 16 : 9;
  const rows = width > 760 ? 9 : 14;
  const flash = ramp(p, 0.42, 0.84) * (1 - ramp(p, 1.28, 1.64));
  const point = (i, j) => {
    const x = i / columns;
    const y = (j - 0.5) / rows;
    return [
      width * (x + 0.011 * Math.sin(x * Math.PI * 2)),
      height * (0.5 + (y - 0.5) * (0.93 + 0.54 * (x - 0.5) ** 2)),
    ];
  };
  ctx.lineWidth = Math.max(2, width * 0.0052);
  ctx.lineJoin = 'round';
  for (let i = 0; i < columns; i++) {
    for (let j = -1; j < rows + 1; j++) {
      const shade = 0.5 + 0.5 * Math.cos(i * 3.567 + j * 9.238 + Math.floor(time * 0.55) * 0.86);
      const stripe = Math.abs(((i + j + 20) % 10) - 5);
      const pulse = shade > 0.994 && i % 3 === 0 && intensity > 0.75;
      const lit = flash * clamp(3.6 - stripe + 0.75 * Math.sin(j + i + p * 9));
      if (!pulse && !lit) continue;
      ctx.beginPath();
      ctx.moveTo(...point(i, j));
      ctx.lineTo(...point(i + 1, j));
      ctx.lineTo(...point(i + 1, j + 1));
      ctx.lineTo(...point(i, j + 1));
      ctx.closePath();
      ctx.globalAlpha = lit ? lit * (0.33 + 0.42 * shade) : 0.35 * intensity;
      ctx.fillStyle = lit ? 'white' : '#bcd83b';
      ctx.fill();
    }
  }
  ctx.globalAlpha = 0.032 + 0.094 * intensity + flash * 0.22;
  ctx.strokeStyle = '#e3e5d5';
  ctx.beginPath();
  for (let i = 0; i <= columns; i++) {
    ctx.moveTo(...point(i, -1));
    ctx.lineTo(...point(i, rows + 2));
  }
  for (let j = -1; j < rows + 2; j++) {
    ctx.moveTo(...point(0, j));
    for (let i = 1; i <= columns; i++) ctx.lineTo(...point(i, j));
  }
  ctx.stroke();
  ctx.globalAlpha = 0.42 * intensity;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const x = width * (0.043 + i * 0.168),
        y = height * (0.12 + 0.252 * j);
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.moveTo(x, y - 6);
      ctx.lineTo(x, y + 6);
    }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// Low-resolution flowing heat field, enlarged smoothly as the handle crosses the viewport.
const palette = [
  [79, 83, 33],
  [172, 193, 57],
  [223, 255, 38],
  [255, 255, 211],
  [255, 236, 203],
  [255, 170, 59],
  [255, 105, 26],
  [235, 73, 24],
  [255, 157, 36],
  [255, 206, 143],
  [255, 254, 240],
];
function thermal(time) {
  const w = heat.width,
    h = heat.height;
  const img = fire.createImageData(w, h);
  const { sin, cos } = Math;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let u = (x / w) * 5 + time * 0.36,
        v = (y / h) * 5;
      for (let k = 1; k < 6; k++) {
        u += (0.54 / k) * sin(k * v + time * 0.3 + k);
        v += (0.62 / k) * cos(k * u - time * 0.21);
      }
      const n = clamp(
        0.56 +
          0.27 * sin(1.65 * u + v) +
          0.12 * cos(v * 2.4 - u) +
          0.09 * sin(3 * u + v) +
          0.04 * cos(u * 11 - v * 3),
      );
      const a = Math.min(9, Math.floor(n * 10)),
        f = n * 10 - a;
      const offset = (y * w + x) * 4;
      for (let i = 0; i < 3; i++) img.data[offset + i] = palette[a][i] * (1 - f) + palette[a + 1][i] * f;
      img.data[offset + 3] = 255;
    }
  }
  fire.putImageData(img, 0, 0);
}

function plates(p, time) {
  line.clearRect(0, 0, width, height);
  const rotate = ramp(p, 6.85, 7.8);
  const zoom = ramp(p, 7.62, 8.21);
  line.lineWidth = 0.85;
  line.strokeStyle = zoom > 0.6 ? 'rgba(255,255,255,.63)' : 'rgba(0,0,0,.18)';
  const scale = Math.min(width, height * 1.85);
  for (const side of [-1, 1]) {
    line.save();
    line.translate(
      width * (0.5 + side * (0.23 - 0.073 * rotate) - zoom * 0.33),
      height * (0.51 - side * 0.082 * rotate),
    );
    line.rotate(-0.3 * rotate + time * 0.025);
    line.scale(1 + zoom * 0.74, 1 + zoom * 0.74);
    for (let i = 0; i < 12; i++) {
      const x = (i - 5.5) * scale * 0.0105;
      const r = scale * (i < 8 ? 0.123 - 0.015 * Math.floor(i / 3) : 0.039);
      const tilt = 0.25 + 0.44 * rotate + 0.11 * Math.sin(time * 0.6 + i * 0.25);
      line.beginPath();
      for (let j = 0; j <= 19; j++) {
        const a = (j * 2 * Math.PI) / 19 + i * 0.2;
        line.lineTo(x + Math.cos(a) * r * tilt, Math.sin(a) * r);
      }
      line.closePath();
      line.stroke();
    }
    line.restore();
  }
}

export function effects(p, now) {
  const time = reduced.matches ? 0 : now * 0.001;
  if (p === lastPosition && (reduced.matches || now - lastTime < 65 || (p > 1.8 && p < 5.8) || p > 8.8))
    return;
  if (p < 6.51) wall(p, time);
  if (p > 5.88 && p < 8.92) plates(p, time);
  if (p > 7.05 && p < 8.93 && now - lastTime > 62) thermal(time);
  if (now - lastTime > 62) lastTime = now;
  lastPosition = p;
}
