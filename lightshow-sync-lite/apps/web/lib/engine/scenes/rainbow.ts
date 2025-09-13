import type { Rainbow, RainbowCycle } from '../../../../packages/shared/src/types';

export function renderRainbow(ctx: CanvasRenderingContext2D, scene: Rainbow, now: number) {
  // RAINBOW: fondo arcoíris animado (banda vertical/horizontal)
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const speed = scene.speed || 1;
  const t = (now / 1000) * speed;
  for (let x = 0; x < w; x++) {
    const hue = ((x / w) * 360 + t * 60) % 360;
    ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
    ctx.fillRect(x, 0, 1, h);
  }
}

export function renderRainbowCycle(ctx: CanvasRenderingContext2D, scene: RainbowCycle, now: number) {
  // RAINBOW_CYCLE: toda la pantalla cambia de color en loop
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const speed = scene.speed || 1;
  const t = (now / 1000) * speed;
  const hue = (t * 60) % 360;
  ctx.fillStyle = `hsl(${hue}, 100%, 50%)`;
  ctx.fillRect(0, 0, w, h);
}
