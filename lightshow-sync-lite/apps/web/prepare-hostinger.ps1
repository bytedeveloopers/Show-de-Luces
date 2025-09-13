# Script para preparar archivos para Hostinger
$ErrorActionPreference = "Stop"

Write-Host "🚀 Preparando archivos para Hostinger..." -ForegroundColor Green

# Crear directorio hostinger si no existe
if (-Not (Test-Path -Path ".\hostinger" -PathType Container)) {
    New-Item -Path ".\hostinger" -ItemType Directory | Out-Null
    Write-Host "✅ Directorio hostinger creado" -ForegroundColor Green
}
else {
    Write-Host "✅ Directorio hostinger ya existe" -ForegroundColor Yellow
    # Limpiar el directorio
    Get-ChildItem -Path ".\hostinger" -Recurse | Remove-Item -Force -Recurse
    Write-Host "✅ Directorio hostinger limpiado" -ForegroundColor Green
}

# Crear directorio para public
New-Item -Path ".\hostinger\public" -ItemType Directory -Force | Out-Null
Write-Host "✅ Directorio hostinger\public creado" -ForegroundColor Green

# Copiar archivos públicos
Copy-Item -Path ".\public\*" -Destination ".\hostinger\public" -Recurse
Write-Host "✅ Archivos públicos copiados" -ForegroundColor Green

# Copiar server-demo.js
Copy-Item -Path ".\server-demo.js" -Destination ".\hostinger\server.js"
Write-Host "✅ Archivo server-demo.js copiado como server.js" -ForegroundColor Green

# Crear package.json mínimo
$packageJson = @"
{
  "name": "lightshow-sync-lite",
  "version": "1.0.0",
  "private": true,
  "main": "server.js",
  "dependencies": {
    "express": "^4.18.2"
  },
  "scripts": {
    "start": "node server.js"
  }
}
"@

$packageJson | Out-File -FilePath ".\hostinger\package.json" -Encoding utf8
Write-Host "✅ Archivo package.json creado" -ForegroundColor Green

# Crear README con instrucciones
$readmeContent = @"
# Lightshow Sync Lite

## Instrucciones de Instalación en Hostinger

1. Sube todos los archivos de esta carpeta al directorio raíz de tu hosting.
2. Asegúrate de que Node.js esté habilitado en tu hosting.
3. En el panel de control de Hostinger, ve a la sección "Websites" > Selecciona tu sitio > "Manage"
4. Luego ve a "Advanced" > "Node.js"
5. Activa Node.js y configura:
   - Entry Point: server.js
   - Node.js version: 18.x (o superior)
6. Guarda la configuración y reinicia si es necesario.

## Estructura de Archivos

- \`server.js\`: Servidor Express que maneja las rutas y sirve los archivos estáticos.
- \`public/\`: Contiene todos los archivos estáticos (HTML, CSS, JavaScript, imágenes).
  - \`public/demo.html\`: Página principal de demostración.
  - \`public/admin/\`: Interfaz para administradores.
  - \`public/a/\`: Interfaz para asistentes.

## Uso

- Accede a la página principal: https://tudominio.com/
- Para administrar un evento: https://tudominio.com/admin/ID_EVENTO
- Para asistentes: https://tudominio.com/a/ID_EVENTO?z=ZONA

Donde:
- ID_EVENTO es el identificador único del evento (ej: EVT123)
- ZONA puede ser A, B, C o ALL (para todas las zonas)
"@

$readmeContent | Out-File -FilePath ".\hostinger\README.md" -Encoding utf8
Write-Host "✅ Archivo README.md creado" -ForegroundColor Green

# Crear archivo .htaccess para redirección
$htaccessContent = @"
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^$ /demo.html [L]
</IfModule>
"@

$htaccessContent | Out-File -FilePath ".\hostinger\.htaccess" -Encoding utf8
Write-Host "✅ Archivo .htaccess creado" -ForegroundColor Green

Write-Host "✅ Preparación completa. Todos los archivos están en la carpeta 'hostinger'" -ForegroundColor Green
Write-Host "📦 Ahora puedes comprimir la carpeta 'hostinger' y subirla a tu hosting." -ForegroundColor Cyan
