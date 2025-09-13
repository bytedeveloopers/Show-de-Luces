import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import QRCode from 'qrcode';

export default function LandingPage() {
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  
  // Obtener evento activo al cargar la página
  useEffect(() => {
    const fetchActiveEvent = async () => {
      try {
        // Obtener el evento activo (el más reciente con is_active=true)
        const { data, error } = await supabase
          .from('events')
          .select('id')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();
        
        if (error) {
          console.error('Error fetching active event:', error);
          setLoading(false);
          return;
        }
        
        if (data) {
          setActiveEventId(data.id);
          
          // Generar QR para el evento activo
          const url = `${window.location.origin}/a/${data.id}`;
          const qrDataUrl = await QRCode.toDataURL(url, {
            margin: 1,
            width: 250,
            color: {
              dark: '#000000',
              light: '#FFFFFF'
            }
          });
          setQrUrl(qrDataUrl);
        }
      } catch (err) {
        console.error('Error:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchActiveEvent();
  }, []);
  
  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-500 to-indigo-700 text-white">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">Lightshow Sync</h1>
          <p className="text-xl md:text-2xl opacity-80">Sincroniza luces y efectos visuales en tiempo real</p>
        </div>
        
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8 items-center">
          {/* Left: Description */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">¡Una experiencia inmersiva!</h2>
            <p className="text-lg">
              Transforma cualquier evento en un espectáculo de luces sincronizado. 
              Cada asistente con su teléfono forma parte de un sistema de iluminación colectivo.
            </p>
            
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="bg-white bg-opacity-20 p-2 rounded-full mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold">Sincronización perfecta</h3>
                  <p className="opacity-80">Todas las pantallas muestran el mismo efecto al mismo tiempo</p>
                </div>
              </div>
              
              <div className="flex items-start">
                <div className="bg-white bg-opacity-20 p-2 rounded-full mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold">Efectos impactantes</h3>
                  <p className="opacity-80">Olas de colores, pulsaciones con la música y mucho más</p>
                </div>
              </div>
              
              <div className="flex items-start">
                <div className="bg-white bg-opacity-20 p-2 rounded-full mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold">Sin instalaciones</h3>
                  <p className="opacity-80">Solo escanea el código QR con tu teléfono y listo</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right: QR Code */}
          <div className="flex flex-col items-center">
            {loading ? (
              <div className="bg-white rounded-xl p-8 w-[300px] h-[400px] flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
              </div>
            ) : activeEventId ? (
              <div className="bg-white rounded-xl p-8 text-center">
                <h3 className="text-blue-600 font-bold text-xl mb-4">¡Únete al evento en vivo!</h3>
                
                {qrUrl && (
                  <div className="mb-4">
                    <img 
                      src={qrUrl}
                      alt="QR Code para unirse al evento" 
                      className="w-[250px] h-[250px] mx-auto"
                    />
                  </div>
                )}
                
                <p className="text-gray-700 mb-2">Escanea el código QR con tu cámara</p>
                <p className="text-gray-500 text-sm">o visita:</p>
                <a 
                  href={`/a/${activeEventId}`}
                  className="text-blue-500 hover:underline"
                >
                  {window.location.host}/a/{activeEventId}
                </a>
              </div>
            ) : (
              <div className="bg-white bg-opacity-20 rounded-xl p-8 text-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="text-xl font-bold mb-2">No hay eventos activos</h3>
                <p>Vuelve más tarde para unirte al próximo evento.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Features Section */}
      <div className="bg-indigo-800 py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">¿Cómo funciona?</h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="bg-indigo-700 rounded-xl p-6">
              <div className="bg-indigo-600 rounded-full w-12 h-12 flex items-center justify-center mb-4">
                <span className="text-xl font-bold">1</span>
              </div>
              <h3 className="text-xl font-bold mb-2">Escanea el código QR</h3>
              <p>Usa la cámara de tu teléfono para escanear el código QR del evento.</p>
            </div>
            
            <div className="bg-indigo-700 rounded-xl p-6">
              <div className="bg-indigo-600 rounded-full w-12 h-12 flex items-center justify-center mb-4">
                <span className="text-xl font-bold">2</span>
              </div>
              <h3 className="text-xl font-bold mb-2">Activa la pantalla completa</h3>
              <p>Acepta el modo de pantalla completa para una mejor experiencia visual.</p>
            </div>
            
            <div className="bg-indigo-700 rounded-xl p-6">
              <div className="bg-indigo-600 rounded-full w-12 h-12 flex items-center justify-center mb-4">
                <span className="text-xl font-bold">3</span>
              </div>
              <h3 className="text-xl font-bold mb-2">¡Disfruta el espectáculo!</h3>
              <p>Tu pantalla se sincronizará con todas las demás para crear un efecto visual impresionante.</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <footer className="bg-indigo-900 py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="opacity-70 text-sm">Lightshow Sync Lite &copy; {new Date().getFullYear()}</p>
        </div>
      </footer>
    </main>
  );
}
