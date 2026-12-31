# El Dial

Juego musical por equipos para proyectar en la tele: suena una canción y hay que colocarla en su año.

**Para jugar:** https://naim919.github.io/el-dial/ (o abre `index.html` con doble clic). Pulsa F para pantalla completa.

Abre la página en el ordenador conectado a la tele, pulsa «Crear partida» y escanead el QR con los móviles. También se
puede jugar solo con el ordenador.

- `index.html` y `juego.js`: la pantalla de la tele, donde vive la partida.
- `movil.html`: el mando de cada móvil. Se conecta directamente con la tele (PeerJS); no hay base de datos ni cuentas.
- `lib/`: PeerJS y qrcode-generator, ambos con licencia MIT.
- `canciones.js`: las canciones, con su año y la dirección del fragmento de 30 segundos de Apple.
- `fuente/canciones.txt`: la lista a mano (`año|artista|título`). Para añadir canciones, escribe ahí la línea y ejecuta
  `cd fuente && node buscar.mjs && node montar.mjs`.

Los audios no están guardados aquí: se escuchan desde el servicio público de Apple.
