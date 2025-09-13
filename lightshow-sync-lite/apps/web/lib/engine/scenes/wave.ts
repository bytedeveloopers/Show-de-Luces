import type { Wave } from '../../../../packages/shared/src/types';

export function renderWave(ctx: CanvasRenderingContext2D, scene: Wave, now: number) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = scene.color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  const amp = scene.amplitude || 40;
  const freq = scene.frequency || 1;
  const t = (now / 1000) * freq * 2 * Math.PI;
  if (scene.direction === 'lr' || scene.direction === 'rl') {
    for (let x = 0; x <= w; x += 4) {
      const phase = scene.direction === 'lr' ? t : -t;
      const y = h / 2 + amp * Math.sin((x / w) * 2 * Math.PI + phase);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  } else {
    for (let y = 0; y <= h; y += 4) {
      const phase = scene.direction === 'tb' ? t : -t;
      const x = w / 2 + amp * Math.sin((y / h) * 2 * Math.PI + phase);
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
}
