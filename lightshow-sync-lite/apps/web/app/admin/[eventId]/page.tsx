import { useState, useEffect } from 'react';
import AdminControls from '../../../components/AdminControls';
import CanvasPreview from '../../../components/CanvasPreview';
import DashboardStats from '../../../components/DashboardStats';
import QrShare from '../../../components/QrShare';
import LogsPanel from '../../../components/LogsPanel';
import { supabase } from '../../../lib/supabase-client';

export default function AdminPage({ params }: { params: { eventId: string } }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'operator' | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Verificar autenticación y permisos
  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Verificar usuario logueado
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setIsAuthenticated(false);
          setIsLoading(false);
          return;
        }

        // Verificar rol del usuario
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .single();

        if (roleData && (roleData.role === 'admin' || roleData.role === 'operator')) {
          setIsAuthenticated(true);
          setUserRole(roleData.role);
        } else {
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.error('Error de autenticación:', err);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Mostrar pantalla de carga
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-3 text-gray-600">Verificando permisos...</p>
        </div>
      </div>
    );
  }

  // Mostrar error de autenticación
  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <div className="max-w-md w-full bg-white rounded-lg shadow p-8 text-center">
          <div className="text-red-600 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v3m0-3h2m-2 0h-2m-1-4l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M8 7H5a2 2 0 00-2 2v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold mb-2">Acceso denegado</h2>
          <p className="text-gray-600 mb-6">No tienes permisos para acceder a este panel de administración.</p>
          <div>
            <a
              href="/auth/login"
              className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700"
            >
              Iniciar sesión
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-12">
      {/* Header */}
      <div className="bg-blue-600 text-white py-4 px-6 mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold">Panel de control</h1>
          <p className="text-sm opacity-75">Evento: {params.eventId}</p>
        </div>
        <div className="flex items-center">
          <span className="bg-blue-500 px-3 py-1 rounded-full text-xs font-medium">
            Rol: {userRole === 'admin' ? 'Administrador' : 'Operador'}
          </span>
        </div>
      </div>

      <div className="container mx-auto px-4">
        {/* Dashboard stats */}
        <DashboardStats eventId={params.eventId} />
        
        {/* Main controls grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column - Controls */}
          <div>
            <AdminControls 
              eventId={params.eventId} 
              userRole={userRole} 
            />
            
            {/* QR Code for sharing */}
            <QrShare 
              eventId={params.eventId} 
              zones={['A', 'B', 'C']}
            />
            
            {/* Test Attendees Button */}
            <div className="bg-white rounded-xl shadow p-4 mb-6">
              <h3 className="font-bold text-lg mb-3">Pruebas locales</h3>
              <button
                className="w-full bg-green-600 text-white px-4 py-2 rounded shadow hover:bg-green-700"
                onClick={() => {
                  // Abrir asistentes de prueba en nuevas pestañas
                  window.open(`/a/${params.eventId}?z=A`, '_blank');
                  window.open(`/a/${params.eventId}?z=B`, '_blank');
                  window.open(`/a/${params.eventId}?z=C`, '_blank');
                }}
              >
                Abrir asistentes de prueba (A, B, C)
              </button>
            </div>
          </div>
          
          {/* Right column - Preview and Logs */}
          <div>
            <div className="bg-white rounded-xl shadow mb-6 p-4">
              <h3 className="font-bold text-lg mb-3">Vista previa</h3>
              <div className="aspect-video w-full">
                <CanvasPreview preview />
              </div>
            </div>
            
            {/* Activity Logs */}
            <LogsPanel 
              eventId={params.eventId} 
              limit={50} 
              autoRefresh={true}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
