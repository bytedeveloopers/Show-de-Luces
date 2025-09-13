import CanvasPreview from '../../../components/CanvasPreview';
import { useEffect, useState, useRef } from 'react';
import { subscribeToCue, subscribeToAudioParams, AudioParams } from '../../../lib/realtime';
import type { Scene, TargetZone } from '../../../../packages/shared/src/types';
import { updateAudioParams } from '../../../lib/engine';
import { requestFullscreen } from '../../../lib/fullscreen';
import { requestWakeLock } from '../../../lib/wake-lock';
import { useSearchParams } from 'next/navigation';

// Escena por defecto (fallback)
const DEFAULT_SCENE: Scene = {
  kind: 'SOLID',
  color: '#333333'
};

export default function AttendeePage({ params }: { params: { eventId: string } }) {
  const [scene, setScene] = useState<Scene>(DEFAULT_SCENE);
  const [isPlaying, setIsPlaying] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const lastAudioUpdateRef = useRef(Date.now());
  const canvasRef = useRef<any>(null);
  const eventId = params.eventId;
  
  // Get zone from URL parameter (default to 'A' if not specified)
  const searchParams = useSearchParams();
  const userZone = searchParams?.get('z') as TargetZone || 'A';
  
  // Suscribirse a cues y parámetros de audio
  useEffect(() => {
    // Suscripción a cues (cambios de escena)
    const cueChannel = subscribeToCue(eventId, (payload) => {
      if (!payload || !payload.scene) return;
      
      const cue = payload;
      setScene(cue.scene);
      setStartTime(cue.startAtServerMs);
      setIsPlaying(true);
      
      // Si es escena de audio, resetear tiempo de último update
      if (cue.scene.kind === 'AUDIO_TRACK') {
        lastAudioUpdateRef.current = Date.now();
      }
    }, userZone);
    
    // Suscripción a parámetros de audio
    const audioChannel = subscribeToAudioParams(eventId, (params: AudioParams) => {
      // Actualizar timestamp de último update
      lastAudioUpdateRef.current = Date.now();
      
      // Pasar parámetros al motor de renderizado
      updateAudioParams(params);
    }, userZone);
    
    // Comprobar inactividad de audio (cada 500ms)
    const inactivityInterval = setInterval(() => {
      // Solo para escenas de tipo AUDIO_TRACK
      if (scene.kind !== 'AUDIO_TRACK') return;
      
      // Si pasaron más de 1000ms sin updates, mostrar fallback
      const timeSinceLastUpdate = Date.now() - lastAudioUpdateRef.current;
      if (timeSinceLastUpdate > 1000) {
        // Fallback a color tenue basado en baseColor o default
        const baseColor = (scene.baseColor || '#333333');
        updateAudioParams({ amp: 0.2, beat: false, t: 0 });
      }
    }, 500);
    
    // Activar pantalla completa y mantener despierto
    const mainElement = document.querySelector('main');
    if (mainElement) requestFullscreen(mainElement);
    requestWakeLock();
    
    // Limpieza
    return () => {
      cueChannel.unsubscribe();
      audioChannel.unsubscribe();
      clearInterval(inactivityInterval);
    };
  }, [eventId, scene.kind, userZone]);
  
  return (
    <main className="w-screen h-screen bg-black">
      <CanvasPreview 
        scene={scene} 
        ref={canvasRef}
        className="w-full h-full" 
        fps={60}
        quality="high"
        paused={!isPlaying}
      />
      
      {/* Indicador de zona */}
      <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm font-bold">
        Zona {userZone}
      </div>
      
      {/* Controles opcionales */}
      <div className="absolute bottom-4 right-4 space-x-2">
        <button 
          onClick={() => {
            const mainElement = document.querySelector('main');
            if (mainElement) requestFullscreen(mainElement);
          }}
          className="bg-black bg-opacity-50 text-white p-2 rounded-full"
          aria-label="Pantalla completa"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />
          </svg>
        </button>
      </div>
    </main>
  );
}
