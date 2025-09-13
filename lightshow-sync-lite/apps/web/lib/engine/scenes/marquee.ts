import type { Marquee } from '../../../../packages/shared/src/types';

export function renderMarquee(ctx: CanvasRenderingContext2D, scene: Marquee, now: number) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.font = `${scene.fontSize || 48}px sans-serif`;
  ctx.textAlign = scene.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = scene.color || '#FFF';
  const text = scene.text || '';
  // Validación de longitud
  const safeText = text.slice(0, 50);
  // Medir ancho
  const metrics = ctx.measureText(safeText);
  const textWidth = metrics.width;
  // Animación horizontal
  const speed = scene.speed || 50;
  const t = (now / 1000) * speed;
  let x = 0;
  if (scene.align === 'left') x = w - ((t * 2) % (textWidth + w));
  else if (scene.align === 'center') x = w / 2 - ((t * 2) % (textWidth + w)) / 2;
  else x = ((t * 2) % (textWidth + w));
  ctx.fillText(safeText, x, h / 2);
  // Wrap automático si texto es largo
  if (textWidth > w) {
    ctx.fillText(safeText, x - textWidth - 40, h / 2);
  }
}
