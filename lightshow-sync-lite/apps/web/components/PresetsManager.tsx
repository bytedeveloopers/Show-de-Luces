import { useState, useEffect } from 'react';
import { z } from 'zod';
import { supabase } from '../lib/supabase-client';

interface PresetsManagerProps {
  eventId: string;
  sceneSchemas: Record<string, z.ZodSchema<any>>;
  onLoadPreset: (presetScene: any) => void;
  onApplyAndSend?: (presetScene: any) => void;
}

interface Preset {
  id: string;
  event_id: string;
  name: string;
  scene: any;
  created_at: string;
}

export default function PresetsManager({ 
  eventId, 
  sceneSchemas, 
  onLoadPreset,
  onApplyAndSend 
}: PresetsManagerProps) {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [currentScene, setCurrentScene] = useState<any | null>(null);
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [isUserAdmin, setIsUserAdmin] = useState(false);
  const [isUserOperator, setIsUserOperator] = useState(false);
  
  // Verificar roles del usuario
  useEffect(() => {
    const checkUserRoles = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setIsUserAdmin(false);
        setIsUserOperator(false);
        return;
      }
      
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();
        
      setIsUserAdmin(data?.role === 'admin');
      setIsUserOperator(data?.role === 'admin' || data?.role === 'operator');
    };
    
    checkUserRoles();
  }, []);
  
  // Cargar presets al montar
  useEffect(() => {
    fetchPresets();
  }, [eventId]);
  
  const fetchPresets = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('presets')
        .select('*')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setPresets(data || []);
    } catch (err) {
      console.error('Error cargando presets:', err);
      setError('No se pudieron cargar los presets');
    } finally {
      setLoading(false);
    }
  };
  
  // Guardar preset actual
  const saveCurrentScene = async (scene: any) => {
    if (!scene || !scene.kind) {
      setError('No hay una escena válida para guardar');
      return;
    }
    
    if (!newPresetName.trim()) {
      setError('El nombre del preset no puede estar vacío');
      return;
    }
    
    try {
      // Validar escena con Zod
      const schema = sceneSchemas[scene.kind];
      if (!schema) {
        setError(`Tipo de escena no reconocido: ${scene.kind}`);
        return;
      }
      
      const params = { ...scene };
      delete params.kind;
      
      const validation = schema.safeParse(params);
      if (!validation.success) {
        setError('La escena contiene parámetros inválidos');
        return;
      }
      
      setError(null);
      
      // Si estamos editando un preset existente
      if (editingPresetId) {
        const { error } = await supabase
          .from('presets')
          .update({
            name: newPresetName.trim(),
            scene: scene
          })
          .eq('id', editingPresetId);
          
        if (error) throw error;
        
        // Registrar en logs
        await logAction('preset_updated', { preset_id: editingPresetId, name: newPresetName.trim() });
      } 
      // Si es un nuevo preset
      else {
        const { error } = await supabase
          .from('presets')
          .insert({
            event_id: eventId,
            name: newPresetName.trim(),
            scene: scene
          });
          
        if (error) throw error;
        
        // Registrar en logs
        await logAction('preset_saved', { name: newPresetName.trim() });
      }
      
      fetchPresets();
      setShowSaveDialog(false);
      setNewPresetName('');
      setEditingPresetId(null);
      
    } catch (err) {
      console.error('Error guardando preset:', err);
      setError('No se pudo guardar el preset');
    }
  };
  
  // Cargar un preset
  const loadPreset = async (preset: Preset) => {
    try {
      // Validar escena con Zod
      const schema = sceneSchemas[preset.scene.kind];
      if (!schema) {
        setError(`Tipo de escena no reconocido: ${preset.scene.kind}`);
        return;
      }
      
      const params = { ...preset.scene };
      delete params.kind;
      
      const validation = schema.safeParse(params);
      if (!validation.success) {
        setError('El preset contiene parámetros inválidos');
        return;
      }
      
      // Pasar escena al componente padre
      onLoadPreset(preset.scene);
      
      // Registrar en logs
      await logAction('preset_loaded', { preset_id: preset.id, name: preset.name });
      
    } catch (err) {
      console.error('Error cargando preset:', err);
      setError('No se pudo cargar el preset');
    }
  };
  
  // Aplicar y enviar preset directamente
  const applyAndSend = async (preset: Preset) => {
    if (!onApplyAndSend) return;
    
    try {
      // Validar escena con Zod (igual que en loadPreset)
      const schema = sceneSchemas[preset.scene.kind];
      if (!schema) {
        setError(`Tipo de escena no reconocido: ${preset.scene.kind}`);
        return;
      }
      
      const params = { ...preset.scene };
      delete params.kind;
      
      const validation = schema.safeParse(params);
      if (!validation.success) {
        setError('El preset contiene parámetros inválidos');
        return;
      }
      
      // Aplicar y enviar inmediatamente
      onApplyAndSend(preset.scene);
      
      // Registrar en logs
      await logAction('preset_applied_sent', { preset_id: preset.id, name: preset.name });
      
    } catch (err) {
      console.error('Error aplicando preset:', err);
      setError('No se pudo aplicar el preset');
    }
  };
  
  // Eliminar un preset
  const deletePreset = async (presetId: string, presetName: string) => {
    if (!isUserAdmin) {
      setError('No tienes permisos para eliminar presets');
      return;
    }
    
    if (!confirm(`¿Estás seguro de eliminar el preset "${presetName}"?`)) {
      return;
    }
    
    try {
      const { error } = await supabase
        .from('presets')
        .delete()
        .eq('id', presetId);
        
      if (error) throw error;
      
      // Registrar en logs
      await logAction('preset_deleted', { preset_id: presetId, name: presetName });
      
      fetchPresets();
    } catch (err) {
      console.error('Error eliminando preset:', err);
      setError('No se pudo eliminar el preset');
    }
  };
  
  // Mostrar diálogo para guardar preset
  const showSavePresetDialog = (scene: any, presetToEdit?: Preset) => {
    setCurrentScene(scene);
    
    if (presetToEdit) {
      setNewPresetName(presetToEdit.name);
      setEditingPresetId(presetToEdit.id);
    } else {
      setNewPresetName('');
      setEditingPresetId(null);
    }
    
    setShowSaveDialog(true);
  };
  
  // Filtrar presets por búsqueda
  const filteredPresets = presets.filter(preset => 
    preset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    preset.scene.kind.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Registrar acción en logs
  const logAction = async (action: string, payload: any) => {
    try {
      await supabase
        .from('logs')
        .insert({
          event_id: eventId,
          action,
          payload
        });
    } catch (err) {
      console.error('Error registrando log:', err);
    }
  };
  
  // Formatear fecha y hora de manera amigable
  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };
  
  return (
    <div className="bg-white rounded-xl shadow p-4 mb-6">
      <h3 className="font-bold text-lg mb-3">Presets</h3>
      
      {/* Barra de búsqueda y acciones */}
      <div className="flex flex-col md:flex-row gap-2 mb-4">
        <div className="flex-grow relative">
          <input
            type="text"
            placeholder="Buscar presets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm"
          />
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-4 w-4 absolute left-3 top-[10px] text-gray-400" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <button
          onClick={() => fetchPresets()}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm hover:bg-gray-50"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 inline mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Actualizar
        </button>
      </div>
      
      {/* Error */}
      {error && (
        <div className="mb-4 p-2 bg-red-100 text-red-700 rounded">
          {error}
        </div>
      )}
      
      {/* Lista de presets */}
      {loading ? (
        <div className="text-center p-4">
          <svg className="animate-spin h-5 w-5 mx-auto text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      ) : (
        <>
          {filteredPresets.length === 0 ? (
            <div className="text-center p-6 text-gray-500">
              {searchQuery ? 'No se encontraron presets con esa búsqueda' : 'No hay presets guardados'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mb-4">
              {filteredPresets.map(preset => (
                <div 
                  key={preset.id}
                  className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-base mb-1 truncate" title={preset.name}>
                        {preset.name}
                      </h4>
                      <div className="flex items-center mb-2">
                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">
                          {preset.scene.kind}
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          {formatTimestamp(preset.created_at)}
                        </span>
                      </div>
                    </div>
                    {/* Menú de opciones */}
                    <div className="relative group">
                      <button className="p-1 rounded hover:bg-gray-200">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                        </svg>
                      </button>
                      <div className="absolute right-0 mt-1 w-48 bg-white rounded-md shadow-lg hidden group-hover:block z-10">
                        <div className="py-1">
                          {isUserOperator && (
                            <>
                              <button
                                onClick={() => loadPreset(preset)}
                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                Cargar preset
                              </button>
                              {onApplyAndSend && (
                                <button
                                  onClick={() => applyAndSend(preset)}
                                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                  Aplicar y enviar
                                </button>
                              )}
                              <button
                                onClick={() => showSavePresetDialog(preset.scene, preset)}
                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              >
                                Renombrar
                              </button>
                            </>
                          )}
                          {isUserAdmin && (
                            <button
                              onClick={() => deletePreset(preset.id, preset.name)}
                              className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Acciones principales */}
                  <div className="flex space-x-2 mt-2">
                    {isUserOperator && (
                      <>
                        <button
                          onClick={() => loadPreset(preset)}
                          className="flex-1 py-1 px-3 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        >
                          Cargar
                        </button>
                        {onApplyAndSend && (
                          <button
                            onClick={() => applyAndSend(preset)}
                            className="flex-1 py-1 px-3 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                          >
                            Aplicar
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      
      {/* Diálogo para guardar/editar preset */}
      {showSaveDialog && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">
              {editingPresetId ? 'Editar preset' : 'Guardar como preset'}
            </h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre del preset:
              </label>
              <input 
                type="text"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="Mi preset personalizado"
                autoFocus
              />
            </div>
            {error && (
              <div className="mb-4 p-2 bg-red-100 text-red-700 rounded text-sm">
                {error}
              </div>
            )}
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => {
                  setShowSaveDialog(false);
                  setError(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => saveCurrentScene(currentScene)}
                className="px-4 py-2 bg-blue-500 text-white rounded-md text-sm hover:bg-blue-600"
                disabled={!newPresetName.trim()}
              >
                {editingPresetId ? 'Actualizar' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
