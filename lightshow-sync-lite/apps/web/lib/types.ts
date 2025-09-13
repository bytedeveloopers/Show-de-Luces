import { z } from 'zod';

// Tipo para eventos de log
export interface LogEvent {
  id: number;
  event_id: string;
  ts: string;
  action: string;
  payload: any;
}

// Schema para validación de LogEvent
export const LogEventSchema = z.object({
  id: z.number(),
  event_id: z.string().uuid(),
  ts: z.string().datetime(),
  action: z.string(),
  payload: z.any()
});

// Tipo para presets
export interface Preset {
  id: string;
  event_id: string;
  name: string;
  scene: any;
  created_at: string;
}

// Schema para validación de Preset
export const PresetSchema = z.object({
  id: z.string().uuid(),
  event_id: z.string().uuid(),
  name: z.string().min(1).max(100),
  scene: z.object({
    kind: z.string(),
  }).passthrough(),
  created_at: z.string().datetime()
});

// Estadísticas del sistema
export interface SystemStats {
  connectedClients: number;
  lastAudioTimestamp: number | null;
  clockOffset: number | null;
  fps: number;
}

// Schema para validación de SystemStats
export const SystemStatsSchema = z.object({
  connectedClients: z.number().int().min(0),
  lastAudioTimestamp: z.number().nullable(),
  clockOffset: z.number().nullable(),
  fps: z.number().min(0)
});

// Tipo para roles de usuario
export type UserRole = 'admin' | 'operator' | null;

// Enum para tipos de acciones de log
export enum LogActionType {
  SCENE_CHANGED = 'scene_changed',
  PRESET_SAVED = 'preset_saved',
  PRESET_LOADED = 'preset_loaded',
  PRESET_DELETED = 'preset_deleted',
  BROADCAST_STARTED = 'broadcast_started',
  BROADCAST_STOPPED = 'broadcast_stopped',
  USER_CONNECTED = 'user_connected',
  USER_DISCONNECTED = 'user_disconnected'
}

// Schema para validar el tipo de acción de log
export const LogActionTypeSchema = z.nativeEnum(LogActionType);

// Tipo para configuración de zonas
export interface ZoneConfig {
  id: string;
  name: string;
  color: string;
}

// Schema para validar la configuración de zonas
export const ZoneConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/)
});

// Tipo para respuesta de RPC get_server_time
export interface ServerTimeResponse {
  server_time: string;
}

// Schema para validar la respuesta de RPC get_server_time
export const ServerTimeResponseSchema = z.object({
  server_time: z.string().datetime()
});
