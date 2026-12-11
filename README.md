# Sonata — MVP instalable (v1)

Aplicación web progresiva (PWA) diseñada para probarse en Android, iPhone y Chromebook.

## Qué funciona
- 8 lecciones secuenciales, 5 de principiante y 3 de nivel intermedio.
- Teclado en pantalla con sonido y validación de notas. El teclado del ordenador usa el nombre de la letra, como en el piano: C Do, D Re, E Mi, F Fa, G Sol, A La, B Si. Si el ejercicio espera esa misma letra en la octava aguda (Do5–Sol5), la letra sin mayúsculas toca la nota esperada; si no, suena la octava de Do4 a Si4. Mayús+letra fuerza la octava 5 (Do5–Sol5) y la tecla 8 es siempre Do agudo. La y Si solo existen en la octava grave, así que Mayús+A y Mayús+B no tocan otra nota.
- Micrófono como entrada principal: al empezar, Sonata pide permiso y escucha un piano acústico o digital para avanzar las lecciones. Si lo rechazas, siguen el teclado de la pantalla y el del ordenador. También hay Web MIDI con un piano compatible. Hace falta HTTPS.
- Resultado por precisión con 1, 2 o 3 estrellas, XP al completar por primera vez una lección.
- 4 canciones de práctica originales (2 gratuitas, 2 de nivel intermedio).
- 5 cofres de rarezas, desbloqueados al completar 1, 2, 4, 6 y 8 lecciones. Cada cofre se abre una sola vez. XP y monedas se guardan en el navegador.
- Progreso conservado con localStorage del dispositivo, también sin conexión y sin cuenta.
- Premium: 7,99 € al mes o 49,99 € al año. La prueba de 7 días es solo del plan anual.
- Cuenta por enlace de correo para la suscripción y para sincronizar el progreso entre dispositivos (tabla `user_progress` en Supabase con RLS: cada usuario solo lee y escribe su fila). Al iniciar sesión el progreso local se fusiona con el de la nube sin perder nada; sin cuenta todo sigue en este navegador. La sesión se renueva sola con el `refresh_token` de Supabase (una sola renovación a la vez, y sin cerrar sesión si no hay red). Solo un dispositivo puede tener la cuenta abierta: el último que inicia sesión se queda con ella (`active_device_id` en `user_progress`), el anterior se cierra solo, pierde Premium y ve un aviso.
- Manifest, iconos y service worker para instalación y funcionamiento básico sin conexión tras la primera carga.

## Lo que NO funciona aún
- Sincronización en tiempo real: el progreso se sube unos segundos después de cada cambio y se recupera al abrir la app. Borrar un perfil en un dispositivo no lo borra en los demás.
- Análisis profesional del ritmo, manos o calidad de interpretación.
- Detección de micrófono garantizada: está en fase **experimental** y depende del entorno, dispositivo y navegador.
- App Store o Google Play nativas: esta es una PWA, no una publicación en tiendas.

## Probar en un ordenador
Dentro de esta carpeta ejecuta `python -m http.server 8080`, y visita `http://localhost:8080`.

## Instalar en Android / Chromebook
1. Publica **todos los archivos de esta carpeta** en una URL HTTPS, preservando rutas y nombres (por ejemplo, GitHub Pages o Netlify).
2. Abre la URL en Chrome.
3. En el menú del navegador elige **Instalar aplicación** o **Añadir a pantalla de inicio**.

## Instalar en iPhone
1. Publica el proyecto en HTTPS y abre la URL en Safari.
2. Pulsa **Compartir** → **Añadir a pantalla de inicio** (en versiones recientes puede estar bajo **Más**).
3. Abre Sonata desde la pantalla de inicio.

## Pruebas básicas
1. Inicia la primera lección y toca las notas que se indican. Si tocas una nota distinta, debes recibir una corrección; si aciertas, avanza.
2. Termina la lección, comprueba estrellas y XP. La siguiente debe desbloquearse.
3. En Recompensas abre el cofre común. Comprueba que solo puede abrirse una vez.
4. Actualiza la página y comprueba que el progreso sigue guardado.
5. Abre un contenido intermedio: debe aparecer Premium a 7,99 € al mes o 49,99 € al año.
6. En Perfil, el enlace de acceso se envía al correo. Sin esa sesión no se inicia el cobro.
7. En un móvil prueba también orientación vertical, teclado táctil y, con HTTPS, permisos del micrófono.

## Archivo de prueba directa
`index.html` se puede abrir en algunos navegadores como archivo para ver la interfaz, pero para instalarse o funcionar offline necesita HTTP(s), normalmente **HTTPS** fuera de localhost.
