import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';

interface LogEntry {
  id: number;
  event_id: string;
  ts: string;
  action: string;
  payload: any;
}

interface LogsPanelProps {
  eventId: string;
  limit?: number;
  autoRefresh?: boolean;
}

export default function LogsPanel({ 
  eventId, 
  limit = 50, 
  autoRefresh = true 
}: LogsPanelProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const fetchLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('logs')
        .select('*')
        .eq('event_id', eventId)
        .order('ts', { ascending: false })
        .limit(limit);
        
      if (error) throw error;
      setLogs(data || []);
    } catch (err) {
      console.error('Error cargando logs:', err);
      setError('No se pudieron cargar los logs');
    } finally {
      setLoading(false);
    }
  };
  
  // Cargar logs al montar y opcionalmente auto-refrescar
  useEffect(() => {
    fetchLogs();
    
    // Auto-refrescar cada 10 segundos si está activado
    let interval: number | null = null;
    if (autoRefresh) {
      interval = window.setInterval(fetchLogs, 10000);
    }
    
    return () => {
      if (interval !== null) {
        clearInterval(interval);
      }
    };
  }, [eventId, limit, autoRefresh]);
  
  // Formatear fecha y hora de manera amigable
  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    return new Intl.DateTimeFormat('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  };
  
  // Obtener clase CSS según el tipo de acción
  const getActionClass = (action: string): string => {
    switch (action) {
      case 'scene_changed':
        return 'bg-blue-100 text-blue-800';
      case 'preset_saved':
        return 'bg-green-100 text-green-800';
      case 'preset_loaded':
        return 'bg-purple-100 text-purple-800';
      case 'broadcast_started':
        return 'bg-yellow-100 text-yellow-800';
      case 'broadcast_stopped':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };
  
  return (
    <div className="bg-white rounded-xl shadow p-4 mb-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-lg">Registro de actividad</h3>
        <button
          onClick={fetchLogs}
          className="text-blue-500 hover:text-blue-600 text-sm flex items-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Actualizar
        </button>
      </div>
      
      {loading && !logs.length && (
        <div className="py-8 text-center text-gray-500">
          <svg className="animate-spin h-6 w-6 mx-auto mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Cargando logs...
        </div>
      )}
      
      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4">
          {error}
        </div>
      )}
      
      {!loading && !error && logs.length === 0 && (
        <div className="py-8 text-center text-gray-500">
          No hay registros de actividad para este evento.
        </div>
      )}
      
      {logs.length > 0 && (
        <div className="max-h-[400px] overflow-y-auto border border-gray-200 rounded">
          <table className="min-w-full">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hora</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acción</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Detalles</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {logs.map(log => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-600">
                    {formatTimestamp(log.ts)}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-md text-xs font-medium ${getActionClass(log.action)}`}>
                      {log.action.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-gray-500 font-mono">
                    {log.payload && typeof log.payload === 'object' 
                      ? JSON.stringify(log.payload).substring(0, 70) + (JSON.stringify(log.payload).length > 70 ? '...' : '')
                      : log.payload || '-'
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      <div className="mt-2 text-xs text-gray-500">
        Mostrando hasta {limit} registros más recientes
        {autoRefresh && ' • Actualización automática cada 10s'}
      </div>
    </div>
  );
}
