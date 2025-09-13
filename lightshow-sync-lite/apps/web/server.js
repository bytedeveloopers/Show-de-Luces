const express = require('express');
const path = require('path');
const app = express();

// Servir archivos estáticos desde la carpeta web
app.use(express.static(path.join(__dirname)));

// Rutas específicas para simular el comportamiento de Next.js
app.get('/admin/:eventId', (req, res) => {
  res.sendFile(path.join(__dirname, 'app', 'admin', '[eventId]', 'page.tsx'));
});

app.get('/a/:eventId', (req, res) => {
  res.sendFile(path.join(__dirname, 'app', 'a', '[eventId]', 'page.tsx'));
});

// Iniciar servidor en puerto 3000
app.listen(3000, '0.0.0.0', () => {
  console.log('Servidor iniciado en http://localhost:3000');
  console.log('Para acceder desde otros dispositivos: http://IP_LOCAL:3000');
});
