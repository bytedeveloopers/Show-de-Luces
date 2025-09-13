
import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import type { Scene, SceneKind } from '../../packages/shared/src/types';
import * as schemas from '../../packages/shared/src/schema';
import { renderSolid } from '../lib/engine/scenes/solid';
import { renderWave } from '../lib/engine/scenes/wave';
import { renderMarquee } from '../lib/engine/scenes/marquee';
import { renderRainbow, renderRainbowCycle } from '../lib/engine/scenes/rainbow';
import { renderAudioTrack } from '../lib/engine/scenes/audioTrack';
// ...importa otros renderers según existan

type Quality = 'low'|'medium'|'high';

interface CanvasPreviewProps {
  scene?: Scene;
  className?: string;
  fps?: number;
  quality?: Quality;
  paused?: boolean;
  fullscreen?: boolean;
}

// ForwardRef para exponer reinicio
const CanvasPreview = forwardRef(function CanvasPreview({ 
  scene = { kind: 'SOLID', color: '#333333' }, 
  className = '', 
  fps = 60, 
  quality = 'high', 
  paused = false,
  fullscreen = false
}: CanvasPreviewProps, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [invalid, setInvalid] = useState(false);
  const [startAtLocalMs, setStartAtLocalMs] = useState<number>(performance.now());
  const [frameRate, setFrameRate] = useState(fps);
  const animationRef = useRef<number>();
  const lastFrameTime = useRef<number>(0);
  const [containerSize, setContainerSize] = useState<{w:number,h:number}>({w:320,h:180});

  // Validación con Zod
  useEffect(() => {
    const schema = schemas[scene.kind as SceneKind];
    if (schema && !schema.safeParse(scene).success) {
      setInvalid(true);
    } else {
      setInvalid(false);
    }
    setStartAtLocalMs(performance.now());
  }, [scene]);

  // ResizeObserver para nitidez y escalado
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const obs = new window.ResizeObserver(entries => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        setContainerSize({w, h});
      }
    });
    obs.observe(parent);
    return () => obs.disconnect();
  }, []);

  // Ajusta resolución interna del canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dpr = window.devicePixelRatio || 1;
    if (quality === 'low') dpr = 1;
    else if (quality === 'medium') dpr = Math.min(dpr, 1.5);
    canvas.width = Math.round(containerSize.w * dpr);
    canvas.height = Math.round(containerSize.h * dpr);
    canvas.style.width = containerSize.w + 'px';
    canvas.style.height = containerSize.h + 'px';
  }, [containerSize, quality]);

  // Estado para parámetros de audio
  const [audioParams, setAudioParams] = useState<{amp: number; beat: boolean; t: number}>({
    amp: 0.5, 
    beat: false, 
    t: 0
  });

  // Motor de animación
  useEffect(() => {
    if (invalid || paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let running = true;
    let degraded = false;
    let lastTick = performance.now();
    let localStart = startAtLocalMs;
    function tickLoop() {
      if (!running) return;
      // Degradación si pestaña oculta
      let targetFps = document.visibilityState === 'hidden' ? 30 : frameRate;
      let now = performance.now();
      let elapsed = now - localStart;
      // Render según escena
      switch(scene.kind) {
        case 'SOLID': 
          renderSolid(ctx, scene); 
          break;
        case 'WAVE': 
          renderWave(ctx, scene, elapsed); 
          break;
        case 'MARQUEE': 
          renderMarquee(ctx, scene, elapsed); 
          break;
        case 'RAINBOW': 
          renderRainbow(ctx, scene, elapsed); 
          break;
        case 'RAINBOW_CYCLE': 
          renderRainbowCycle(ctx, scene, elapsed); 
          break;
        case 'AUDIO_TRACK': 
          renderAudioTrack(ctx, scene, elapsed, audioParams); 
          break;
        // ...otros casos
        default: 
          ctx.clearRect(0, 0, canvas.width, canvas.height); 
          ctx.fillStyle = '#333';
          ctx.fillText(`Escena ${scene.kind} no implementada`, canvas.width/2, canvas.height/2);
          break;
      }
      // Degradación si frame > 20ms
      const frameTime = now - lastTick;
      lastTick = now;
      if (frameTime > 20 && !degraded) {
        setFrameRate(30);
        degraded = true;
      } else if (frameTime < 18 && degraded) {
        setFrameRate(fps);
        degraded = false;
      }
      animationRef.current = window.setTimeout(() => {
        animationRef.current = requestAnimationFrame(tickLoop);
      }, 1000/targetFps);
    }
    animationRef.current = requestAnimationFrame(tickLoop);
    return () => {
      running = false;
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [scene, invalid, paused, frameRate, startAtLocalMs]);

  // Reiniciar preview
  useImperativeHandle(ref, () => ({
    reset: () => setStartAtLocalMs(performance.now())
  }));

  return (
    <div className={`relative border rounded-lg bg-gray-50 overflow-hidden ${className}`} role="img" aria-label={`Preview escena ${scene.kind}`}> 
      <canvas ref={canvasRef} className="block w-full h-full" />
      {invalid && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-60 text-white text-sm">Parámetros inválidos</div>
      )}
      {/* Botón opcional para reiniciar preview */}
      {/* <button onClick={() => setStartAtLocalMs(performance.now())} className="absolute top-2 right-2 bg-white rounded px-2 py-1 shadow">Reiniciar</button> */}
    </div>
  );
});

export default CanvasPreview;
