-- Tabla de presets
CREATE TABLE presets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  scene JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabla de logs para auditoría
CREATE TABLE logs (
  id BIGSERIAL PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  action TEXT NOT NULL,
  payload JSONB
);

-- Tabla de roles de usuario
CREATE TABLE user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'operator')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Función para obtener el tiempo del servidor (para sincronización)
CREATE OR REPLACE FUNCTION get_server_time()
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT jsonb_build_object('server_time', now())
$$;

-- Habilitar RLS en todas las tablas
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE presets ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracks_meta ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Políticas para events
CREATE POLICY events_owner_all ON events
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'admin' AND events.owner_id = auth.uid()
  ));

CREATE POLICY events_operator_read ON events
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'operator'
  ));

-- Políticas para presets
CREATE POLICY presets_owner_all ON presets
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'admin' 
    AND presets.event_id IN (SELECT id FROM events WHERE owner_id = auth.uid())
  ));

CREATE POLICY presets_operator_read_update ON presets
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'operator'
  ));

-- Políticas para tracks_meta
CREATE POLICY tracks_meta_owner_all ON tracks_meta
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'admin'
  ));

CREATE POLICY tracks_meta_operator_read ON tracks_meta
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'operator'
  ));

-- Políticas para logs
CREATE POLICY logs_owner_read ON logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role IN ('admin', 'operator')
    AND logs.event_id IN (SELECT id FROM events WHERE owner_id = auth.uid())
  ));

-- Políticas para user_roles (solo admin puede ver y gestionar)
CREATE POLICY user_roles_admin_all ON user_roles
  FOR ALL
  TO authenticated
  USING (auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role = 'admin'
  ));

-- Configura Storage Bucket "tracks" con RLS
CREATE POLICY tracks_bucket_admin_all ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    auth.uid() IN (SELECT user_id FROM user_roles WHERE role = 'admin') 
    AND bucket_id = 'tracks'
  );

CREATE POLICY tracks_bucket_public_read ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'tracks');
