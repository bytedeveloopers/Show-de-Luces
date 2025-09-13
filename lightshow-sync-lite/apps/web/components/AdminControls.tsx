
import { useState, useRef, useEffect, useCallback } from 'react';
import { z } from 'zod';
import { examplePresets } from '../lib/presets';
import CanvasPreview from './CanvasPreview';
import ColorPicker from './ColorPicker';
import TrackUploader from './TrackUploader';
import TrackWaveform from './TrackWaveform';
import PresetsManager from './PresetsManager';
import { calibrateClock } from '../lib/clock-sync';
import { broadcastCue, broadcastAudioParams, AudioParams } from '../lib/realtime';
import { supabase } from '../lib/supabase-client';
import type { TargetZone } from '../../../packages/shared/src/types';

const sceneKinds = [
  'SOLID','BLINK','WAVE','SPIRAL','MARQUEE','RAINBOW','RAINBOW_CYCLE','AUDIO_TRACK','AUDIO_REACTIVE'
];

const sceneSchemas: Record<string, z.ZodSchema<any>> = {
  SOLID: z.object({ color: z.string().regex(/^#[0-9A-Fa-f]{6}$/) }),
  BLINK: z.object({ color: z.string().regex(/^#[0-9A-Fa-f]{6}$/), freqHz: z.number().min(1).max(10) }),
  WAVE: z.object({ color: z.string().regex(/^#[0-9A-Fa-f]{6}$/), amplitude: z.number().min(10).max(100), frequency: z.number().min(0.1).max(10), direction: z.enum(['lr','rl','tb','bt']) }),
  SPIRAL: z.object({ colors: z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)).min(1).max(8), speed: z.number().min(0.1).max(10), arms: z.number().min(1).max(8), direction: z.enum(['cw','ccw']) }),
  MARQUEE: z.object({ text: z.string().max(50), fontSize: z.number().min(10).max(120), speed: z.number().min(1).max(100), align: z.enum(['left','center','right']), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional() }),
  RAINBOW: z.object({ speed: z.number().min(0.1).max(10) }),
  RAINBOW_CYCLE: z.object({ speed: z.number().min(0.1).max(10) }),
  AUDIO_REACTIVE: z.object({ baseColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional() }),
  AUDIO_TRACK: z.object({ trackId: z.string().uuid(), baseColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(), intensity: z.number().min(0.5).max(2.0).optional() }),
};

const defaultParams: Record<string, any> = {
  SOLID: { color: '#FF0000' },
  BLINK: { color: '#00FF00', freqHz: 2 },
  WAVE: { color: '#0000FF', amplitude: 40, frequency: 1, direction: 'lr' },
  SPIRAL: { colors: ['#FF0000','#00FF00','#0000FF'], speed: 1, arms: 3, direction: 'cw' },
  MARQUEE: { text: '¡Bienvenidos!', fontSize: 48, speed: 50, align: 'left', color: '#FFF' },
  RAINBOW: { speed: 1 },
  RAINBOW_CYCLE: { speed: 1 },
  AUDIO_REACTIVE: { baseColor: '#FFF' },
  AUDIO_TRACK: { trackId: '', baseColor: '#3F88C5', intensity: 1.0 },
};

function useRateLimit(maxPerSec: number) {
  const lastTimes = useRef<number[]>([]);
  return () => {
    const now = Date.now();
    lastTimes.current = lastTimes.current.filter(t => now-t < 1000);
    if (lastTimes.current.length < maxPerSec) {
      lastTimes.current.push(now);
      return true;
    }
    return false;
  };
}

interface AdminControlsProps {
  eventId: string;
  userRole?: 'admin' | 'operator' | null;
}

export default function AdminControls({ eventId, userRole = 'admin' }: AdminControlsProps) {
  const [sceneKind, setSceneKind] = useState<string>('SOLID');
  const [params, setParams] = useState<any>(defaultParams['SOLID']);
  const [playing, setPlaying] = useState(false);
  const [toast, setToast] = useState<string|null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string>('');
  const [targetZone, setTargetZone] = useState<'A'|'B'|'C'|'ALL'>('ALL');
  const [trackData, setTrackData] = useState<{
    peakEnv?: number[];
    beatMap?: number[];
    bpm?: number;
    durationMs?: number;
  }>({});
  const [clockOffset, setClockOffset] = useState<number>(0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioEmitterRef = useRef<number | null>(null);
  const rateLimit = useRateLimit(20);
  
  // Calibrar reloj al montar
  useEffect(() => {
    async function syncClock() {
      try {
        // Supabase RPC para obtener tiempo del servidor
        const { data, error } = await supabase.rpc('get_server_time');
        if (error) throw error;
        
        const serverTime = data?.server_time ? new Date(data.server_time).getTime() : null;
        if (serverTime) {
          // Calculamos diferencia entre tiempo local y del servidor
          const offset = Date.now() - serverTime;
          setClockOffset(offset);
        }
        
        // Recalibrar cada 60 segundos
        const intervalId = setInterval(async () => {
          const { data } = await supabase.rpc('get_server_time');
          if (data?.server_time) {
            const serverTime = new Date(data.server_time).getTime();
            const offset = Date.now() - serverTime;
            setClockOffset(offset);
          }
        }, 60000);
        
        return () => clearInterval(intervalId);
      } catch (err) {
        setToast('Error al calibrar reloj');
        console.error(err);
      }
    }
    
    syncClock();
  }, []);

  // Validación con Zod
  const schema = sceneSchemas[sceneKind];
  const validation = schema.safeParse(params);

  function handleParamChange(key: string, value: any) {
    setParams((prev: any) => ({ ...prev, [key]: value }));
  }

  function handleSceneChange(kind: string) {
    setSceneKind(kind);
    setParams(defaultParams[kind]);
  }

  // Cargar datos de pista cuando cambie selectedTrackId
  useEffect(() => {
    if (!selectedTrackId) return;
    
    async function loadTrackData() {
      try {
        const { data, error } = await supabase
          .from('tracks_meta')
          .select('beat_map, peak_env, bpm, duration_ms')
          .eq('id', selectedTrackId)
          .single();
        
        if (error) throw error;
        
        setTrackData({
          peakEnv: JSON.parse(data.peak_env || '[]'),
          beatMap: JSON.parse(data.beat_map || '[]'),
          bpm: data.bpm,
          durationMs: data.duration_ms
        });
        
        // Actualizar params con el trackId
        if (sceneKind === 'AUDIO_TRACK') {
          setParams(prev => ({...prev, trackId: selectedTrackId }));
        }
      } catch (err) {
        console.error('Error cargando datos de pista:', err);
        setToast('Error al cargar datos de pista');
      }
    }
    
    loadTrackData();
  }, [selectedTrackId, sceneKind]);
  
  // Actualizar trackId en params cuando cambia la escena a AUDIO_TRACK
  useEffect(() => {
    if (sceneKind === 'AUDIO_TRACK' && selectedTrackId) {
      setParams(prev => ({...prev, trackId: selectedTrackId}));
    }
  }, [sceneKind, selectedTrackId]);

  // Emisor de parámetros de audio
  function startAudioEmitter() {
    if (!trackData.beatMap || !trackData.peakEnv || audioEmitterRef.current) return;
    
    const startTime = performance.now();
    const beatMap = trackData.beatMap;
    const peakEnv = trackData.peakEnv;
    const durationMs = trackData.durationMs || 0;
    
    let nextBeatIndex = 0;
    let lastEmitTime = 0;
    
    audioEmitterRef.current = window.setInterval(() => {
      const now = performance.now();
      const elapsed = now - startTime;
      
      // Si pasamos la duración, detener emisor
      if (elapsed > durationMs) {
        stopAudioEmitter();
        return;
      }
      
      // Calcular posición actual (con offset para compensar latencia)
      const serverTime = Date.now() + clockOffset;
      const t = elapsed;
      
      // Limitar emisión a cada ~50-100ms
      if (now - lastEmitTime < 50) return;
      lastEmitTime = now;
      
      // Detectar beat
      let beat = false;
      while (nextBeatIndex < beatMap.length && beatMap[nextBeatIndex] <= t) {
        beat = true;
        nextBeatIndex++;
      }
      
      // Calcular amplitud interpolando en peakEnv
      const envIndex = Math.floor((t / durationMs) * peakEnv.length);
      const amp = envIndex < peakEnv.length ? peakEnv[envIndex] : 0;
      
      // Emitir parámetros por Realtime
      broadcastAudioParams(eventId, { amp, beat, t }, targetZone);
    }, 50);
    
    setAudioPlaying(true);
  }
  
  function stopAudioEmitter() {
    if (audioEmitterRef.current) {
      clearInterval(audioEmitterRef.current);
      audioEmitterRef.current = null;
    }
    setAudioPlaying(false);
  }

  function sendCue(startDelayMs = 1000) {
    if (!validation.success) {
      setToast('Parámetros inválidos');
      return;
    }
    if (!rateLimit()) {
      setToast('Demasiados cambios por segundo');
      return;
    }
    
    // Si es AUDIO_TRACK, verificar que haya pista seleccionada
    if (sceneKind === 'AUDIO_TRACK' && (!params.trackId || !trackData.beatMap)) {
      setToast('Selecciona una pista y analízala primero');
      return;
    }
    
    // Obtener tiempo del servidor (local + offset)
    const serverNowMs = Date.now() + clockOffset;
    const startAtServerMs = serverNowMs + startDelayMs;
    
    // Enviar cue
    const cue = {
      eventId,
      scene: { kind: sceneKind, ...params },
      startAtServerMs,
      version: Date.now(), // Usar timestamp como version para idempotencia
      target: targetZone // Zona objetivo para este cue
    };
    
    broadcastCue(eventId, cue);
    setToast('Cue enviado');
    setPlaying(true);
    
    // Si es AUDIO_TRACK, iniciar emisor de parámetros
    if (sceneKind === 'AUDIO_TRACK') {
      // Detener emisor anterior si existe
      stopAudioEmitter();
      // Esperar hasta el momento de inicio para sincronizar
      setTimeout(() => {
        startAudioEmitter();
      }, startDelayMs);
    } else {
      // Para otras escenas, simular "playing" brevemente
      setTimeout(() => setPlaying(false), 1200);
    }
  }

  function syncNow() {
    sendCue(0);
  }

  function savePreset() {
    // TODO: guardar en Supabase presets
    setToast('Preset guardado');
  }

  function loadPreset(preset: any) {
    setSceneKind(preset.kind);
    setParams({ ...preset });
    setToast('Preset cargado');
  }

  // Función para guardar la escena actual como preset
  const saveCurrentSceneAsPreset = () => {
    const currentScene = {
      kind: sceneKind,
      ...params
    };
    
    // El componente PresetsManager se encargará de mostrar el diálogo
    setCurrentSceneToSave(currentScene);
  };
  
  // Función para cargar un preset desde el administrador de presets
  const handleLoadPreset = useCallback((presetScene: any) => {
    if (!presetScene || !presetScene.kind) return;
    
    // Cargar los parámetros del preset
    handleSceneChange(presetScene.kind);
    setParams(presetScene);
    
    setToast('Preset cargado');
  }, []);
  
  // Función para aplicar un preset y enviar inmediatamente
  const handleApplyAndSend = useCallback((presetScene: any) => {
    if (!presetScene || !presetScene.kind) return;
    
    // Cargar los parámetros del preset
    handleSceneChange(presetScene.kind);
    setParams(presetScene);
    
    // Enviar cue inmediatamente
    sendCue(1000);
    
    setToast('Preset aplicado y enviado');
  }, []);
  
  // Estado para guardar la escena actual como preset
  const [currentSceneToSave, setCurrentSceneToSave] = useState<any | null>(null);
  
  // Verificar si el usuario tiene permisos para acciones específicas
  const canEdit = userRole === 'admin' || userRole === 'operator';
  const canDelete = userRole === 'admin';
  const canUpload = userRole === 'admin';

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow p-4">
        <h2 className="font-bold text-xl mb-4">Panel de Control</h2>
        
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Escena</label>
          <select 
            value={sceneKind} 
            onChange={e => handleSceneChange(e.target.value)} 
            className="w-full p-2 rounded border"
            disabled={!canEdit}
          >
            {sceneKinds.map(kind => (
              <option key={kind} value={kind}>{kind}</option>
            ))}
          </select>
        </div>

      {/* Parámetros dinámicos */}
      {['SOLID','BLINK','WAVE','MARQUEE','AUDIO_REACTIVE'].includes(sceneKind) && (
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Color</label>
          <ColorPicker value={params.color || params.baseColor || '#FFF'} onChange={c => handleParamChange('color', c)} />
        </div>
      )}
      {sceneKind === 'BLINK' && (
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Frecuencia (Hz)</label>
          <input type="range" min={1} max={10} step={0.1} value={params.freqHz} onChange={e => handleParamChange('freqHz', Number(e.target.value))} className="w-full" />
          <span>{params.freqHz}</span>
        </div>
      )}
      {sceneKind === 'WAVE' && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <div>
            <label className="block mb-1 font-semibold">Amplitud</label>
            <input type="range" min={10} max={100} value={params.amplitude} onChange={e => handleParamChange('amplitude', Number(e.target.value))} className="w-full" />
            <span>{params.amplitude}</span>
          </div>
          <div>
            <label className="block mb-1 font-semibold">Frecuencia</label>
            <input type="range" min={0.1} max={10} step={0.1} value={params.frequency} onChange={e => handleParamChange('frequency', Number(e.target.value))} className="w-full" />
            <span>{params.frequency}</span>
          </div>
          <div className="col-span-2">
            <label className="block mb-1 font-semibold">Dirección</label>
            <select value={params.direction} onChange={e => handleParamChange('direction', e.target.value)} className="w-full p-2 rounded border">
              <option value="lr">Izq-Der</option>
              <option value="rl">Der-Izq</option>
              <option value="tb">Arr-Abajo</option>
              <option value="bt">Abajo-Arr</option>
            </select>
          </div>
        </div>
      )}
      {sceneKind === 'MARQUEE' && (
        <div className="mb-4 grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <label className="block mb-1 font-semibold">Texto</label>
            <input type="text" maxLength={50} value={params.text} onChange={e => handleParamChange('text', e.target.value)} className="w-full p-2 rounded border" />
          </div>
          <div>
            <label className="block mb-1 font-semibold">Tamaño fuente</label>
            <input type="range" min={10} max={120} value={params.fontSize} onChange={e => handleParamChange('fontSize', Number(e.target.value))} className="w-full" />
            <span>{params.fontSize}</span>
          </div>
          <div>
            <label className="block mb-1 font-semibold">Velocidad</label>
            <input type="range" min={1} max={100} value={params.speed} onChange={e => handleParamChange('speed', Number(e.target.value))} className="w-full" />
            <span>{params.speed}</span>
          </div>
          <div>
            <label className="block mb-1 font-semibold">Alineación</label>
            <select value={params.align} onChange={e => handleParamChange('align', e.target.value)} className="w-full p-2 rounded border">
              <option value="left">Izquierda</option>
              <option value="center">Centro</option>
              <option value="right">Derecha</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-semibold">Color texto</label>
            <ColorPicker value={params.color || '#FFF'} onChange={c => handleParamChange('color', c)} />
          </div>
        </div>
      )}
      {sceneKind === 'RAINBOW' && (
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Velocidad</label>
          <input type="range" min={0.1} max={10} step={0.1} value={params.speed} onChange={e => handleParamChange('speed', Number(e.target.value))} className="w-full" />
          <span>{params.speed}</span>
        </div>
      )}
      {sceneKind === 'RAINBOW_CYCLE' && (
        <div className="mb-4">
          <label className="block mb-1 font-semibold">Velocidad</label>
          <input type="range" min={0.1} max={10} step={0.1} value={params.speed} onChange={e => handleParamChange('speed', Number(e.target.value))} className="w-full" />
          <span>{params.speed}</span>
        </div>
      )}

      {/* Controles globales */}
      <div className="flex gap-2 mb-4">
        <button className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 disabled:opacity-50" onClick={() => sendCue()} disabled={!validation.success}>Play</button>
        <button className="bg-gray-400 text-white px-4 py-2 rounded shadow hover:bg-gray-500" onClick={syncNow} disabled={!validation.success}>Sync Now</button>
        <button className="bg-green-600 text-white px-4 py-2 rounded shadow hover:bg-green-700" onClick={savePreset} disabled={!validation.success}>Guardar preset</button>
      </div>

      {/* Sección de pistas (solo visible con AUDIO_TRACK) */}
      {sceneKind === 'AUDIO_TRACK' && (
        <div className="mb-6">
          <TrackUploader 
            eventId={eventId}
            onTrackSelect={(trackId) => setSelectedTrackId(trackId)}
          />
          
          {trackData.peakEnv && trackData.peakEnv.length > 0 && (
            <div className="mt-4">
              <label className="block mb-1 font-semibold">Waveform</label>
              <TrackWaveform
                peakEnv={trackData.peakEnv}
                durationMs={trackData.durationMs}
                color={params.baseColor || "#3F88C5"}
              />
              <div className="text-sm mt-1">
                BPM: {trackData.bpm} • {Math.round((trackData.durationMs || 0) / 1000)}s • 
                {trackData.beatMap?.length || 0} beats
              </div>
            </div>
          )}
          
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div>
              <label className="block mb-1 font-semibold">Color base</label>
              <ColorPicker value={params.baseColor || '#3F88C5'} onChange={c => handleParamChange('baseColor', c)} />
            </div>
            <div>
              <label className="block mb-1 font-semibold">Intensidad</label>
              <input type="range" min={0.5} max={2.0} step={0.1} value={params.intensity || 1.0} onChange={e => handleParamChange('intensity', Number(e.target.value))} className="w-full" />
              <span>{params.intensity || 1.0}</span>
            </div>
          </div>
          
          <div className="mt-4">
            <button 
              className={`${audioPlaying ? 'bg-red-600' : 'bg-blue-600'} text-white px-4 py-2 rounded shadow hover:opacity-90`}
              onClick={() => audioPlaying ? stopAudioEmitter() : sendCue(1000)}
              disabled={!selectedTrackId || !trackData.beatMap}
            >
              {audioPlaying ? 'Detener' : 'Play Audio Track'}
            </button>
          </div>
        </div>
      )}

      {/* Previsualización */}
      <div className="mb-4">
        <label className="block mb-1 font-semibold">Previsualización</label>
        <div className="border rounded-lg shadow p-2 bg-gray-100">
          <CanvasPreview 
            scene={{ kind: sceneKind, ...params }} 
            className="w-full h-48" 
            fps={60} 
            quality="high" 
            paused={!playing}
          />
        </div>
      </div>

      {/* Selector de zona objetivo */}
      <div className="mb-4">
        <label className="block mb-1 font-semibold">Zona objetivo</label>
        <div className="grid grid-cols-4 gap-2">
          <button 
            className={`px-3 py-1 rounded text-center ${targetZone === 'ALL' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            onClick={() => setTargetZone('ALL')}
          >
            TODAS
          </button>
          <button 
            className={`px-3 py-1 rounded text-center ${targetZone === 'A' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            onClick={() => setTargetZone('A')}
          >
            Zona A
          </button>
          <button 
            className={`px-3 py-1 rounded text-center ${targetZone === 'B' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            onClick={() => setTargetZone('B')}
          >
            Zona B
          </button>
          <button 
            className={`px-3 py-1 rounded text-center ${targetZone === 'C' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            onClick={() => setTargetZone('C')}
          >
            Zona C
          </button>
        </div>
      </div>

      {/* Botones de acción */}
      <div className="flex items-center mt-4 space-x-2">
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:opacity-90 flex-1"
          onClick={() => sendCue(1000)}
          disabled={!canEdit || (sceneKind === 'AUDIO_TRACK' && (!params.trackId || !trackData.beatMap))}
        >
          Enviar escena
        </button>
        
        <button
          className="bg-green-600 text-white px-4 py-2 rounded shadow hover:opacity-90"
          onClick={saveCurrentSceneAsPreset}
          disabled={!canEdit}
        >
          Guardar como preset
        </button>
      </div>
      
      {/* Presets de ejemplo */}
      <div className="mt-6 mb-2">
        <h3 className="font-semibold mb-2">Presets de ejemplo</h3>
        <div className="flex flex-wrap gap-2">
          {examplePresets.map((preset, i) => (
            <button 
              key={i} 
              className="bg-gray-200 px-3 py-1 rounded hover:bg-gray-300 text-sm" 
              onClick={() => loadPreset(preset)}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>
      </div>
      
      {/* Gestor de Presets Pro */}
      <PresetsManager
        eventId={eventId}
        sceneSchemas={sceneSchemas}
        onLoadPreset={handleLoadPreset}
        onApplyAndSend={handleApplyAndSend}
      />
      
      {/* Toast simple */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-black text-white px-4 py-2 rounded shadow-lg z-50">
          {toast}
        </div>
      )}
    </div>
  );
}
