// Configuración global para la aplicación
const CONFIG = {
    // URL base del backend - Cambia esta URL a la de tu servidor backend
    BACKEND_URL: "https://tu-backend.render.com", // Ejemplo con Render.com
    
    // Rutas API
    API: {
        IP: "/api/ip",
        EVENTS: "/api/events",
        CUES: "/api/cues"
    },
    
    // Timeouts y configuración de red
    NETWORK: {
        RECONNECT_TIMEOUT: 5000,
        MAX_RETRIES: 3
    }
};