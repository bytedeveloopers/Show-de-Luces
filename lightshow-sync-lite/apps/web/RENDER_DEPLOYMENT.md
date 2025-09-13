# Guía para Desplegar Lightshow Sync Lite en Render.com

## Pasos para desplegar en Render.com (Solución Recomendada)

### 1. Preparar para subir a Render

Ya hemos preparado todos los archivos necesarios en un archivo ZIP:
- Ubicación: `C:\xampp\htdocs\Luces\lightshow-sync-lite\apps\web\lightshow-sync-render.zip`

### 2. Crear cuenta en Render.com (si no tienes una)

1. Ve a [Render.com](https://render.com/) y regístrate
2. La cuenta gratuita es suficiente para nuestra aplicación

### 3. Crear un nuevo Web Service

1. Inicia sesión en tu cuenta de Render
2. Haz clic en "New +" en el dashboard y selecciona "Web Service"
3. Puedes elegir entre estas opciones:
   
   **Opción A: Desde un repositorio Git**
   - Si tienes un repositorio Git, selecciona "Build and deploy from a Git repository"
   - Conecta tu cuenta de GitHub/GitLab/Bitbucket
   - Selecciona el repositorio donde subiste los archivos

   **Opción B: Usando despliegue manual**
   - Selecciona "Deploy from an existing image or build using Dockerfile"
   - Luego selecciona "Upload Files" para subir el archivo ZIP

### 4. Configurar el Web Service

Completa la siguiente información:
- **Name**: lightshow-sync-lite
- **Region**: Elige la más cercana a ti
- **Branch**: main (si usas Git)
- **Build Command**: npm install
- **Start Command**: npm start
- **Plan**: Free

### 5. Esperar al despliegue

1. Haz clic en "Create Web Service"
2. Render comenzará a construir y desplegar tu aplicación
3. Espera unos minutos a que se complete el proceso

### 6. Acceder a la aplicación

Una vez completado el despliegue, Render te proporcionará una URL como:
- https://lightshow-sync-lite.onrender.com

### 7. Probar las rutas

- Página principal: https://lightshow-sync-lite.onrender.com
- Admin: https://lightshow-sync-lite.onrender.com/admin/EVT123
- Asistente (Zona A): https://lightshow-sync-lite.onrender.com/a/EVT123?z=A

## Ventajas de usar Render.com

1. **Soporte nativo para Node.js**: No requiere configuraciones complicadas
2. **Plan gratuito generoso**: Suficiente para demostración o uso ligero
3. **Despliegue automático**: Se actualiza automáticamente si conectas un repositorio Git
4. **Certificados SSL**: Proporciona HTTPS automáticamente
5. **Interfaz intuitiva**: Fácil de usar para desarrolladores de todos los niveles

## Limitaciones en el plan gratuito

1. La aplicación se "duerme" después de 15 minutos de inactividad
2. Limitado a 750 horas de uso por mes
3. Rendimiento moderado

Estas limitaciones son aceptables para una demostración, pero para un uso intensivo considera actualizar a un plan de pago.