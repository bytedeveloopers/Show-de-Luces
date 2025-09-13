import type { Scene } from '../../../packages/shared/src/types';
import { renderSolid } from './scenes/solid';
import { renderWave } from './scenes/wave';
import { renderMarquee } from './scenes/marquee';
import { renderRainbow, renderRainbowCycle } from './scenes/rainbow';
import { renderAudioTrack } from './scenes/audioTrack';

let currentScene: Scene | null = null;
let currentCanvas: HTMLCanvasElement | null = null;
let currentContext: CanvasRenderingContext2D | null = null;
let startLocalMs: number = 0;
let isRunning = false;

// Parámetros de audio para escenas audio-reactive
let currentAudioParams = { amp: 0, beat: false, t: 0 };

export function initCanvas(canvas: HTMLCanvasElement) {
  currentCanvas = canvas;
  currentContext = canvas.getContext('2d');
  
  // Resize para matching exacto de píxeles
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  
  if (currentContext) {
    // Escalar para compensar devicePixelRatio
    currentContext.scale(dpr, dpr);
  }
  
  return currentContext;
}

export function setScene(scene: Scene) {
  currentScene = scene;
}

export function scheduleScene(scene: Scene, localStart: number) {
  // Programa animación para arrancar en localStart (ms)
  currentScene = scene;
  startLocalMs = localStart;
  
  if (!isRunning) {
    isRunning = true;
    requestAnimationFrame(animationLoop);
  }
}

function animationLoop(timestamp: number) {
  if (!isRunning) return;
  
  // Calcular tiempo transcurrido desde inicio
  const elapsed = timestamp - startLocalMs;
  
  // Renderizar frame
  tick(elapsed);
  
  // Continuar loop
  requestAnimationFrame(animationLoop);
}

export function tick(now: number) {
  // Renderiza frame actual según escena
  if (!currentScene || !currentContext || !currentCanvas) return;
  
  const ctx = currentContext;
  const scene = currentScene;
  
  // Limpiar canvas
  ctx.clearRect(0, 0, currentCanvas.width / (window.devicePixelRatio || 1), 
                      currentCanvas.height / (window.devicePixelRatio || 1));
  
  // Renderizar según tipo de escena
  switch (scene.kind) {
    case 'SOLID':
      renderSolid(ctx, scene);
      break;
    case 'WAVE':
      renderWave(ctx, scene, now);
      break;
    case 'MARQUEE':
      renderMarquee(ctx, scene, now);
      break;
    case 'RAINBOW':
      renderRainbow(ctx, scene, now);
      break;
    case 'RAINBOW_CYCLE':
      renderRainbowCycle(ctx, scene, now);
      break;
    case 'AUDIO_TRACK':
      renderAudioTrack(ctx, scene, now, currentAudioParams);
      break;
    default:
      // Escena no implementada o desconocida
      ctx.fillStyle = '#333';
      ctx.fillRect(0, 0, currentCanvas.width, currentCanvas.height);
      ctx.fillStyle = '#fff';
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Escena ${scene.kind} no implementada`, 
                  currentCanvas.width/2, currentCanvas.height/2);
  }
}

export function stopAnimation() {
  isRunning = false;
}

export function updateAudioParams(params: { amp: number; beat: boolean; t: number }) {
  currentAudioParams = params;
}
