# Resuelve · Cuba en juego

Juego de cartas en español. Cada participante usa su propio navegador. El anfitrión elige personaje, modalidad y meta, comparte el enlace y pulsa **Empezar partida**. Se admiten entre 2 y 12 jugadores individuales o dos equipos de dos. Para jugar por turnos en una pantalla abre `/local.html`.

## Arquitectura

- `public/game.js` comparte las reglas del HTML original entre el navegador local y el servidor.
- `api/room.js` procesa peticiones JSON en Vercel. El motor solo entrega a cada jugador su vista. La clave aleatoria de cada navegador se guarda en localStorage y el servidor conserva su huella.
- Supabase almacena la partida con RLS y sin acceso directo para visitantes. La función SQL compara la versión antes de escribir. Las salas caducan a los siete días sin cambios y se eliminan al crear otra.
- La sincronización consulta cambios cada tres segundos en primer plano y cada quince en segundo plano. Si alguien pierde el almacenamiento del navegador no puede recuperar el asiento. Las partidas no tienen reemplazo automático de jugadores desconectados.

## Ejecución

Usa Node.js 22 o 24. No requiere dependencias. Ejecuta `node rooms.test.js` para probar sin conexión. Para jugar configura un archivo .env privado con SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY y ROOM_SECRET. Arranca con `node --env-file=.env dev.js` y abre http://localhost:3011 en dos perfiles distintos.

## Base de datos y despliegue

El proyecto Supabase resuelve ya tiene aplicada la migración. El ZIP y el repositorio excluyen secretos. Para instalar en otro proyecto genera ROOM_SECRET con `openssl rand -hex 32`, calcula su SHA-256 sin salto de línea y sustituye el marcador REEMPLAZAR_POR_SHA256_DE_ROOM_SECRET de schema.sql antes de aplicarlo. Si necesitas rotar la clave en una instalación existente, ejecuta únicamente la definición de room_sync con CREATE OR REPLACE FUNCTION y la nueva huella. Actualiza la variable solo en el servidor.

En Vercel importa la raíz con el ajuste Other, el directorio público public y las tres variables de servidor. Publica y comprueba la creación de una sala y la incorporación de un segundo jugador. No uses el prefijo de variables públicas para ROOM_SECRET. Antes de una difusión masiva conviene limitar la frecuencia de creación de salas y revisar las cuotas.
