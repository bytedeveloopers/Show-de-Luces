# Guía de Despliegue en Hostinger

Esta guía te ayudará a desplegar la aplicación Lightshow Sync Lite en Hostinger.

## Requisitos

- Cuenta en Hostinger con un plan que soporte Node.js
- Acceso a FTP o al Administrador de Archivos de Hostinger

## Pasos para el despliegue

### 1. Preparar los archivos para subir

Ejecuta el script de preparación incluido en la aplicación:

```powershell
# En Windows (PowerShell)
cd C:\ruta\a\lightshow-sync-lite\apps\web
.\prepare-hostinger.ps1
```

Este script creará una carpeta `hostinger` con todos los archivos necesarios para el despliegue.

### 2. Comprimir la carpeta para subirla

```powershell
# En Windows (PowerShell)
Compress-Archive -Path .\hostinger\* -DestinationPath .\hostinger.zip
```

### 3. Subir archivos a Hostinger

#### Opción 1: Usando el Administrador de Archivos de Hostinger

1. Inicia sesión en tu panel de control de Hostinger
2. Ve a "Hosting" > selecciona tu hosting > "Administrador de Archivos"
3. Navega hasta la carpeta pública (public_html)
4. Haz clic en "Subir" y selecciona el archivo zip creado anteriormente
5. Una vez subido, extrae el archivo zip

#### Opción 2: Usando FTP

1. Utiliza un cliente FTP como FileZilla
2. Conéctate a tu servidor usando las credenciales FTP proporcionadas por Hostinger
3. Sube todos los archivos de la carpeta `hostinger` al directorio raíz de tu hosting (normalmente `public_html`)

### 4. Configurar Node.js en Hostinger

1. En el panel de control de Hostinger, ve a "Hosting" > selecciona tu hosting
2. Haz clic en "Sitios web" > selecciona tu sitio > "Administrar"
3. Ve a la sección "Avanzado" > "Node.js"
4. Activa Node.js con la siguiente configuración:
   - Punto de entrada: `server.js`
   - Versión de Node.js: 18.x (o la última versión estable disponible)
   - Puerto: Deja el puerto predeterminado (normalmente 3000)
5. Guarda la configuración y reinicia el servicio si es necesario

### 5. Verificar la instalación

1. Accede a tu sitio web usando la URL de tu dominio (https://tudominio.com)
2. Deberías ver la página de demostración de Lightshow Sync Lite
3. Prueba las siguientes rutas:
   - Administrador: https://tudominio.com/admin/EVT123
   - Asistente: https://tudominio.com/a/EVT123?z=A

## Solución de problemas

### La aplicación no se inicia o muestra error 500

1. Verifica los registros (logs) de Node.js en el panel de Hostinger
2. Asegúrate de que la versión de Node.js sea compatible
3. Verifica que el archivo `server.js` esté en el directorio correcto
4. Revisa que todas las dependencias estén instaladas correctamente

### No se pueden acceder a ciertas rutas

1. Verifica que el archivo `server.js` contenga las rutas correctas
2. Comprueba si el archivo `.htaccess` está configurado correctamente
3. Asegúrate de que la estructura de directorios sea la correcta

## Actualizaciones futuras

Para actualizar la aplicación en el futuro:

1. Repite el proceso de preparación con la nueva versión
2. Sube los archivos nuevos a Hostinger, reemplazando los antiguos
3. Reinicia el servicio de Node.js desde el panel de control de Hostinger

## Recursos adicionales

- [Documentación de Hostinger sobre Node.js](https://www.hostinger.es/tutoriales/como-instalar-node-js-en-hostinger)
- [Express.js Documentation](https://expressjs.com/)
