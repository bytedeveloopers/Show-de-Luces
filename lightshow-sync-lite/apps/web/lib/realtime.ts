import { supabase } from './supabase-client';

// Control de rate-limit
const lastEmitTime: Record<string, number> = {};
const minTimeBetweenEmits = 50; // 50ms = máx. 20 eventos/segundo

export function subscribeToCue(eventId: string, onCue: (cue: any) => void, userZone: string = 'A') {
  // Suscribe a canal event:${eventId}, evento 'scene:cue'
  return supabase.channel(`event:${eventId}`)
    .on('broadcast', { event: 'scene:cue' }, payload => {
      // Solo procesa el cue si está dirigido a la zona del usuario o a todas las zonas
      if (payload.target === 'ALL' || payload.target === userZone) {
        onCue(payload);
      }
    })
    .subscribe();
}

export function broadcastCue(eventId: string, cue: any) {
  // Emite cue por canal event:${eventId}, evento 'scene:cue'
  // Rate-limit: máx. 20/s
  const now = Date.now();
  const key = `cue:${eventId}`;
  if (lastEmitTime[key] && (now - lastEmitTime[key] < minTimeBetweenEmits)) {
    return Promise.resolve({ error: { message: 'Rate limited' } });
  }
  
  // Asegurar que siempre haya un target definido
  if (!cue.target) {
    cue.target = 'ALL';
  }
  
  lastEmitTime[key] = now;
  return supabase.channel(`event:${eventId}`)
    .send({ type: 'broadcast', event: 'scene:cue', payload: cue });
}

export function subscribeToAudioParams(eventId: string, onParams: (params: AudioParams) => void, userZone: string = 'A') {
  // Suscribe a canal event:${eventId}, evento 'scene:audio'
  return supabase.channel(`event:${eventId}`)
    .on('broadcast', { event: 'scene:audio' }, payload => {
      // Solo procesa los parámetros si están dirigidos a la zona del usuario o a todas las zonas
      if (payload.target === 'ALL' || payload.target === userZone) {
        onParams(payload);
      }
    })
    .subscribe();
}

export interface AudioParams {
  amp: number;     // Amplitud (0-1)
  beat: boolean;   // Pulso de beat
  t: number;       // Posición temporal (ms)
  target?: 'A' | 'B' | 'C' | 'ALL'; // Zona objetivo
}

export function broadcastAudioParams(eventId: string, params: AudioParams, target: 'A' | 'B' | 'C' | 'ALL' = 'ALL') {
  // Emite parámetros de audio por canal event:${eventId}, evento 'scene:audio'
  // Con rate-limit estricto de 20/s
  const now = Date.now();
  const key = `audio:${eventId}`;
  if (lastEmitTime[key] && (now - lastEmitTime[key] < minTimeBetweenEmits)) {
    return Promise.resolve({ error: { message: 'Rate limited' } });
  }
  
  // Asignar la zona objetivo a los parámetros
  const paramsWithTarget = {
    ...params,
    target
  };
  
  lastEmitTime[key] = now;
  return supabase.channel(`event:${eventId}`)
    .send({ type: 'broadcast', event: 'scene:audio', payload: paramsWithTarget });
}
