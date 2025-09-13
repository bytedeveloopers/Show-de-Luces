const express = require('express');
const path = require('path');
const os = require('os');

const app = express();
const PORT = 3000;

// Obtener la IP local
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const devName in interfaces) {
        const iface = interfaces[devName];
        for (const i of iface) {
            if (i.family === 'IPv4' && !i.internal) {
                return i.address;
            }
        }
    }
    return '127.0.0.1';
}

const localIP = getLocalIP();

// Middleware para servir archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// API para obtener la IP local
app.get('/api/ip', (req, res) => {
    res.json({ ip: localIP });
});

// Ruta raíz - redirigir a la página de demo
app.get('/', (req, res) => {
    res.redirect('/demo.html');
});

// Rutas para el administrador
app.get('/admin/:eventId', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

// Rutas para asistentes
app.get('/a/:eventId', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'a', 'index.html'));
});

// Manejar todas las rutas que no coincidan para evitar 404
app.use((req, res) => {
    console.log(`Ruta no encontrada: ${req.path}`);
    
    // Si la URL incluye /a/ o /admin/, redirige a las rutas correspondientes
    if (req.path.includes('/a/')) {
        const parts = req.path.split('/');
        const eventId = parts[parts.length - 1];
        return res.redirect(`/a/${eventId}${req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : ''}`);
    } else if (req.path.includes('/admin/')) {
        const parts = req.path.split('/');
        const eventId = parts[parts.length - 1];
        return res.redirect(`/admin/${eventId}`);
    }
    
    // Para cualquier otra ruta, mostrar la página de demo
    res.redirect('/demo.html');
});

// Iniciar el servidor
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Servidor iniciado en http://localhost:${PORT}`);
    console.log(`📱 Acceso desde dispositivos en red: http://${localIP}:${PORT}`);
    console.log(`🧪 Página de demo: http://localhost:${PORT}/demo.html`);
});
