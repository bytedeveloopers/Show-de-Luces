# Políticas de Seguridad - Lightshow Sync Lite Pro

## Introducción

Este documento describe las políticas de seguridad implementadas en Lightshow Sync Lite Pro, incluyendo las políticas de Row Level Security (RLS) en Supabase, roles de usuario, y consideraciones generales de seguridad.

## Roles de Usuario

El sistema implementa dos roles principales:

1. **Admin**: Acceso completo al sistema.
   - Crear, editar y eliminar eventos
   - Gestión completa de presets (CRUD)
   - Subir y analizar pistas de audio
   - Ver estadísticas y logs completos

2. **Operator**: Acceso limitado para operación en eventos.
   - Ver eventos
   - Lanzar cues y efectos
   - Cargar y crear presets
   - Ver estadísticas básicas
   - No puede eliminar contenido ni subir pistas nuevas

## Row Level Security (RLS)

### Tablas y Políticas

#### Tabla `events`

```sql
-- Política para propietarios (rol admin)
CREATE POLICY events_owner_all ON events
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'admin' AND events.owner_id = auth.uid()
  ));

-- Política para operadores (solo lectura)
CREATE POLICY events_operator_read ON events
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'operator'
  ));
```

#### Tabla `presets`

```sql
-- Política para propietarios (rol admin)
CREATE POLICY presets_owner_all ON presets
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'admin' 
    AND presets.event_id IN (SELECT id FROM events WHERE owner_id = auth.uid())
  ));

-- Política para operadores (lectura y actualización)
CREATE POLICY presets_operator_read_update ON presets
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'operator'
  ));
```

#### Tabla `tracks_meta`

```sql
-- Política para propietarios (rol admin)
CREATE POLICY tracks_meta_owner_all ON tracks_meta
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'admin'
  ));

-- Política para operadores (solo lectura)
CREATE POLICY tracks_meta_operator_read ON tracks_meta
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'operator'
  ));
```

#### Tabla `logs`

```sql
-- Política para lectura de logs (ambos roles)
CREATE POLICY logs_owner_read ON logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role IN ('admin', 'operator')
    AND logs.event_id IN (SELECT id FROM events WHERE owner_id = auth.uid())
  ));
```

#### Storage Bucket `tracks`

```sql
-- Política para subida de archivos (solo admin)
CREATE POLICY tracks_bucket_admin_all ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    auth.uid() IN (SELECT user_id FROM user_roles WHERE role = 'admin') 
    AND bucket_id = 'tracks'
  );

-- Política para lectura pública
CREATE POLICY tracks_bucket_public_read ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'tracks');
```

## Autenticación

El sistema utiliza el sistema de autenticación de Supabase, permitiendo:

- Autenticación con email/contraseña
- OAuth social (opcional)
- Tokens JWT para validación de sesiones

### Flujo de autenticación

1. Usuario inicia sesión a través de la página de login
2. Se valida el rol del usuario consultando la tabla `user_roles`
3. Se aplican las políticas RLS según el rol del usuario
4. Las páginas y componentes UI muestran/ocultan funcionalidades según permisos

## Guardas en UI

Los componentes implementan guardas en la interfaz de usuario para controlar el acceso:

```typescript
// Ejemplo de guardas en UI
const canEdit = userRole === 'admin' || userRole === 'operator';
const canDelete = userRole === 'admin';
const canUpload = userRole === 'admin';

// Uso en botones/acciones
<button 
  onClick={handleDelete}
  disabled={!canDelete} // Se deshabilita para operadores
  className={`${!canDelete ? 'opacity-50 cursor-not-allowed' : ''}`}
>
  Eliminar
</button>
```

## Rate limiting

Se implementan limitadores de frecuencia para prevenir abuso:

- **Emisión de audio**: Máximo 20 eventos por segundo
- **Cues**: Máximo 10 por segundo
- **API calls**: Limitadas por IP/usuario

## Auditoría y Logs

El sistema mantiene un registro detallado de acciones:

- Cambios de escena
- Guardado/carga de presets
- Inicio/fin de transmisiones
- Cambios en configuración

Estos logs permiten:
- Diagnóstico de problemas
- Auditoría de seguridad
- Análisis de uso

## Recomendaciones de Seguridad

1. **Uso de contraseñas seguras**: Mínimo 12 caracteres con complejidad adecuada
2. **Limitar roles admin**: Conceder rol admin solo a usuarios confiables
3. **Monitoreo periódico de logs**: Revisar actividad sospechosa
4. **Actualización regular**: Mantener el sistema actualizado
