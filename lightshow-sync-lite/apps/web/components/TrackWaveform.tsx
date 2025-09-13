import { useRef, useEffect } from 'react';

interface TrackWaveformProps {
  peakEnv?: number[];
  className?: string;
  color?: string;
  currentTimeMs?: number;
  durationMs?: number;
}

export default function TrackWaveform({
  peakEnv = [],
  className = '',
  color = '#1E88E5',
  currentTimeMs = 0,
  durationMs = 0
}: TrackWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Renderizar forma de onda
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || peakEnv.length === 0) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Dimensiones
    const width = canvas.width;
    const height = canvas.height;
    
    // Limpiar canvas
    ctx.clearRect(0, 0, width, height);
    
    // Dibujar forma de onda
    ctx.fillStyle = color;
    
    const barWidth = Math.max(1, Math.ceil(width / peakEnv.length));
    const barGap = Math.max(0, Math.floor(barWidth * 0.2));
    const effectiveWidth = barWidth - barGap;
    
    for (let i = 0; i < peakEnv.length; i++) {
      const x = i * barWidth;
      const amplitude = peakEnv[i];
      const barHeight = Math.max(1, Math.floor(amplitude * height * 0.8));
      
      ctx.fillRect(
        x, 
        height / 2 - barHeight / 2, 
        effectiveWidth, 
        barHeight
      );
    }
    
    // Marcar posición actual si aplica
    if (currentTimeMs > 0 && durationMs > 0) {
      const positionX = (currentTimeMs / durationMs) * width;
      
      ctx.fillStyle = 'rgba(255, 0, 0, 0.8)';
      ctx.fillRect(positionX - 1, 0, 2, height);
    }
    
  }, [peakEnv, color, currentTimeMs, durationMs]);
  
  return (
    <canvas 
      ref={canvasRef} 
      className={`w-full h-24 ${className}`}
      width={600} 
      height={100}
    />
  );
}
