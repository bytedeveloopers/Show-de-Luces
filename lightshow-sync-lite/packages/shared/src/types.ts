export type SceneKind = 'SOLID'|'BLINK'|'WAVE'|'SPIRAL'|'MARQUEE'|'RAINBOW'|'RAINBOW_CYCLE'|'AUDIO_REACTIVE'|'AUDIO_TRACK';

export interface SceneBase { kind: SceneKind; id?: string; name?: string; }

export interface Solid   extends SceneBase { kind:'SOLID';  color:string; }
export interface Blink   extends SceneBase { kind:'BLINK';  color:string; freqHz:number; dutyCycle?:number; }
export interface Wave    extends SceneBase { kind:'WAVE';   color:string; amplitude:number; frequency:number; direction:'lr'|'rl'|'tb'|'bt'; }
export interface Spiral  extends SceneBase { kind:'SPIRAL'; colors:string[]; speed:number; arms:number; direction:'cw'|'ccw'; }
export interface Marquee extends SceneBase {
  kind:'MARQUEE';
  text:string;
  fontSize:number;
  speed:number;
  align:'left'|'center'|'right';
  color?:string;
}
export interface Rainbow extends SceneBase { kind:'RAINBOW'; speed:number; }
export interface RainbowCycle extends SceneBase { kind:'RAINBOW_CYCLE'; speed:number; }
export interface AudioReactive extends SceneBase { kind:'AUDIO_REACTIVE'; baseColor?:string; }
export interface AudioTrack extends SceneBase {
  kind:'AUDIO_TRACK';
  trackId:string;
  baseColor?: string;
  intensity?: number; // escala de efecto (0.5–2.0)
}

export type Scene = Solid|Blink|Wave|Spiral|Marquee|Rainbow|RainbowCycle|AudioReactive|AudioTrack;

export type TargetZone = 'A' | 'B' | 'C' | 'ALL';

export interface Cue {
  eventId: string;
  scene: Scene;
  startAtServerMs: number;  // tiempo del servidor
  version: number;          // idempotencia
  target: TargetZone;       // zona objetivo
}

export interface JoinPayload { 
  eventId: string; 
  role: 'admin' | 'attendee'; 
  zone?: TargetZone; 
}
