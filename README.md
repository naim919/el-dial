# El Dial

Juego musical por equipos para proyectar en la tele: suena una canción y hay que colocarla en su año.

**Para jugar:** https://naim919.github.io/el-dial/ (o abre `index.html` con doble clic). Pulsa F para pantalla completa.

Abre la página en el ordenador conectado a la tele, pulsa «Crear partida» y escanead el QR con los móviles. También se
puede jugar solo con el ordenador.

También se puede jugar **a distancia**: cada persona en su móvil, todos en la misma partida y en directo, con una invitación
por enlace. La partida la lleva el móvil de quien la crea (`juego.js` corre ahí sin verse).

- `index.html` y `juego.js`: la pantalla de la tele, donde vive la partida.
- `movil.html`: el mando de cada móvil. No hay base de datos ni cuentas.
- `red.js`: la conexión entre móviles y tele, por mensajeros públicos de internet (MQTT). Si fallan, prueba la directa (PeerJS).
- `lib/`: PeerJS y qrcode-generator, ambos con licencia MIT.
- `canciones.js`: las canciones, con su año y la dirección del fragmento de 30 segundos de Apple.
- `fuente/canciones.txt`: la lista a mano (`año|artista|título`). Para añadir canciones, escribe ahí la línea y ejecuta
  `cd fuente && node buscar.mjs && node montar.mjs`.

Hay dos juegos, que se eligen al crear la partida:

- **Ordena por años**: cada uno coloca la canción entre las suyas. Se puede jugar con o sin pilas (cambiar o robar canción).
- **Adivina la canción**: el primero que pulsa escribe el título; si acierta, un punto. `titulos.js` decide si vale.

Los audios no están guardados aquí: se escuchan desde el servicio público de Apple.
