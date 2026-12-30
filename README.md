# El Dial

Juego musical por equipos para proyectar en la tele: suena una canción y hay que colocarla en su año.

**Para jugar:** https://naim919.github.io/el-dial/ (o abre `index.html` con doble clic). Pulsa F para pantalla completa.

- `index.html`: el juego.
- `canciones.js`: las canciones, con su año y la dirección del fragmento de 30 segundos de Apple.
- `fuente/canciones.txt`: la lista a mano (`año|artista|título`). Para añadir canciones, escribe ahí la línea y ejecuta
  `cd fuente && node buscar.mjs && node montar.mjs`.

Los audios no están guardados aquí: se escuchan desde el servicio público de Apple.
