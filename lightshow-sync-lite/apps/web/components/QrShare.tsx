import { useState, useEffect } from 'react';
import QRCode from 'qrcode';

interface QrShareProps {
  eventId: string;
  baseUrl?: string;
  zones?: string[];
}

export default function QrShare({ eventId, baseUrl = '', zones = [] }: QrShareProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lanMode, setLanMode] = useState(false);
  const [lanIp, setLanIp] = useState('');
  
  // Obtener la IP LAN al montar
  useEffect(() => {
    // Función para obtener la IP de la red local
    const getLocalIp = async () => {
      try {
        // Intenta obtener la IP usando una API pública que devuelve headers
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        
        // Esta es solo una aproximación, ya que obtenemos la IP pública
        // Para una IP LAN real, tendríamos que usar WebRTC o similar
        // pero para simplificar, usamos la IP de la red Ethernet
        setLanIp('192.168.20.81'); // IP de tu red local
      } catch (error) {
        console.error("Error obteniendo IP:", error);
        setLanIp('192.168.20.81'); // IP de tu red local
      }
    };
    
    getLocalIp();
  }, []);
  
  // Generar URL completa
  const getFullUrl = () => {
    let url;
    if (lanMode && lanIp) {
      // Usar la IP LAN en modo LAN
      url = `http://${lanIp}:3000/a/${eventId}`;
    } else {
      // Usar la URL original
      url = `${baseUrl || window.location.origin}/a/${eventId}`;
    }
    return selectedZone ? `${url}?z=${selectedZone}` : url;
  };
  
  // Generar QR al montar o cambiar zona
  useEffect(() => {
    const generateQR = async () => {
      try {
        const url = getFullUrl();
        const qrDataUrl = await QRCode.toDataURL(url, {
          margin: 1,
          width: 200,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });
        setQrUrl(qrDataUrl);
      } catch (err) {
        console.error("Error generando QR:", err);
      }
    };
    
    generateQR();
  }, [eventId, selectedZone, baseUrl]);
  
  // Copiar link
  const copyLink = () => {
    const url = getFullUrl();
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  
  return (
    <div className="bg-white rounded-xl shadow p-4 mb-6">
      <h3 className="font-bold text-lg mb-3">Compartir evento</h3>
      
      <div className="flex flex-col md:flex-row items-center">
        {/* QR Code */}
        <div className="flex-shrink-0 mb-4 md:mb-0 md:mr-6">
          {qrUrl ? (
            <div className="p-2 bg-white rounded-lg border-2 border-gray-200">
              <img 
                src={qrUrl} 
                alt="QR Code para acceso a evento"
                className="w-[200px] h-[200px]"
              />
            </div>
          ) : (
            <div className="w-[200px] h-[200px] bg-gray-100 flex items-center justify-center">
              <span className="text-gray-400">Cargando QR...</span>
            </div>
          )}
        </div>
        
        <div className="flex-grow w-full md:w-auto">
          {/* Modo LAN Switch */}
          <div className="mb-4">
            <label className="flex items-center cursor-pointer">
              <div className="relative">
                <input 
                  type="checkbox" 
                  className="sr-only" 
                  checked={lanMode}
                  onChange={() => setLanMode(!lanMode)}
                />
                <div className={`block w-10 h-6 rounded-full ${lanMode ? 'bg-green-400' : 'bg-gray-300'}`}></div>
                <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition transform ${lanMode ? 'translate-x-4' : ''}`}></div>
              </div>
              <div className="ml-3">
                <span className="text-sm font-medium text-gray-700">Modo LAN</span>
                {lanMode && <span className="ml-2 text-xs text-gray-500">(IP: {lanIp})</span>}
              </div>
            </label>
            <p className="text-xs text-gray-500 mt-1">
              Habilita para generar QR con tu IP local para dispositivos en la misma red WiFi.
            </p>
          </div>

          {/* Opciones de zona */}
          {zones.length > 0 && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Zona (opcional):
              </label>
              <div className="flex flex-wrap gap-2">
                <button 
                  className={`px-3 py-1.5 text-sm rounded-md ${selectedZone === null 
                    ? 'bg-blue-100 text-blue-800 border-blue-200 border' 
                    : 'bg-gray-100 hover:bg-gray-200'}`}
                  onClick={() => setSelectedZone(null)}
                >
                  Todas las zonas
                </button>
                {zones.map(zone => (
                  <button 
                    key={zone}
                    className={`px-3 py-1.5 text-sm rounded-md ${selectedZone === zone 
                      ? 'bg-blue-100 text-blue-800 border-blue-200 border' 
                      : 'bg-gray-100 hover:bg-gray-200'}`}
                    onClick={() => setSelectedZone(zone)}
                  >
                    Zona {zone}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Las zonas permiten dividir a la audiencia en grupos diferentes.
              </p>
            </div>
          )
          
          {/* URL y botón de copiar */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Link de acceso:
            </label>
            <div className="flex">
              <input 
                type="text" 
                readOnly
                value={getFullUrl()}
                className="flex-grow px-3 py-2 border border-gray-300 rounded-l-md text-sm bg-gray-50"
              />
              <button
                onClick={copyLink}
                className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-r-md"
              >
                {copied ? 'Copiado ✓' : 'Copiar'}
              </button>
            </div>
          </div>
          
          {/* Instrucciones */}
          <div className="bg-blue-50 p-3 rounded-md text-blue-800 text-sm">
            <div className="font-medium mb-1">Instrucciones:</div>
            <ol className="list-decimal list-inside">
              <li>Comparta el código QR con los asistentes</li>
              <li>Los asistentes pueden escanear con su cámara</li>
              <li>Comenzará a sincronizarse automáticamente</li>
            </ol>
          </div>
          
          {/* Link para descargar QR */}
          <div className="mt-4 flex justify-end">
            <a 
              href={qrUrl} 
              download={`evento-${eventId}${selectedZone ? `-zona-${selectedZone}` : ''}.png`}
              className="text-blue-500 hover:underline text-sm flex items-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Descargar QR
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
