# Análisis ER/CRUD e integración Supabase

> Entregable del modelo, matriz CRUD, regla prioritaria y riesgo:
> [`INFORME-MODELO-CRUD.md`](./INFORME-MODELO-CRUD.md).

## Fuente y lectura

Fuente: [Análisis Técnico y Seguridad Web — ER/CRUD](<../../Análisis Técnico y Seguridad Web  ER_CRUD.pdf>), 12 páginas. Se extrajo el texto y se revisaron visualmente el cuadro de atributos (p. 4), el diagrama ER (p. 5) y la matriz CRUD (p. 6). No fue necesario convertir el documento completo ni crear imágenes.

| Página | Contenido relevante de la fuente |
|---|---|
| 1 | Informe de arquitectura, entidades, operaciones CRUD y seguridad web. |
| 2 | SPA e-commerce con catálogo, carrito y simulación de pago; inicialmente sin backend ni BD. |
| 3 | Producto: id, nombre, precio, stock, categoría, imagen y destacado. |
| 4 | Tipos: id `string / number`, nombre `name / title`; categoría, stock e imagen opcionales. |
| 5 | Producto se relaciona con `0..*` `CarritoItem`; campos `id`, `producto`, `cantidad`, `subtotal`. |
| 6 | Matriz CRUD con Administrador, Todos, Cliente/Anónimo, Propietario, Cliente y Sistema. |
| 7 | El proyecto original usa mocks, estado local y `localStorage`; no tiene persistencia centralizada. |
| 8–10 | Precio, stock, subtotal y total deben ser autoritativos del servidor. |
| 11–12 | Middleware Express/JWT es ejemplo conceptual; se recomienda una API autoritativa. |

## Modelo implementado y decisiones

El PDF no define un modelo completo de Pedido ni identidades. Se incorporaron
solo las tablas necesarias para los flujos existentes, con las decisiones
confirmadas por el usuario: carrito/pedidos con sesión anónima Supabase Auth;
administración exclusiva para el UID fijo indicado; ningún usuario puede
autoconcederse privilegios desde registro, `user_metadata` o UI.
El usuario confirmó que los datos del catálogo que ya aparecen en el código son
reales; se copiaron sin cambios. El código no contiene cantidades de stock.

### `public.products`

| Columna | Tipo/clave | Null/default/restricción |
|---|---|---|
| `id` | `text`, PK | NOT NULL, 1–80 caracteres; conserva los IDs string existentes. |
| `name` | `text` | NOT NULL, 1–120 caracteres. |
| `type` | `text` | NOT NULL; conserva la categoría descriptiva actual del proyecto. |
| `category` | `text` | NULL; no se inventó un valor distinto del `type`. |
| `price` | `numeric(10,2)` | NOT NULL, `>= 0`. |
| `stock` | `integer` | NULL o `>= 0`; `NULL` significa no informado, no cero. |
| `color` | `text` | NOT NULL, 1–40 caracteres. |
| `image` | `text` | NOT NULL; conserva las rutas locales de imágenes existentes. |
| `description` | `text` | NOT NULL, default `''`. |
| `tags` | `text[]` | NOT NULL, default `{}`. |
| `featured` | `boolean` | NOT NULL, default `false`; los cuatro destacados corresponden a la selección de la página de inicio existente. |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL, `now()`; `updated_at` se actualiza con trigger. |

`ON DELETE RESTRICT` protege productos asociados a carritos o líneas de pedido.
Los ocho registros iniciales son una semilla idempotente (`ON CONFLICT DO
NOTHING`) derivada del catálogo existente. No se asignó stock ficticio.

### `public.cart_items`

- `id uuid` PK, default `gen_random_uuid()`.
- `user_id uuid` NOT NULL, default `auth.uid()`, FK a `auth.users(id) ON DELETE
  CASCADE`.
- `product_id text` NOT NULL, FK a Producto `ON DELETE RESTRICT`.
- `quantity integer` NOT NULL, entre 1 y 10; `delivery_date date`; `time_slot`
  restringido a `mañana`/`tarde`; `dedication text` default `''`, máximo 150.
- Unicidad por propietario/producto/fecha/horario; no persiste subtotal. El
  servidor calcula importes usando el catálogo vigente.
- Límite de 20 líneas aplicado también en el RPC, además del control de UI.
- RPCs serializan modificaciones por usuario. RLS solo permite al dueño leer
  sus ítems; las modificaciones del cliente pasan por esas funciones.

### `public.orders` y `public.order_items`

El formulario actual ya solicita nombre, correo, teléfono, método de entrega,
método de pago, dirección y dedicatoria; antes no los enviaba ni persistía.
`orders` guarda esos campos con `user_id`, `status='draft'`, subtotal, tarifa de
entrega y total. La tarifa mantiene el valor actual de la aplicación (Bs. 20;
retiro Bs. 0). `order_items` conserva nombre y precio unitario como snapshot,
cantidad, fecha, horario, dedicatoria y total de línea generado.

`create_order_from_cart` es una operación atómica: valida sesión y datos,
bloquea el carrito y productos, verifica stock confirmado/disponible, calcula
precios y total desde `products`, crea pedido y líneas, decrementa stock y
vacía el carrito. Una falla revierte la transacción. No hay `INSERT` directo en
pedidos. El cliente solo puede actualizar columnas de contacto/entrega mientras
el pedido siga en borrador; no puede cambiar total ni estado.

## Acceso y permisos

- Catálogo: lectura para `anon` y `authenticated`; escritura RLS solo si
  `auth.uid() = 67bcb45e-69d5-4053-95c9-7fc6a67c4c01`.
