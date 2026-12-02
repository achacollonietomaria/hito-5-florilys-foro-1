# Florilys

SPA para una florería, construida con React 19 y Vite. La interfaz y el contenido están en español; los productos e imágenes se sirven localmente.

## Enlaces

- Repositorio: https://github.com/achacollonietomaria/HITO4-FLORILYS_SUPABASE/tree/hito5-florylis
- Sitio publicado: https://marvelous-pika-cdf402.netlify.app/

## Ejecutar

Requiere Node.js y npm:

```sh
npm install
npm run dev
```

Para validar la compilación y el estilo:

```sh
npm run build
npm run lint
npm test
```

## Publicar en Netlify

Configura el sitio con estos valores:

- Comando de build: `npm run build`
- Directorio de publicación: `dist`
- Directorio base: vacío
- Variables de entorno del sitio: `VITE_SUPABASE_URL` y
  `VITE_SUPABASE_PUBLISHABLE_KEY`, correspondientes al proyecto de Supabase.
  Configúralas en Netlify y vuelve a desplegar; no uses claves `secret` ni
  `service_role` en el navegador.

El archivo `public/_redirects` se copia durante el build y redirige las rutas
de la SPA a `index.html`, para que las rutas internas funcionen también al
abrirlas directamente.

## Estructura de la SPA

- `src/main.jsx`: monta React en `#root`.
- `src/AppRoot.jsx`: coordina rutas con History API, estado compartido del carrito y pedido.
- `src/pages/`: vistas de inicio, catálogo, detalle, carrito, contacto y nosotros.
- `src/components/`: piezas reutilizables de presentación, navegación y catálogo.
- `src/data/products.js`: catálogo local de productos.
- `src/legacy.css` y `src/florilys.css`: estilos de la interfaz actual.

Las rutas principales son `/`, `/productos`, `/detalle?id=amanecer`, `/carrito`, `/nosotros` y `/contacto`. La navegación interna actualiza la URL sin recargar la SPA.

## Decisión técnica: persistir el carrito en `localStorage`

**Escenario anterior:** si el carrito existiera solo en el estado en memoria de React, navegar dentro de la SPA lo conservaría, pero recargar la página o cerrar y volver a abrir la pestaña lo vaciaría.

**Alternativa elegida y aplicada:** `AppRoot` conserva el carrito en estado compartido y lo inicializa desde la clave `florilys_cart` de `localStorage`. Cada cambio del carrito se guarda de nuevo. El catálogo local es la única fuente de precios y datos del producto; las líneas persistidas se reconstruyen con una lista blanca y se validan al cargar, sin impedir que la SPA se renderice. La persistencia sigue limitada a este navegador y no sincroniza dispositivos.

**Razón:** el estado compartido mantiene sincronizados el contador del encabezado y la vista del carrito; `localStorage` permite continuar el pedido tras una recarga en el mismo navegador, sin añadir dependencias ni un servicio externo. La persistencia es local al navegador y no sincroniza dispositivos.

**Verificación realizada:** `npm test`, `npm run build` y `npm run lint` validan el saneamiento y la aplicación. En el navegador se comprobó la persistencia tras recargar, la recuperación de JSON no válido y `null`, y que cantidades/precios manipulados no se usan como autoridad. Los datos se almacenan en `florilys_cart` y `florilys_checkout`; las operaciones de lectura y escritura toleran errores del almacenamiento.

**Prueba adicional propuesta:** guardar una línea con fecha de entrega igual a hoy, volver a abrir el sitio después de medianoche y comprobar que la línea se descarte y aparezca el aviso de actualización.

## Evidencia

La captura siguiente muestra el carrito con un producto después de recargar la página:

![Carrito persistido tras recargar la SPA](./evidencia-carrito.png)

## Mejora de accesibilidad: saltar al contenido principal

**Antes:** para llegar con el teclado al contenido de una página, había que avanzar elemento por elemento desde el inicio y recorrer la cabecera compartida.

**Cambio aplicado:** se agregó al inicio de la SPA el enlace «Saltar al contenido principal». Permanece oculto durante el uso normal y aparece al recibir el foco del teclado. El componente reutilizable `Main` proporciona a todas las páginas el destino común, enfocable y con el identificador `main-content`.

**Decisión:** un enlace de salto mejora la navegación por teclado y lectores de pantalla con un cambio pequeño, sin duplicar controles por página ni alterar el diseño visual existente.

**Verificación:** ejecutar `npm run build` y `npm run lint`. En el navegador, cargar cualquiera de las rutas, presionar `Tab` para revelar el enlace y `Enter` para saltar al contenido. Comprobar que el foco llega al contenido principal y que la página conserva su presentación normal al no usar el teclado.

**Evidencia para la actividad:** tomar una captura con el enlace visible tras presionar `Tab` y otra después de activarlo, mostrando el contenido principal de una página.
