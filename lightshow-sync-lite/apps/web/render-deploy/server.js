const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
// Usa el puerto proporcionado por el entorno o 3000 como respaldo
const PORT = process.env.PORT || 3000;

// Habilitar CORS para permitir solicitudes desde cualquier origen
app.use(cors());

// Middleware para servir archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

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

// Iniciar el servidor con soporte para todas las interfaces
app.listen(PORT, () => {
    console.log(`🚀 Servidor iniciado en el puerto ${PORT}`);
});