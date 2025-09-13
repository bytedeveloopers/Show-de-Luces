import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase-client';

interface DashboardStatsProps {
  eventId: string;
}

interface Stats {
  connectedClients: number;
  lastAudioTimestamp: number | null;
  clockOffset: number | null;
  fps: number;
}

export default function DashboardStats({ eventId }: DashboardStatsProps) {
  const [stats, setStats] = useState<Stats>({
    connectedClients: 0,
    lastAudioTimestamp: null,
    clockOffset: null,
    fps: 0
  });
  
  const fpsRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const lastFpsUpdateRef = useRef<number>(0);
  const requestAnimationFrameIdRef = useRef<number | null>(null);
  
  // Obtener offset de clock
  useEffect(() => {
    const getClockOffset = async () => {
      try {
        const offset = await calculateAvgClockOffset();
        setStats(prev => ({...prev, clockOffset: offset}));
      } catch (err) {
        console.error("Error calculando offset:", err);
      }
    };
    
    getClockOffset();
    const interval = setInterval(getClockOffset, 30000); // Actualizar cada 30s
    
    return () => clearInterval(interval);
  }, []);
  
  // Monitorear FPS
  useEffect(() => {
    const updateFps = (timestamp: number) => {
      if (!lastFpsUpdateRef.current) {
        lastFpsUpdateRef.current = timestamp;
      }
      
      frameCountRef.current++;
      
      // Actualizar FPS cada segundo
      if (timestamp - lastFpsUpdateRef.current >= 1000) {
        fpsRef.current = frameCountRef.current;
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = timestamp;
        
        setStats(prev => ({...prev, fps: fpsRef.current}));
      }
      
      // Reducir FPS si la pestaña no está activa
      const targetFps = document.hidden ? 30 : 60;
      const interval = 1000 / targetFps;
      
      requestAnimationFrameIdRef.current = setTimeout(() => {
        requestAnimationFrame(updateFps);
      }, interval);
    };
    
    requestAnimationFrame(updateFps);
    
    return () => {
      if (requestAnimationFrameIdRef.current) {
        clearTimeout(requestAnimationFrameIdRef.current);
      }
    };
  }, []);
  
  // Suscribirse a estadísticas de conexión
  useEffect(() => {
    // Canal para monitorear presencia de clientes
    const presenceChannel = supabase.channel(`presence:${eventId}`, {
      config: {
        presence: {
          key: 'user'
        },
      },
    });
    
    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const connectedCount = Object.keys(state).length;
        setStats(prev => ({...prev, connectedClients: connectedCount}));
      })
      .subscribe(async (status) => {
        if (status !== 'SUBSCRIBED') {
          return;
        }
        
        // Marcar presencia
        await presenceChannel.track({
          user: 'admin',
          timestamp: Date.now(),
        });
      });
      
    // Monitorear último timestamp de audio
    const audioMonitorChannel = supabase.channel(`event:${eventId}`)
      .on('broadcast', { event: 'scene:audio' }, () => {
        setStats(prev => ({...prev, lastAudioTimestamp: Date.now()}));
      })
      .subscribe();
    
    return () => {
      presenceChannel.unsubscribe();
      audioMonitorChannel.unsubscribe();
    };
  }, [eventId]);
  
  // Calcular estado de salud basado en último timestamp de audio
  const getHealthStatus = () => {
    if (!stats.lastAudioTimestamp) return { status: 'offline', label: 'Offline' };
    
    const elapsedMs = Date.now() - stats.lastAudioTimestamp;
    
    if (elapsedMs < 500) return { status: 'excellent', label: 'Excelente' };
    if (elapsedMs < 1000) return { status: 'good', label: 'Bueno' };
    if (elapsedMs < 2000) return { status: 'warning', label: 'Regular' };
    return { status: 'critical', label: 'Crítico' };
  };
  
  const health = getHealthStatus();
  
  // Función auxiliar para calcular offset de reloj (proxy vía roundtrip)
  async function calculateAvgClockOffset() {
    const samples = 5;
    let totalOffset = 0;
    
    for (let i = 0; i < samples; i++) {
      const startTime = Date.now();
      const { data } = await supabase.rpc('get_server_time');
      const endTime = Date.now();
      const roundTripTime = endTime - startTime;
      const serverTime = data?.server_time ? new Date(data.server_time).getTime() : null;
      
      if (!serverTime) continue;
      
      // Estimar offset (clientTime - serverTime)
      const offset = Math.round((startTime + roundTripTime / 2) - serverTime);
      totalOffset += offset;
      
      // Pequeña pausa entre muestras
      await new Promise(r => setTimeout(r, 100));
    }
    
    return Math.round(totalOffset / samples);
  }
  
  return (
    <div className="bg-white rounded-xl shadow p-4 mb-6">
      <h3 className="font-bold text-lg mb-3">Estado del sistema</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Clientes conectados */}
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-sm text-gray-500">Conectados</div>
          <div className="text-2xl font-bold">{stats.connectedClients}</div>
        </div>
        
        {/* Estado de salud */}
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-sm text-gray-500">Estado</div>
          <div className="flex items-center">
            <div 
              className={`w-3 h-3 rounded-full mr-2 ${
                health.status === 'excellent' ? 'bg-green-500' : 
                health.status === 'good' ? 'bg-green-400' : 
                health.status === 'warning' ? 'bg-yellow-500' : 
                'bg-red-500'
              }`}
            ></div>
            <div className="text-lg font-semibold">{health.label}</div>
          </div>
          {stats.lastAudioTimestamp && (
            <div className="text-xs text-gray-500">
              {Date.now() - stats.lastAudioTimestamp}ms
            </div>
          )}
        </div>
        
        {/* Offset de reloj */}
        {stats.clockOffset !== null && (
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-sm text-gray-500">Offset de reloj</div>
            <div className="text-lg font-semibold">{stats.clockOffset}ms</div>
          </div>
        )}
        
        {/* FPS */}
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="text-sm text-gray-500">FPS</div>
          <div className="text-lg font-semibold">
            {stats.fps} <span className="text-xs text-gray-400">{document.hidden ? '(ahorro)' : ''}</span>
          </div>
        </div>
      </div>
      
      <div className="mt-4">
        {/* Mini gráfico de rendimiento (implementación básica) */}
        <canvas 
          id="stats-canvas" 
          height="40" 
          className="w-full bg-gray-50 rounded"
        ></canvas>
        <div className="text-xs text-gray-500 mt-1 text-center">
          Rendimiento en tiempo real
        </div>
      </div>
    </div>
  );
}
