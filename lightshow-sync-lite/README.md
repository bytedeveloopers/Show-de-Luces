# lightshow-sync-lite

Show de luces sincronizado para asistentes y admin en tiempo real.

## Stack
- Next.js 15 (App Router, build/export estático)
- TypeScript, Tailwind CSS, Zustand
- Supabase (Auth, Realtime, Edge Functions, Storage)
- PWA (manifest, service worker, Wake Lock, Fullscreen)

## Pasos
1. **Crear proyecto Supabase**: habilita Auth (solo admin), Realtime, Storage.
2. **Deploy Edge Function `/time`**:
   ```sh
   supabase functions deploy time --no-verify-jwt
   ```
   Guarda la URL en `NEXT_PUBLIC_TIME_URL`.
3. **Configura `.env`** con las claves públicas.
4. **Desarrollo local**:
   - Ejecuta `npm run dev` en `apps/web`.
   - Abre `/admin/[eventId]` y `/a/[eventId]` en pestañas.
   - Para ejecutar pruebas: `npm test` o `npm run test:watch`.
5. **Build/export**:
   - `npm run build && npm run export` (incluye ejecución de pruebas)
   - Sube `/out` a Hostinger.
6. **Checklist producción**:
   - CORS en Supabase solo para tu dominio.
   - SSL activo.
   - PWA instala y mantiene pantalla encendida.
   - Limita eventos/seg en admin.
   - Realtime drift ≤ 50ms tras calibración.

## Criterios de aceptación
- 1 admin + 2 asistentes: escenas sincronizadas (~1s tras Play).
- Drift visual ≤ 50 ms.
- Audio-reactivo opcional funcionando.
- Presets guardan/cargan correctamente.
- PWA instala y mantiene pantalla encendida.

## Seguridad
- Sanitiza texto en MARQUEE.
- Valida rangos en controles.
- Rate-limit en UI admin.
- CORS restringido en Supabase.

## Prueba local

### Configuración

1. Copia `.env.local.example` a `.env.local` y configura las variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   NEXT_PUBLIC_TIME_URL=
   NEXT_PUBLIC_ENV=development
   ```

2. Habilita CORS en Supabase para:
   - `http://localhost:3000`
   - `http://<IP_LAN>:3000` (reemplaza con la IP de tu red local)

### Ejecución

```bash
# Modo normal (solo localhost)
pnpm dev

# Expone en LAN (0.0.0.0:3000) para acceso desde dispositivos móviles
pnpm dev:lan

# Construir versión estática
pnpm export:static

# Servir versión estática en puerto 3000
pnpm serve:static
```

### Acceso

- Desde el navegador local:
  - Admin: http://localhost:3000/admin/EVT123
  - Asistente: http://localhost:3000/a/EVT123?z=A

- Desde dispositivos en la misma red (con modo dev:lan):
  - Admin: http://<IP_LAN>:3000/admin/EVT123
  - Asistente: http://<IP_LAN>:3000/a/EVT123?z=A

> **Nota:** En la página de admin, encontrarás un botón "Abrir asistentes de prueba" que abrirá pestañas para simular asistentes de las zonas A, B y C.

## Pruebas unitarias
- Pruebas unitarias con Vitest + JSDOM
- Pruebas del módulo de análisis de audio (lib/audio-offline.ts)
- Pruebas de componentes React
- Ejecutar pruebas: `pnpm test`
- Ejecutar pruebas con watch: `pnpm test:watch`
- Cobertura de código: `pnpm coverage`

## Ejemplo de preset
```json
{ "kind": "SOLID", "color": "#FF0000", "name": "Rojo sólido" }
```
