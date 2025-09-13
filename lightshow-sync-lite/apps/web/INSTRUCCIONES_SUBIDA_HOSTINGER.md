# Instrucciones para Subir Lightshow Sync Lite a Hostinger

## Archivos Preparados

Hemos preparado todos los archivos necesarios para el despliegue en Hostinger:

1. Se ha creado la carpeta `hostinger` con todos los archivos necesarios
2. Se ha comprimido la carpeta en un archivo `hostinger.zip`

## Pasos para Subir a Hostinger

### 1. Inicia sesión en tu panel de control de Hostinger

Accede a tu cuenta de Hostinger en [https://www.hostinger.es/cpanel](https://www.hostinger.es/cpanel)

### 2. Sube los archivos

Tienes dos opciones para subir tus archivos:

#### Opción A: Usando el Administrador de Archivos de Hostinger
1. En tu panel de control, ve a "Hosting" > selecciona tu hosting > "Administrador de Archivos"
2. Navega hasta la carpeta pública (public_html)
3. Haz clic en "Subir" y selecciona el archivo `hostinger.zip`
4. Una vez subido, extrae el archivo zip
5. Asegúrate de que todos los archivos estén en la raíz del directorio

#### Opción B: Usando FTP
1. Utiliza un cliente FTP como FileZilla
2. Conéctate a tu servidor usando las credenciales FTP proporcionadas por Hostinger
3. Sube el archivo `hostinger.zip` al directorio raíz de tu hosting
4. Extrae los archivos en el servidor o sube directamente todos los archivos de la carpeta `hostinger`

### 3. Configura Node.js en Hostinger

1. En el panel de control de Hostinger, ve a "Hosting" > selecciona tu hosting
2. Haz clic en "Sitios web" > selecciona tu sitio > "Administrar"
3. Ve a la sección "Avanzado" > "Node.js"
4. Activa Node.js con la siguiente configuración:
   - Punto de entrada: `server.js`
   - Versión de Node.js: 18.x (o la última versión estable disponible)
   - Puerto: Deja el puerto predeterminado (normalmente 3000)
5. Guarda la configuración y reinicia el servicio

### 4. Verifica la instalación

Accede a tu sitio web usando la URL de tu dominio:
- Página principal: `https://tudominio.com`
- Panel de administrador: `https://tudominio.com/admin/EVT123`
- Vista de asistente: `https://tudominio.com/a/EVT123?z=A`

## Estructura de Archivos en Hostinger

```
public_html/
├── server.js          # Servidor Express principal
├── package.json       # Dependencias mínimas
├── .htaccess          # Configuración para redirecciones
├── public/            # Archivos estáticos
│   ├── demo.html      # Página de demostración principal
│   ├── admin/         # Interfaz de administrador
│   └── a/             # Interfaz de asistente
```

## Notas Importantes

- **Base de datos**: Esta versión demo no utiliza base de datos. Para una versión completa con persistencia de datos, considera configurar MySQL o MongoDB en Hostinger.
- **SSL/HTTPS**: Para mayor seguridad, activa el certificado SSL gratuito que ofrece Hostinger.
- **Problemas comunes**: Si encuentras errores, revisa los logs de Node.js en el panel de Hostinger.
- **Personalización**: Puedes personalizar las páginas editando los archivos HTML en la carpeta `public`.
- **Dominios personalizados**: Asegúrate de configurar correctamente tu dominio en el panel de Hostinger.

## Soporte

Si necesitas ayuda adicional, no dudes en contactarme para asistencia técnica.
