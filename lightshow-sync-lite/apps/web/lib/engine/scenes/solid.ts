import type { Solid } from '../../../packages/shared/src/types';

export function renderSolid(ctx: CanvasRenderingContext2D, scene: Solid) {
  ctx.fillStyle = scene.color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
