# Última Tirada

Juego web en español para 2 a 10 jugadores. En modo por parejas se necesitan de 4 a 10 personas en número par. El enlace de sala usa el parámetro `?s=CODIGO`. El anfitrión puede ordenar a los jugadores antes de empezar. Las prácticas con bots son independientes del ranking.

## Desarrollo

Con Node 24, ejecuta `npm ci`, `npm test` y `npm run dev`. El servidor de desarrollo escucha en http://127.0.0.1:3011 y usa un almacén en memoria desechable. Abre perfiles de navegador diferentes para simular varios usuarios.

## Infraestructura

- Vercel ejecuta `npm run build` y sirve `public`. La función `api/room.js` usa las variables privadas SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY y ROOM_SECRET.
- En la instancia existente, `schema.sql` corresponde a la instalación anterior. Se conserva el RPC room_sync y se aplica solo `migration.sql`. Para una base vacía se instala primero schema.sql sustituyendo el marcador por SHA-256 de un secreto aleatorio de servidor. Nunca subas la huella real o el secreto al repositorio.
- El esquema dice_private guarda credenciales scrypt con sal, sesiones de 30 días y contadores. El navegador recibe una cookie HttpOnly. No hay recuperación por correo. Las salas nuevas usan el prefijo D- y el período de caducidad heredado de siete días de inactividad.
- Cada petición valida la sesión y el estado de la ronda. La versión de la sala evita sobreescrituras. La sentencia que finaliza la partida suma las estadísticas en la misma transacción. Las victorias incluyen las obtenidas en pareja. El ranking de puntos cuenta los puntos guardados, sin descontar las compras.
- El motor determina los valores con randomInt en el servidor. El cliente simula la caída y las colisiones de los dados con cannon-es, orienta las caras para que coincidan con la tirada y presenta los dados con Three.js. Si WebGL no está disponible, hay controles de texto. El arte de portada se crea con Blender a partir de art/dice.py y se exporta a WebP.
- Los relojes se comprueban en el servidor cuando llega una petición. Mientras la sala está abierta en primer plano, el navegador consulta el estado cada 1,25 segundos. Si todos se van, no hay un proceso en segundo plano jugando rondas completas en su ausencia.

## Reglas

La tabla de Farkle utilizada se puede consultar en Reglas. El juego usa tres unos por 300 puntos. Se suman únicamente combinaciones de una misma tirada. En cada ronda aparecen dos combinaciones de 2, 3 o 4 caras distintas. Cada combinación se consigue con un único lanzamiento. Al acabar sus tiradas, cada jugador puede elegir de inmediato sin esperar a los demás. Si el premio por liderar desbloquea una opción adicional, dispone de tiempo para decidir al cierre de las tiradas.

El anfitrión puede cambiar los ajustes al crear la sala o antes de empezar. La práctica incluye las mismas opciones y la revancha conserva la configuración.

| Ajuste | Inicial | Rango |
| --- | --- | --- |
| Vida inicial y máxima | 100 | 25–500 |
| Daño base | 24 | 10–100 |
| Lanzar | 30 s | 5–120 s |
| Elegir dados | 20 s | 5–120 s |
| Decidir cada acción | 20 s | 5–120 s |
| Resumen | 6 s | 3–30 s |

La tormenta está activa de forma predeterminada y comienza en la ronda 6. La opción de comprar y atacar en una misma ronda está desactivada de forma predeterminada. Si se activa, cada jugador puede reservar una compra y un ataque en cualquier orden, siempre que tenga permisos y saldo. Al vencer el reloj conserva las decisiones ya tomadas. Las compras se aplican antes de los ataques, que se resuelven simultáneamente.
