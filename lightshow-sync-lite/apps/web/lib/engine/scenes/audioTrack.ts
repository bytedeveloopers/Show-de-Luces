import type { AudioTrack } from '../../../../packages/shared/src/types';

/**
 * Renderiza una escena de audio track basada en parámetros de audio
 * @param ctx Contexto 2D del canvas
 * @param scene Configuración de la escena AudioTrack
 * @param now Tiempo actual en ms
 * @param audioParams Parámetros de audio actuales
 */
export function renderAudioTrack(
  ctx: CanvasRenderingContext2D, 
  scene: AudioTrack, 
  now: number, 
  audioParams?: { amp: number; beat: boolean; t: number }
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  
  // Valores por defecto si no hay parámetros de audio
  const amp = audioParams?.amp ?? 0.5;
  const beat = audioParams?.beat ?? false;
  const t = audioParams?.t ?? 0;
  
  // Color base y factor de intensidad
  const baseColor = scene.baseColor || '#FFFFFF';
  const intensity = scene.intensity || 1.0;
  
  // Limpiar canvas
  ctx.clearRect(0, 0, w, h);
  
  // 1. Color de fondo (más oscuro)
  ctx.fillStyle = dimColor(baseColor, 0.2);
  ctx.fillRect(0, 0, w, h);
  
  // 2. Efecto de amplitud (círculo central pulsante)
  const centerX = w / 2;
  const centerY = h / 2;
  const maxRadius = Math.min(w, h) * 0.4;
  
  // Aplicar intensidad al valor de amplitud
  const scaledAmp = Math.pow(amp, 1 / intensity) * intensity;
  const radius = maxRadius * (0.3 + scaledAmp * 0.7);
  
  // Gradiente radial
  const gradient = ctx.createRadialGradient(
    centerX, centerY, 0,
    centerX, centerY, radius
  );
  gradient.addColorStop(0, adjustColor(baseColor, 1.5, 0.7));
  gradient.addColorStop(0.7, adjustColor(baseColor, 0.8, 0.4));
  gradient.addColorStop(1, 'transparent');
  
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fill();
  
  // 3. Efecto de beat (flash o onda radial)
  if (beat) {
    const beatIntensity = intensity * 0.7;
    const beatT = (now % 300) / 300; // 300ms de duración
    
    // Flash
    if (beatT < 0.3) {
      const alpha = (1 - beatT / 0.3) * 0.6 * beatIntensity;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fillRect(0, 0, w, h);
    }
    
    // Onda radial
    const beatRadius = maxRadius * 2 * beatT;
    const lineWidth = 8 * (1 - beatT) * beatIntensity;
    
    ctx.strokeStyle = adjustColor(baseColor, 1.3, (1 - beatT) * 0.8);
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.arc(centerX, centerY, beatRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  
  // 4. Partículas decorativas basadas en tiempo
  renderParticles(ctx, now, baseColor, amp * intensity, w, h);
}

/**
 * Renderiza partículas decorativas
 */
function renderParticles(
  ctx: CanvasRenderingContext2D, 
  now: number, 
  color: string,
  intensity: number,
  width: number,
  height: number
) {
  const particleCount = Math.floor(10 * intensity);
  const baseT = now / 1000;
  
  for (let i = 0; i < particleCount; i++) {
    // Posición basada en seno/coseno y seed de partícula
    const seed = i * 0.1 + 0.1;
    const x = width * (0.5 + 0.4 * Math.sin(baseT * seed + i));
    const y = height * (0.5 + 0.4 * Math.cos(baseT * seed * 0.7 + i * 0.3));
    const size = 3 + 5 * intensity * Math.sin(baseT + i) ** 2;
    
    ctx.fillStyle = adjustColor(color, 1.2, 0.8);
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Ajusta el brillo y opacidad de un color
 */
function adjustColor(hexColor: string, brightnessFactor: number, alpha: number): string {
  // Convertir hex a RGB
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  
  // Ajustar brillo (con límite en 255)
  const rNew = Math.min(255, Math.floor(r * brightnessFactor));
  const gNew = Math.min(255, Math.floor(g * brightnessFactor));
  const bNew = Math.min(255, Math.floor(b * brightnessFactor));
  
  return `rgba(${rNew}, ${gNew}, ${bNew}, ${alpha})`;
}

/**
 * Oscurece un color reduciendo su brillo
 */
function dimColor(hexColor: string, factor: number): string {
  return adjustColor(hexColor, factor, 1.0);
}
