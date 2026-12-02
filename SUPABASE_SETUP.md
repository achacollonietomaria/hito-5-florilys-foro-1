# Configuración e integración Supabase

## Entorno y herramientas

- Sistema: Windows x64.
- Aplicación: React 19, Vite, JavaScript y npm.
- Node.js `v24.19.0`; npm `11.17.0`.
- Supabase CLI `3.2.0`, como dependencia de desarrollo local `supabase`.
- SDK de aplicación: `@supabase/supabase-js`.
- No se instaló ni utilizó Docker.

Comandos en PowerShell:

```powershell
npm.cmd install
npx.cmd supabase --version
npx.cmd supabase projects list
npm.cmd run dev
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

## Proyecto y Auth Cloud

- `supabase init` completado y proyecto actual enlazado:
  `eavbhfjtulosusngihhp` (`production`, región `us-west-2`).
- CLI autenticada; no se creó un proyecto remoto duplicado.
- Supabase Auth anónimo está habilitado para asociar carritos y pedidos a una
  sesión de navegador. La configuración se publicó después de verificar que el
  único cambio era `auth.enable_anonymous_sign_ins`; `supabase config diff
  --remote` quedó sin diferencias.
- La cuenta de administración solo se autoriza por UID
  `67bcb45e-69d5-4053-95c9-7fc6a67c4c01` en RLS. No se debe asignar este acceso
  con `user_metadata`, formularios de registro o flags del cliente.
- Se confirmó que ese UID corresponde a un usuario Auth no anónimo con email y
  contraseña configurados; esos valores no se recuperaron ni mostraron.
- La interfaz administrativa está en `/admin`. Inicia sesión con la cuenta ya
  autorizada; no compartas su contraseña por chat ni la guardes en `.env`.

## Variables de entorno

Vite utiliza:

- `VITE_SUPABASE_URL`: URL Cloud del proyecto vinculado.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: clave pública publishable del mismo proyecto.

`.env.local` contiene los valores reales y está ignorado por Git. `.env.example`
solo contiene marcadores. Las claves `secret` y `service_role` no pertenecen al
navegador ni al repositorio.

En Netlify, define esas dos variables en la configuración del sitio para el
contexto de publicación y vuelve a desplegar. Si faltan, la tienda muestra un
mensaje de configuración en vez de quedarse en blanco.

El cliente centralizado está en `src/lib/supabase.js`; las consultas/Auth están
en `src/services/store.js`.

## Base de datos y permisos

Migraciones remotas aplicadas:

1. `supabase/migrations/20261120120000_storefront_schema.sql` — catálogo,
   carrito, pedidos, líneas, funciones transaccionales, RLS y semilla de ocho
   productos.
2. `supabase/migrations/20261120130000_grant_storefront_access.sql` — grants
   mínimos para Data API/RPC tras verificar el orden de permisos.
3. `supabase/migrations/20261120140000_enforce_cart_line_limit.sql` — refuerza
   en servidor el máximo de 20 líneas del carrito.

Se confirmó el historial remoto, RLS en las cuatro tablas, políticas, permisos
por tabla/columna y conteos de filas. Las políticas del catálogo autorizan
escritura solo al UID administrativo fijo; pedidos no permiten inserción
directa ni al cliente cambiar su estado; pedidos y carrito se aíslan por
propietario.

El catálogo tiene actualmente 3 productos con stock confirmado y 5 con
`stock = NULL`, verificado mediante conteo remoto. La función de pedido bloquea
filas, calcula el precio y total en servidor, descuenta stock, crea snapshots y
vacía el carrito en una transacción; rechaza artículos sin stock confirmado o
suficiente.

Consulta el análisis y las pruebas detalladas en
[`docs/supabase-integration/ANALISIS.md`](./docs/supabase-integration/ANALISIS.md)
y el estado por operación en
[`docs/supabase-integration/CHECKLIST.md`](./docs/supabase-integration/CHECKLIST.md).
El modelo y la matriz CRUD están en
[`docs/supabase-integration/INFORME-MODELO-CRUD.md`](./docs/supabase-integration/INFORME-MODELO-CRUD.md).

## Archivos de integración

- `supabase/config.toml` — configuración alineada al remoto; Auth anónimo
  habilitado.
- `supabase/migrations/` — esquema, funciones, RLS, permisos y semilla.
- `src/lib/supabase.js` — cliente centralizado.
- `src/services/store.js` — Auth, catálogo, carrito y pedidos.
- `src/AppRoot.jsx` — sesión anónima y carga de datos Cloud.
- `src/pages/CartPage.jsx` — carrito remoto y checkout.
- `src/pages/AdminPage.jsx` — administración protegida de catálogo/inventario y
  borrado de pedidos.
- `src/pages/MyOrdersPage.jsx` — lectura y edición de borradores del propietario.
- `src/pages/ProductsPage.jsx`, `src/pages/ProductDetailPage.jsx`,
  `src/pages/HomePage.jsx` y `src/components/catalog/ProductCard.jsx` — catálogo
  Cloud.
- `.env.example`, `.gitignore`, `docs/supabase-integration/ANALISIS.md` y
  `docs/supabase-integration/CHECKLIST.md` y
  `docs/supabase-integration/INFORME-MODELO-CRUD.md`.

## Verificaciones y tareas pendientes

Verificado:

- `npm.cmd run lint`, `npm.cmd test` (9 pruebas) y `npm.cmd run build`.
- Lectura de catálogo, CRUD del carrito desde la SPA, persistencia tras
  recargar, aislamiento entre dos sesiones anónimas y rechazo de escritura de
  catálogo por sesión no administradora.
- El servidor rechaza pedidos cuando no hay stock confirmado y conserva el
  carrito para artículos sin stock confirmado o suficiente. Actualmente existe
  1 pedido en borrador con 2 líneas; los subtotales de líneas y el total del
  pedido coinciden con la base de datos.
- Las tres migraciones locales coinciden con las aplicadas en remoto; no hay
  diferencias de configuración.
- Último conteo remoto de solo lectura, anterior a las pruebas manuales del
  panel: 8 productos (3 con
  stock confirmado), 0 líneas de carrito, 1 pedido y 2 líneas de pedido. No se
  leyeron datos personales ni se modificó ningún registro.
- La ruta local `/admin` responde HTTP 200. El usuario confirmó que el panel
  carga, muestra productos y pedidos, y permite crear, editar y eliminar
  productos.
- En Chrome, `/pedidos` mostró el pedido guardado y sus líneas al volver a abrir
  la ruta en el mismo perfil. No se guardaron cambios del formulario.
- Se ajustó la presentación de las líneas de pedido para mostrar imagen grande,
  tipo, nombre y precio como en el catálogo, seguidos de cantidad, fecha/hora,
  dedicatoria y subtotal. La compilación pasó; queda confirmar el resultado
  visual en el navegador.

Pendiente: confirmar visualmente el nuevo formato en `/pedidos`, probar guardar
una edición del borrador y probar el borrado de un pedido. No envíes
contraseñas por chat.

Para inspeccionar cambios antes de migrar:

```powershell
npx.cmd supabase migration list --remote
npx.cmd supabase db push --dry-run --remote
npx.cmd supabase db push --remote
npx.cmd supabase migration list --remote
npx.cmd supabase config diff --remote
```
