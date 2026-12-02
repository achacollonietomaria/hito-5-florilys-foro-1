# Integración Supabase desde ER/CRUD

## Progreso

- [x] Revisar el proyecto y validar el PDF. Proyecto React/Vite y PDF de 12
  páginas inspeccionados; revisión visual de pp. 4–6.
- [x] Documentar el modelo y su correspondencia con la aplicación. Evidencia:
  [`ANALISIS.md`](./ANALISIS.md).
- [x] Crear o identificar el proyecto remoto y enlazarlo mediante CLI. Se
  reutilizó `eavbhfjtulosusngihhp` (`production`); no se creó otro proyecto.
- [x] Crear, aplicar y verificar migraciones y permisos básicos. Migraciones
  `20261120120000`, `20261120130000` y `20261120140000` aplicadas y registradas;
  RLS/grants mínimos verificados y escritura anónima al catálogo denegada.
- [x] Verificar acceso administrativo positivo desde `/admin`. El usuario
  confirmó que carga el panel, ve productos/pedidos y pudo crear, editar y
  eliminar un producto.
- [x] Configurar el SDK y las variables de entorno. Cliente Vite, Auth anónimo
  y variables locales activos; `.env.local` está ignorado.
- [ ] Integrar y comprobar cada operación CRUD requerida. Carrito CRUD completo;
  las operaciones de catálogo y pedidos se detallan abajo.
- [ ] Verificar persistencia, permisos y funcionamiento del proyecto. Catálogo
  y carrito funcionan; persistencia del carrito tras recargar, aislamiento entre
  dos sesiones anónimas y rechazo seguro por inventario desconocido comprobados.
  El pedido aparece para el propietario tras recargar y el usuario confirmó que
  también aparece en el panel. Falta confirmar visualmente el nuevo diseño de
  las líneas del pedido.
- [x] Documentar la ejecución y los pendientes. Evidencia: este archivo,
  [`ANALISIS.md`](./ANALISIS.md),
  [`INFORME-MODELO-CRUD.md`](./INFORME-MODELO-CRUD.md) y
  [`SUPABASE_SETUP.md`](../../SUPABASE_SETUP.md).

## Operaciones CRUD requeridas por el PDF

`[x]` indica comprobación funcional; una interfaz implementada sin sesión
autorizada para probarla sigue como `[ ]`.

### Catálogo de Productos

- [x] Crear — Administrador. Operación realizada y confirmada por el usuario
  desde el panel autorizado.
- [x] Leer — Todos. Catálogo Cloud con 8 productos; lectura pública comprobada
  en la aplicación y con una sesión anónima.
- [x] Actualizar — Administrador. Operación realizada y confirmada por el
  usuario desde el panel autorizado.
- [x] Eliminar — Administrador. Operación realizada y confirmada por el
  usuario; las FK siguen protegiendo productos referenciados por carritos o
  pedidos.

### Precio y Stock (atributos de Producto)

- [ ] Crear — Administrador. Campo disponible en el formulario administrativo;
  no se registró inventario inventado.
- [x] Leer — Todos. Precio cargado desde Cloud; stock desconocido se muestra
  como “Disponibilidad por confirmar”.
- [ ] Actualizar — Administrador / Sistema. Hay productos con `updated_at`
  posterior a su creación y tres con stock registrado; falta confirmar desde la
  interfaz que los cambios fueron guardados por la cuenta autorizada.
- [ ] Eliminar — Administrador. Forma parte del borrado de Producto y conserva
  la restricción de historial.

### Carrito de Compras / CarritoItem

- [x] Crear — Cliente / Anónimo. RPC remoto desde el flujo de tienda.
- [x] Leer — Propietario de la sesión. Lectura desde Cloud; otra sesión
  anónima no puede ver el ítem.
- [x] Actualizar — Cliente / Anónimo. Cantidad cambiada desde el carrito y
  verificada en Cloud.
- [x] Eliminar — Cliente / Anónimo. Eliminación remota comprobada; se limpiaron
  los registros de prueba.

### Datos de Pedido

- [x] Crear — Cliente. RPC atómico implementado con validación de datos,
  precio/totales calculados en servidor y decremento de stock. En la base hay
  1 pedido `draft` con 2 líneas; se verificó que el total de líneas coincide
  con el subtotal y el total coincide con subtotal + delivery.
- [x] Leer — Propietario. Tras volver a abrir `/pedidos` en el mismo perfil de
  Chrome, el pedido y sus 2 líneas aparecieron desde Supabase.
- [x] Leer — Administrador. El usuario confirmó que el pedido aparece en el
  panel autorizado.
- [ ] Actualizar — Cliente (Borrador). Edición limitada a campos de entrega y
  contacto; existe un pedido `draft`, pero falta probar la actualización desde
  la sesión propietaria.
- [ ] Eliminar — Administrador. Interfaz implementada; falta sesión
  administradora. El pedido existente se conserva y no se borrará sin
  autorización explícita.

## Estado remoto, pruebas y siguiente acción

- Corrección de la interfaz administrativa: al pulsar **Editar** ahora se
  desplaza el formulario a la vista; las categorías `NULL` se normalizan para
  permitir guardar y los errores de conversión se muestran como aviso.
  `npm.cmd run lint`, `npm.cmd test` (9 pruebas) y `npm.cmd run build` pasan.
  Esto verifica la interfaz compilada, no sustituye la prueba CRUD con la cuenta
  administradora autorizada.
- Auth anónimo habilitado mediante `supabase config push`; `config diff --remote`
  quedó sin diferencias no intencionadas.
- Migraciones aplicadas: `20261120120000_storefront_schema.sql`,
  `20261120130000_grant_storefront_access.sql` y
  `20261120140000_enforce_cart_line_limit.sql`. Las dos últimas corrigen los
  grants mínimos y refuerzan el límite de líneas en servidor; el historial
  remoto coincide.
- Último conteo remoto de solo lectura, previo a la prueba manual del panel:
  `products`: 8 filas (3 con stock
  confirmado); `cart_items`: 0; `orders`: 1; `order_items`: 2. No se leyeron
  datos personales ni se modificaron registros durante esa consulta. RLS está
  habilitado en las cuatro tablas.
- Dos sesiones anónimas verificaron creación, lectura, actualización, aislamiento
  y denegación de escritura al catálogo. La aplicación también verificó el CRUD
  del carrito y su persistencia después de cargar de nuevo.
- `npm.cmd run lint`, `npm.cmd test` (9 pruebas) y `npm.cmd run build` pasan.
  No se instaló ni usó Docker.
- Tres productos tienen stock confirmado y cinco conservan `NULL`. No se
  aceptarán pedidos con productos sin disponibilidad confirmada.

**Siguiente acción para retomar:** con la sesión autorizada, abrir `/admin` y
volver a `/pedidos` para confirmar visualmente la nueva presentación de cada
línea (imagen, tipo, nombre, precio y detalles del pedido). Falta probar guardar
una edición del borrador y eliminar un pedido. No compartir contraseñas ni
guardar credenciales en el repositorio. Cinco productos aún tienen stock NULL.
No repetir `supabase init`, `link` ni la creación de tablas; no borrar el pedido
existente.
