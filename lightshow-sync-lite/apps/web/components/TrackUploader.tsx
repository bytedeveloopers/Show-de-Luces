import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import { analyzeTrackFromUrl } from '../lib/audio-offline';
import { v4 as uuidv4 } from 'uuid';

interface TrackUploaderProps {
  eventId: string;
  onTrackSelect: (trackId: string) => void;
}

interface Track {
  id: string;
  filename: string;
  file_url: string;
  duration_ms: number;
  bpm: number;
  created_at: string;
}

export default function TrackUploader({ eventId, onTrackSelect }: TrackUploaderProps) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analyzeProgress, setAnalyzeProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Cargar lista de tracks al montar
  useEffect(() => {
    fetchTracks();
  }, []);
  
  // Obtener tracks de Supabase
  const fetchTracks = async () => {
    try {
      const { data, error } = await supabase
        .from('tracks_meta')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      
      if (data) {
        setTracks(data);
        if (data.length > 0 && !selectedTrackId) {
          setSelectedTrackId(data[0].id);
          onTrackSelect(data[0].id);
        }
      }
    } catch (err) {
      console.error('Error al cargar pistas:', err);
      setError('No se pudieron cargar las pistas');
    }
  };
  
  // Subir un archivo de audio
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validar tamaño (20MB máx)
    if (file.size > 20 * 1024 * 1024) {
      setError('El archivo es demasiado grande (máximo 20MB)');
      return;
    }
    
    // Validar formato
    if (!file.type.startsWith('audio/')) {
      setError('Formato no soportado. Use MP3 o WAV');
      return;
    }
    
    setError(null);
    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      // 1. Subir a Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${uuidv4()}.${fileExt}`;
      const filePath = `${eventId}/${fileName}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('tracks')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          // Simular progreso porque Supabase no expone onProgress
          onUploadProgress: (progress) => {
            const percent = Math.round((progress.loaded / progress.total) * 100);
            setUploadProgress(percent);
          },
        });
      
      if (uploadError) throw uploadError;
      
      // 2. Obtener URL pública
      const { data: urlData } = await supabase.storage
        .from('tracks')
        .getPublicUrl(filePath);
      
      const fileUrl = urlData?.publicUrl;
      if (!fileUrl) throw new Error('No se pudo obtener URL del archivo');
      
      // 3. Analizar audio
      setIsUploading(false);
      setIsAnalyzing(true);
      setAnalyzeProgress(10);
      
      const analysis = await analyzeTrackFromUrl(fileUrl);
      setAnalyzeProgress(80);
      
      // 4. Guardar metadatos en DB
      const trackId = uuidv4();
      const { error: dbError } = await supabase
        .from('tracks_meta')
        .insert({
          id: trackId,
          filename: file.name,
          file_url: fileUrl,
          duration_ms: analysis.durationMs,
          bpm: analysis.bpm,
          beat_map: JSON.stringify(analysis.beatMap),
          peak_env: JSON.stringify(analysis.peakEnv),
          created_at: new Date().toISOString()
        });
      
      if (dbError) throw dbError;
      setAnalyzeProgress(100);
      
      // 5. Actualizar lista y seleccionar nuevo track
      fetchTracks();
      setSelectedTrackId(trackId);
      onTrackSelect(trackId);
      
    } catch (err) {
      console.error('Error en upload/análisis:', err);
      setError(`Error: ${err.message || 'Falló la subida o análisis'}`);
    } finally {
      setIsUploading(false);
      setIsAnalyzing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  
  // Analizar nuevamente una pista
  const handleReanalyze = async (trackId: string) => {
    const track = tracks.find(t => t.id === trackId);
    if (!track || !track.file_url) return;
    
    setIsAnalyzing(true);
    setAnalyzeProgress(10);
    setError(null);
    
    try {
      const analysis = await analyzeTrackFromUrl(track.file_url);
      setAnalyzeProgress(80);
      
      const { error: dbError } = await supabase
        .from('tracks_meta')
        .update({
          bpm: analysis.bpm,
          duration_ms: analysis.durationMs,
          beat_map: JSON.stringify(analysis.beatMap),
          peak_env: JSON.stringify(analysis.peakEnv)
        })
        .eq('id', trackId);
      
      if (dbError) throw dbError;
      setAnalyzeProgress(100);
      
      // Actualizar lista
      fetchTracks();
      
    } catch (err) {
      console.error('Error en reanálisis:', err);
      setError(`Error: ${err.message || 'Falló el reanálisis'}`);
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  // Seleccionar track
  const handleSelectTrack = (trackId: string) => {
    setSelectedTrackId(trackId);
    onTrackSelect(trackId);
  };
  
  return (
    <div className="bg-white rounded-xl shadow p-4 mb-6">
      <h3 className="font-bold text-lg mb-3">Pistas de audio</h3>
      
      {/* Uploader */}
      <div className="mb-4">
        <label className="block border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:bg-gray-50">
          <div className="text-gray-500">
            <svg className="w-8 h-8 mx-auto mb-1" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="block">Arrastre un archivo de audio aquí o haga clic para seleccionar</span>
            <span className="text-xs">(MP3/WAV, máx. 20MB)</span>
          </div>
          <input 
            ref={fileInputRef}
            type="file" 
            accept="audio/mp3,audio/wav,audio/mpeg" 
            className="hidden" 
            onChange={handleFileUpload}
            disabled={isUploading || isAnalyzing}
          />
        </label>
      </div>
      
      {/* Progreso */}
      {isUploading && (
        <div className="mb-4">
          <div className="text-sm mb-1">Subiendo archivo... {uploadProgress}%</div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500" 
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
        </div>
      )}
      
      {isAnalyzing && (
        <div className="mb-4">
          <div className="text-sm mb-1">Analizando audio... {analyzeProgress}%</div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-green-500" 
              style={{ width: `${analyzeProgress}%` }}
            ></div>
          </div>
        </div>
      )}
      
      {/* Error */}
      {error && (
        <div className="mb-4 p-2 bg-red-100 text-red-700 rounded">
          {error}
        </div>
      )}
      
      {/* Lista de tracks */}
      <div className="mt-4">
        <h4 className="font-semibold mb-2">Pistas disponibles</h4>
        {tracks.length === 0 ? (
          <p className="text-gray-500 italic">No hay pistas disponibles</p>
        ) : (
          <div className="max-h-48 overflow-y-auto">
            {tracks.map((track) => (
              <div 
                key={track.id}
                className={`p-2 mb-1 rounded cursor-pointer flex justify-between items-center ${selectedTrackId === track.id ? 'bg-blue-100' : 'hover:bg-gray-100'}`}
                onClick={() => handleSelectTrack(track.id)}
              >
                <div>
                  <div className="font-medium">{track.filename}</div>
                  <div className="text-xs text-gray-500">
                    {Math.round(track.duration_ms / 1000)}s • {track.bpm} BPM
                  </div>
                </div>
                <button
                  className="text-xs bg-green-500 text-white px-2 py-1 rounded hover:bg-green-600"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleReanalyze(track.id);
                  }}
                  disabled={isAnalyzing}
                >
                  Reanalizar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* Disclaimer */}
      <div className="mt-4 text-xs text-gray-500">
        Aviso: Asegúrese de tener los derechos necesarios para utilizar el audio subido. Este servicio no realiza streaming del audio a los asistentes.
      </div>
    </div>
  );
}