- Carrito: usuario anónimo autenticado (rol `authenticated`) crea/lee/actualiza/
  elimina exclusivamente su carrito. Otra sesión anónima no puede leer ni
  actualizar sus ítems.
- Pedidos: propietario y UID administrador pueden leer; el propietario puede
  actualizar datos permitidos solo en `draft`; solo administrador puede borrar.
  Las líneas siguen el acceso del pedido.
- No existe una interfaz de registro administrativo. La ruta `/admin` admite
  inicio de sesión por contraseña, pero vuelve a comprobar el UID fijo y RLS
  permanece como autoridad final.
- Se confirmó por una consulta booleana (sin recuperar ni mostrar correo) que
  el UID autorizado existe como usuario no anónimo y tiene email/contraseña
  configurados. El usuario confirmó que el panel carga, muestra productos y
  pedidos, y permite crear, editar y eliminar productos; no se incluyeron
  credenciales ni datos de cuenta.
- Los productos con stock NULL o insuficiente bloquean la creación del pedido
  con un mensaje explícito. El inventario debe mantenerse actualizado antes de
  aceptar ventas.

## Correspondencia PDF → aplicación → comprobación

| Página | Entidad/operación | Flujo/archivo | Verificación |
|---|---|---|---|
| 3–6 | Producto / Leer | `src/services/store.js`, `src/AppRoot.jsx`, `src/pages/ProductsPage.jsx`, `src/pages/ProductDetailPage.jsx`, `src/pages/HomePage.jsx` | 8 productos Cloud leídos en la SPA; acceso público probado. |
| 6 | Producto / Crear, actualizar, eliminar | `src/pages/AdminPage.jsx` | El usuario confirmó que probó las tres operaciones desde el panel autorizado. RLS negó escritura a otro usuario anónimo. |
| 6 | Precio y stock / leer | Catálogo y detalle de producto | Precios Cloud visibles; stock NULL se muestra como pendiente de confirmación. |
| 6, 8 | Precio y stock / escribir | Formulario de `/admin` | Implementado; falta prueba con administrador y cantidades reales. |
| 5–7 | CarritoItem / CRUD | `src/AppRoot.jsx`, `src/pages/CartPage.jsx`, `src/services/store.js` | Crear, leer, actualizar, borrar; persistencia tras recargar e aislamiento entre dos sesiones anónimas comprobados. Registros de prueba eliminados. |
| 6, 9–10 | Pedido / crear, total autoritativo | `src/pages/CartPage.jsx`, RPC `create_order_from_cart` | Un pedido draft con 2 líneas está persistido. La suma de líneas coincide con el subtotal y el total coincide con subtotal + delivery. |
| 6 | Pedido / leer, actualizar borrador | `src/pages/MyOrdersPage.jsx` | La lectura del pedido tras reabrir `/pedidos` y desde el panel fue confirmada; guardar una edición del borrador sigue sin probarse. |
| 6 | Pedido / eliminar por administrador | `src/pages/AdminPage.jsx` | UI y RLS implementadas; falta probar el borrado de un pedido. |
| — | Contacto | `src/pages/ContactPage.jsx` | Formulario simulado, fuera de la matriz CRUD del PDF. |

## Estado remoto y evidencia

- Proyecto enlazado existente: `eavbhfjtulosusngihhp`, entorno `production`;
  no se creó otro proyecto.
- Auth anónimo habilitado mediante `supabase config push`. Antes de publicar,
  `supabase config diff --remote` mostró solo esa propiedad; después no mostró
  diferencias.
- Migraciones aplicadas y confirmadas en `supabase migration list --remote`:
  `20261120120000_storefront_schema.sql` y
  `20261120130000_grant_storefront_access.sql` y
  `20261120140000_enforce_cart_line_limit.sql`. La segunda corrigió el orden de
  grants descubierto por una consulta de privilegios; la tercera impone el
  máximo de 20 líneas en servidor. No modifican datos.
- Última verificación remota en modo solo lectura, anterior a la prueba manual
  del panel: RLS activado en las cuatro
  tablas; 8 productos (3 con stock confirmado), 0 líneas de carrito, 1 pedido
  draft y 2 líneas de pedido. La consulta de conteos no leyó datos personales
  ni modificó registros; la comprobación visual en `/pedidos` confirmó que el
  propietario ve el pedido tras volver a abrir la ruta, sin transcribir datos
  personales. Permisos confirmados: sin lectura anónima de pedidos, sin
  inserción directa de pedidos ni cambio de estado; escritura de producto
  denegada a una sesión anónima distinta del administrador.
- `npm.cmd run lint`, `npm.cmd test` (9 pruebas) y `npm.cmd run build` pasan.
  Se usó `supabase db query --remote --read-only` para inspección, sin Docker.

## Pendientes indispensables

1. Recargar `/pedidos` y confirmar visualmente el formato actualizado de los
   artículos. La implementación ahora asocia cada imagen de catálogo con su
   línea y ordena los textos como en la ficha del producto.
2. Probar el guardado de cambios en un borrador desde la sesión propietaria.
   La lectura en `/pedidos` y desde el panel administrativo fue confirmada.
3. Probar el borrado de un pedido solo si se autoriza; no se borró ninguno.
4. Mantener stock real en los productos que se ofrecerán; cinco productos aún
   tienen stock NULL y el checkout debe seguir rechazándolos.
5. Repetir `supabase migration list --remote` después de futuras migraciones;
   no usar `supabase db dump` (esa ruta requiere Docker en este entorno).
