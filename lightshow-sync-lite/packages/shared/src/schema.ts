import { z } from 'zod';

export const SceneKind = z.enum([
  'SOLID','BLINK','WAVE','SPIRAL','MARQUEE','RAINBOW','RAINBOW_CYCLE','AUDIO_REACTIVE','AUDIO_TRACK'
]);

export const Solid = z.object({
  kind: z.literal('SOLID'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const Blink = z.object({
  kind: z.literal('BLINK'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  freqHz: z.number().min(0.1).max(20),
  dutyCycle: z.number().min(0).max(1).optional(),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const Wave = z.object({
  kind: z.literal('WAVE'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  amplitude: z.number().min(1).max(100),
  frequency: z.number().min(0.1).max(10),
  direction: z.enum(['lr','rl','tb','bt']),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const Spiral = z.object({
  kind: z.literal('SPIRAL'),
  colors: z.array(z.string().regex(/^#[0-9A-Fa-f]{6}$/)).min(1).max(8),
  speed: z.number().min(0.1).max(10),
  arms: z.number().min(1).max(8),
  direction: z.enum(['cw','ccw']),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const Marquee = z.object({
  kind: z.literal('MARQUEE'),
  text: z.string().max(64).regex(/^[\w\s.,:;!?@#&()\-áéíóúÁÉÍÓÚñÑ]+$/),
  fontSize: z.number().min(10).max(120),
  speed: z.number().min(1).max(100),
  align: z.enum(['left','center','right']),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const Rainbow = z.object({
  kind: z.literal('RAINBOW'),
  speed: z.number().min(0.1).max(10),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const AudioReactive = z.object({
  kind: z.literal('AUDIO_REACTIVE'),
  baseColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const AudioTrack = z.object({
  kind: z.literal('AUDIO_TRACK'),
  trackId: z.string().uuid(),
  baseColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  intensity: z.number().min(0.5).max(2.0).optional(),
  id: z.string().optional(),
  name: z.string().optional(),
});

export const Scene = z.union([
  Solid, Blink, Wave, Spiral, Marquee, Rainbow, AudioTrack, AudioReactive
]);

export const TargetZone = z.enum(['A', 'B', 'C', 'ALL']);

export const Cue = z.object({
  eventId: z.string().uuid(),
  scene: Scene,
  startAtServerMs: z.number().int(),
  version: z.number().int().min(0),
  target: TargetZone,
});

export const JoinPayload = z.object({
  eventId: z.string().uuid(),
  role: z.enum(['admin','attendee']),
  zone: TargetZone.optional(),
});
