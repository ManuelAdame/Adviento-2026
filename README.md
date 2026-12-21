# Adviento 2026

Un calendario de Adviento web para compartir un detalle navideño con tu pareja. La experiencia comienza en una portada con una ventana invernal y un muérdago; al abrirla se muestra el calendario de 24 casillas, con desbloqueo progresivo y diseño adaptable a móvil y escritorio. Los primeros veintiún días incluyen un cuento y un juego distinto.

## Contenido

- [Características](#características)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Abrir en local](#abrir-en-local)
- [Publicar en Render](#publicar-en-render)
- [Tecnologías](#tecnologías)

## Características

- Calendario de 24 días con desbloqueo progresivo.
- Casillas en disposición de mosaico, con orden y tamaños variados.
- Desbloqueo diario automático y modo de prueba para preparar contenido.
- Progreso y casillas abiertas guardados en el navegador.
- Cuentos ilustrados y juegos interactivos para los primeros veintiún días.
- Diseño adaptable a pantallas pequeñas y grandes.
- No necesita backend, dependencias ni proceso de compilación.

## Estructura del proyecto

```text
.
├── public/
│   ├── content/
│   │   └── days/
│   │       ├── day-01.json  # Cuento y datos del juego del día 1
│   │       ├── day-02.json  # Cuento y datos del juego del día 2
│   │       ├── day-03.json  # Cuento y datos del juego del día 3
│   │       ├── day-04.json  # Cuento y datos del crucigrama del día 4
│   │       ├── day-05.json  # Cuento y datos del Wordle del día 5
│   │       ├── day-06.json  # Cuento y datos de Pointless del día 6
│   │       ├── day-07.json  # Cuento y datos de ¿Quién soy? del día 7
│   │       ├── day-08.json  # Cuento y datos del Logic Game del día 8
│   │       ├── day-09.json  # Cuento y datos del juego de logos del día 9
│   │       ├── day-10.json  # Cuento y datos de El exacto
│   │       ├── day-11.json  # Cuento y datos de Higher or Lower
│   │       ├── day-12.json  # Cuento y datos de Conecta los 5
│   │       ├── day-13.json  # Cuento y datos de Wavelength
│   │       ├── day-14.json  # Cuento y datos de Completa la cadena
│   │       ├── day-15.json  # Cuento y datos de La montaña
│   │       ├── day-16.json  # Cuento y datos de Aguanta o Cambia
│   │       ├── day-17.json  # Cuento y datos de El precio justo
│   │       ├── day-18.json  # Cuento y datos de Adivina el familiar
│   │       ├── day-19.json  # Cuento y datos del Ahorcado
│   │       ├── day-20.json  # Cuento y datos de Adivina quién se esconde
│   │       └── day-21.json  # Cuento y datos de Punto en Lápiz
│   ├── games/
│   │   ├── day-01.js        # Mecánica de los cinco vídeos
│   │   ├── day-02.js        # Juego de cuadrícula de sílabas
│   │   ├── day-03.js        # Juego de adivinar canciones
│   │   ├── day-04.js        # Juego del crucigrama
│   │   ├── day-05.js        # Wordle de cinco palabras
│   │   ├── day-06.js        # Juego Pointless
│   │   ├── day-07.js        # Juego ¿Quién soy?
│   │   ├── day-08.js        # Logic Game de 5 por 5
│   │   ├── day-09.js        # Juego de adivinar logos
│   │   ├── day-10.js        # Juego El exacto
│   │   ├── day-11.js        # Juego Higher or Lower
│   │   ├── day-12.js        # Juego Conecta los 5
│   │   ├── day-13.js        # Juego Wavelength
│   │   ├── day-14.js        # Juego Completa la cadena
│   │   ├── day-15.js        # Juego La montaña
│   │   ├── day-16.js        # Juego Aguanta o Cambia
│   │   ├── day-17.js        # Juego El precio justo
│   │   ├── day-18.js        # Juego Adivina el familiar
│   │   ├── day-19.js        # Juego del Ahorcado
│   │   ├── day-20.js        # Juego Adivina quién se esconde
│   │   └── day-21.js        # Juego Punto en Lápiz
│   ├── images/
│   │   ├── day-02/          # Ilustraciones del cuento del día 2
│   │   ├── day-04/          # Ilustraciones del cuento del día 4
│   │   ├── day-05/          # Ilustraciones del cuento del día 5
│   │   ├── day-07/          # Ilustraciones del cuento del día 7
│   │   ├── day-08/          # Ilustraciones del cuento del día 8
│   │   ├── day-09/
│   │   │   ├── game/        # Logos sin letras (logo-01.png a logo-10.png)
│   │   │   └── res/         # Imágenes originales (logo-01.png a logo-10.png)
│   │   ├── day-11/
│   │   │   └── game/        # Fondos de las 20 opciones de Higher or Lower
│   │   ├── day-12/
│   │   │   └── game/        # Las tres imágenes de Conecta los 5
│   │   ├── day-13/          # Ilustraciones del cuento del día 13
│   │   ├── day-14/          # Ilustraciones del cuento del día 14
│   │   ├── day-15/          # Ilustraciones del cuento del día 15
│   │   ├── day-16/          # Ilustraciones del cuento del día 16
│   │   ├── day-17/
│   │   │   └── game/        # Las siete imágenes de El precio justo
│   │   ├── day-18/
│   │   │   └── game/        # Las diez imágenes de Adivina el familiar
│   │       ├── day-19/          # Ilustraciones del cuento del día 19
│   │   └── day-20/
│   │       └── game/        # Las siete imágenes de Adivina quién se esconde
│   ├── audio/
│   │   └── day-03/          # Canciones del juego del día 3
│   ├── videos/
│   │   └── day-01/          # Archivos MP4 del juego del día 1
│   ├── index.html            # Estructura de las pantallas
│   ├── script.js             # Calendario, desbloqueo y navegación
│   └── styles.css            # Diseño y estilos adaptables
└── README.md
```

## Dónde editar los días

Cada día se añade solo cuando esté preparado; no hay que crear de antemano archivos vacíos para los 24 días.

- **Cuento y datos del juego:** edita `public/content/days/day-XX.json`. El día 1 ya está en `day-01.json`; para el siguiente, crea `day-02.json` siguiendo su estructura. Cada elemento de `pages` representa una doble página del libro: escribe el texto en `paragraphs` y elige una escena (`window`, `lantern` o `stars`) y su `caption`. Para una imagen propia, guárdala en `public/images/day-XX/` y pon su ruta relativa desde `public/` en el campo `image`, por ejemplo `images/day-02/baltasar.jpg`.
- **Nombre, vídeos y preguntas del juego:** están en el objeto `game` del mismo JSON. En el día 1, reemplaza la pregunta de cada vídeo por la que quieras.
- **Respuestas correctas:** añade o cambia `acceptedAnswers` en cada vídeo de `public/content/days/day-01.json`. Es una lista para admitir varias formas válidas, por ejemplo `"acceptedAnswers": ["Ana María", "Ana"]`. Al continuar, el juego indica si acertó; la comparación ignora mayúsculas, tildes y espacios repetidos.
- **Archivos de vídeo del día 1:** colócalos en `public/videos/day-01/` con estos nombres: `video-01.mp4`, `video-02.mp4`, `video-03.mp4`, `video-04.mp4` y `video-05.mp4`. Usa vídeos MP4 con H.264 para una compatibilidad amplia.
- **Archivos de audio del día 3:** colócalos en `public/audio/day-03/` con los nombres indicados. MP3 es el formato recomendado para compatibilidad; M4A y OGG también pueden funcionar según el navegador.
- **Cómo funciona el juego:** tras el cuento, se muestra un vídeo cada vez. Escribe el instante como `3:29` (o `1:03:29` para horas), pulsa **Ver este instante** y el vídeo se pausa en ese fotograma. Después responde a la pregunta y continúa. Se recomiendan vídeos MP4 con H.264. Si el servidor no permite saltar directamente a un instante, el juego descarga ese vídeo para poder buscarlo; las respuestas se mantienen solo mientras el juego está abierto y no se guardan.
- **Mecánica del juego:** el juego del día 1 está en `public/games/day-01.js`. Los juegos de otros días pueden tener su propio módulo, mientras `public/script.js` mantiene la lógica común del calendario.
- **Juego del día 2:** cada una de las dos cuadrículas tiene cuatro preguntas. Las respuestas pueden tener distinta cantidad de sílabas. Al acertar una palabra, sus casillas desaparecen y no se pueden volver a elegir. Para editarlo, cambia las preguntas, las 16 sílabas y las posiciones ordenadas de cada respuesta en `public/content/days/day-02.json`. Las posiciones van de `0` a `15` leyendo de izquierda a derecha y de arriba abajo; las cuatro respuestas de cada cuadrícula, sumadas, deben usar cada posición una sola vez. La lógica está en `public/games/day-02.js`.
- **Juego del día 3:** edita los títulos aceptados en `acceptedAnswers` en `public/content/days/day-03.json`. Coloca las cinco canciones como `song-01.mp3` hasta `song-05.mp3` dentro de `public/audio/day-03/`. Cada ronda reproduce un segundo aleatorio; se puede repetir ese fragmento y pedir una pista, que reproduce otro segundo de una zona distinta. Se aceptan varias respuestas por canción y se ignoran mayúsculas y tildes.
- **Juego del día 4:** edita las pistas y respuestas en `public/content/days/day-04.json`, dentro de `game.entries`. Cada entrada indica su dirección (`across` o `down`), la fila y la columna iniciales (empezando desde `0`), la respuesta y su pista. Las palabras deben caber dentro de las dimensiones `rows` y `columns`, y las letras de los cruces tienen que coincidir. La mecánica y la cuadrícula interactiva están en `public/games/day-04.js`.
- **Juego del día 5:** edita las cinco respuestas y pistas en `public/content/days/day-05.json`, dentro de `game.words`. Cada ronda permite hasta seis intentos; la pista aparece al pulsar **Pedir pista**. Se puede jugar con el teclado de la pantalla o con el teclado físico. La lógica está en `public/games/day-05.js`.
- **Juego del día 6:** edita las cinco preguntas y sus respuestas en `public/content/days/day-06.json`, dentro de `game.questions`. Cada respuesta tiene una puntuación entre 0 y 100; deja exactamente una respuesta con `points: 0` en cada pregunta. La persona escribe su respuesta: si coincide con una válida, se revelan todas las respuestas y sus puntos; si no, puede intentarlo de nuevo sin sumar puntos. Al final se muestra el total acumulado. La lógica está en `public/games/day-06.js`.
- **Juego del día 7:** edita los cinco personajes en `public/content/days/day-07.json`, dentro de `game.characters`. Para cada uno, completa `answer`, añade formas alternativas válidas en `acceptedAnswers` si las necesitas y sustituye los cinco textos de ejemplo en `clues`. Resolver con la primera pista da 5 puntos; cada pista posterior reduce el premio en un punto. Una respuesta incorrecta o pasar muestra la siguiente pista; si se falla o se pasa la quinta, la respuesta se revela y esa ronda suma 0. La comparación ignora mayúsculas y tildes. La lógica está en `public/games/day-07.js`.
- **Juego del día 8:** completa las 25 entradas de `game.cells` en `public/content/days/day-08.json`; cada una tiene `answer` y `clue`, y puede incluir `acceptedAnswers` para sinónimos. La casilla 1 empieza resuelta y muestra su pista. La persona elige otra casilla y escribe su respuesta: si acierta, descubre esa pista; si falla, pierde una de las tres vidas. Al quedarse sin vidas, puede reiniciar la partida y la casilla 1 permanece resuelta. Se ignoran mayúsculas y tildes. La lógica está en `public/games/day-08.js`.
- **Juego del día 9:** añade los diez logos sin letras en `public/images/day-09/game/` y sus originales en `public/images/day-09/res/`, con nombres `logo-01.png` hasta `logo-10.png`. En `public/content/days/day-09.json`, completa `answer` y, si quieres admitir sinónimos, añade alternativas en `acceptedAnswers` para cada elemento de `game.logos`. Se muestra un solo logo cada vez. Tras escribir una respuesta, acertada o no, se revela su imagen original y se puede avanzar al siguiente; al final se muestra el total de aciertos. Se ignoran mayúsculas y tildes. La lógica está en `public/games/day-09.js`.
- **Juego del día 10, El exacto:** edita las cinco preguntas en `public/content/days/day-10.json`. Cada pregunta lleva el enunciado, la posición que se debe adivinar (`targetPosition`, empezando desde 1) y una lista `items` ordenada desde la posición 1. Añade entre 20 y 30 elementos como texto sencillo, por ejemplo `"Nombre"`, o como objetos con variantes: `{ "answer": "Nombre", "acceptedAnswers": ["Variante"] }`. Una respuesta de la lista suma la distancia absoluta entre su posición y la posición objetivo; una respuesta fuera de la lista suma 30. El objetivo es obtener la puntuación total más baja. Se ignoran mayúsculas, tildes y diferencias de puntuación. La lógica está en `public/games/day-10.js`.
- **Juego del día 11, Higher or Lower:** en `public/content/days/day-11.json`, completa los 20 objetos de `options` con `text`, `value` e `image`; `question` es opcional, porque cada opción ya puede describir su propio dato. Coloca las fotos en `public/images/day-11/game/` o cambia la ruta `image` de cada opción para usar otros nombres o formatos. La primera comparación enfrenta las opciones 1 y 2; después la opción de la derecha pasa a ser la referencia y entra una nueva. Se elige si la segunda opción tiene un valor más alto o más bajo y se revela el valor de ambas. Al final se muestra el total de aciertos. La lógica está en `public/games/day-11.js`.
- **Juego del día 12, Conecta los 5:** en `public/content/days/day-12.json`, configura tres objetos en `game.puzzles`. Cada uno tiene una imagen y cinco elementos en `items`; edita el número, la respuesta y, opcionalmente, sus variantes en `acceptedAnswers`. Añade las imágenes como `01.png`, `02.png` y `03.png` dentro de `public/images/day-12/game/`, o actualiza cada ruta `image`. Se muestra una imagen cada vez: se selecciona un número y se escribe la relación; las respuestas ignoran mayúsculas, tildes y espacios repetidos. Cada imagen tiene tres vidas. Si se agotan, se revelan las respuestas pendientes y se pasa a la siguiente; si se resuelven los cinco números, también se puede avanzar. El botón **Palito** suma un palito cada vez que se pulsa, incluso en la pantalla final, donde se muestra junto a los aciertos. La lógica está en `public/games/day-12.js`.
- **Juego del día 13, Wavelength:** edita los cinco objetos de `game.rounds` en `public/content/days/day-13.json`: categoría, etiquetas de los extremos, respuesta y `scoringRanges`. La escala va de 0 (extremo izquierdo) a 100 (extremo derecho). En `scoringRanges`, define intervalos inclusivos para `"5"`, `"3"` y `"1"` puntos; el rango de 1 punto es la zona correcta exterior y los rangos de 3 y 5 deben quedar dentro, como en la plantilla. El jugador mueve el control por la escala, resuelve y pasa a la siguiente ronda. Fuera del rango exterior obtiene 0; al final se muestra la puntuación sobre 25 y el detalle de cada ronda. El botón **Palito** suma uno cada vez que se pulsa, durante el juego y también en la pantalla final, donde se muestra junto a la puntuación. La lógica está en `public/games/day-13.js`.
- **Juego del día 14, Completa la cadena:** en `public/content/days/day-14.json`, rellena las tres listas `game.chains[].words` con exactamente siete palabras en orden: la primera, cinco intermedias y la última. Los extremos se muestran completos y las palabras intermedias comienzan con solo su primera letra. Se puede avanzar adivinando desde cualquiera de los extremos resueltos; cada cadena tiene cinco vidas y cinco pistas, que revelan una letra de la palabra seleccionada. Las respuestas ignoran mayúsculas, tildes y espacios repetidos. Al agotar las vidas se revela la cadena y se permite continuar. El botón **Palito** suma uno durante el juego y en la pantalla final, junto con el total de aciertos. La lógica está en `public/games/day-14.js`.
- **Juego del día 15, La montaña:** en `public/content/days/day-15.json`, edita las dos montañas y sus listas `questions`. Cada peldaño contiene una `question` y un array `answers` con todas las respuestas que se aceptan. Puedes añadir o quitar peldaños y respuestas; el orden del array va desde la base hasta la cima, alternando izquierda y derecha. Cada pregunta tiene 45 segundos, editables en `timeLimitSeconds`; el contador se reinicia al pasar a la siguiente pregunta. Las respuestas correctas no se pueden repetir dentro de la misma montaña; la comparación ignora mayúsculas, tildes y espacios repetidos. Una respuesta incorrecta no resta vidas, pero el tiempo sigue corriendo. El botón **Palito** suma uno durante la partida y en el resultado final. La lógica está en `public/games/day-15.js`.
- **Juego del día 16, Aguanta o Cambia:** en `public/content/days/day-16.json`, personaliza las tres tandas de `game.sets`: cada una tiene una `theme` y exactamente diez `boxes`, cada caja con `value` y `clue`. Al principio no se muestran pistas ni valores. En la primera ronda se eligen dos cajas; en las siguientes, una nueva caja para compararla con la que se aguanta. Al elegir, la descartada revela su valor. En la ronda final se revela primero la descartada, después la caja aguantada y al final el contenido y la pista de las diez cajas. La lógica está en `public/games/day-16.js`.
- **Juego del día 17, El precio justo:** en `public/content/days/day-17.json`, configura los siete objetos de `game.items` con `name`, `image`, `price`, `min`, `max` y sus propios `scoringRanges`. Guarda las imágenes en `public/images/day-17/game/` y actualiza la ruta `image` de cada objeto. Cada objeto tiene su propio mínimo y máximo para la barra; `scoringRanges` define intervalos inclusivos `[mínimo, máximo]` de precios para los niveles de 5, 3 y 1 punto, anidados como en Wavelength. Fuera del intervalo de 1 punto se obtienen 0. Se muestra un objeto cada vez y al final aparece la puntuación y el detalle de las siete estimaciones. El botón **Palito** suma durante el juego y en el resultado final. La lógica está en `public/games/day-17.js`.
- **Juego del día 18, Adivina el familiar:** configura en `public/content/days/day-18.json` cada una de las diez entradas de `game.logos`: `question` es la pregunta específica de esa foto, `image` y `revealImage` son las rutas de la imagen, y `answer` junto con `acceptedAnswers` determinan las respuestas válidas. Las fotos están en `public/images/day-18/game/`. Se acepta cualquier respuesta configurada, sin distinguir mayúsculas, tildes ni espacios repetidos. Tras cada intento se revela la respuesta y se pasa a la siguiente foto. El botón **Palito** suma palitos durante el juego y también en el resultado final. La lógica está en `public/games/day-18.js`.
- **Juego del día 19, Ahorcado:** edita las cinco entradas de `game.words` en `public/content/days/day-19.json`, completando `answer` y `hint`. Cada palabra tiene seis vidas y se resuelve con el teclado en pantalla o el teclado físico; los errores dibujan cabeza, tronco, brazos y piernas. Hay una pista disponible por palabra, que se revela al usarla y resta una vida. Se ignoran las tildes y las mayúsculas. El botón **Palito** suma durante el juego y también en el resultado final. La lógica está en `public/games/day-19.js`.
- **Juego del día 20, Adivina quién se esconde:** configura las siete entradas de `game.items` en `public/content/days/day-20.json`, completando `answer` y `acceptedAnswers`, y guardando sus imágenes en `public/images/day-20/game/` (`01.png` a `07.png`). Cada toque revela un círculo en la imagen, y cada toque posterior abre un área mayor; después de cada revelado hay un solo intento. Adivinar a la primera da 10 puntos; los intentos siguientes dan 7, 4, 2 y 1. Se ignoran mayúsculas y tildes. Tras acertar o agotar los cinco intentos, se muestra la imagen completa. El botón **Palito** suma durante el juego y también en el resultado final. La lógica está en `public/games/day-20.js`.
- **Juego del día 21, Punto en Lápiz:** en `public/content/days/day-21.json`, personaliza las nueve entradas de `game.categories`, las cinco letras (`game.rounds[].letter`) y las nueve respuestas de referencia de cada ronda (`game.rounds[].answers`, en el mismo orden que las categorías). El tiempo se configura en segundos por ronda en `game.timeLimitSeconds`. Cada ronda presenta una tabla de nueve columnas y una fila para que el jugador responda; al enviar o agotarse el tiempo se comparan las respuestas: coincidencia, 5 puntos; respuesta distinta, 10; respuesta del jugador con referencia vacía, 20; jugador en blanco, 0. La comparación ignora mayúsculas, tildes y espacios repetidos. Al final se muestran los resultados de las cinco rondas. El botón **Palito** suma uno durante la partida y en el resultado final. La lógica está en `public/games/day-21.js`.
- **Diseño compartido del libro o del calendario:** edita `public/styles.css`; el HTML común está en `public/index.html`.

Cada día se carga automáticamente desde `public/content/days/day-XX.json`; no hace falta añadirlo a `index.html` ni a la lista de días de `public/script.js`. Copia el formato de un JSON existente para el cuento y configura en él el juego y su módulo (`public/games/day-XX.js`). El día 2 ya usa la cuadrícula de sílabas como ejemplo. Los días sin archivo de contenido muestran el aviso de “próximamente” y no suman progreso al abrirlos.

### Privacidad de los vídeos

Los vídeos guardados dentro de `public/` forman parte del sitio público: cualquier persona que conozca la URL puede abrirlos o descargarlos, aunque el repositorio de GitHub sea privado. No incluyas vídeos que necesiten protección real. Protegerlos requiere alojarlos en un servicio privado con enlaces temporales y añadir un backend que controle el acceso; un sitio estático de Render no puede hacerlo por sí solo. Comprime los clips antes de subirlos para no hacer pesada la descarga ni el despliegue.

Los audios guardados en `public/audio/` también serán archivos públicos al desplegar el sitio. Añade solo música que tengas derecho a usar y ten en cuenta el tamaño de los archivos.

Como el sitio es estático, las respuestas correctas del JSON también se pueden ver en los archivos publicados; esta comprobación es para dar feedback, no para ocultar las respuestas.

## Abrir en local

Necesitas Python 3 y un navegador web.

1. Clona el repositorio y entra en su carpeta:

   ```powershell
   git clone <URL_DEL_REPOSITORIO>
   cd <CARPETA_DEL_REPOSITORIO>
   ```

2. Desde la raíz del proyecto, inicia un servidor web local:

   ```powershell
   python -m http.server 8000 --directory public
   ```

3. Abre [http://localhost:8000](http://localhost:8000).
4. Para detener el servidor, vuelve a la terminal y pulsa `Ctrl+C`.

También puedes abrir `public/index.html` directamente, aunque el servidor local ofrece una experiencia más parecida al sitio desplegado.

## Desbloqueo, progreso y datos guardados

El calendario está temporalmente en modo de prueba (`testMode = true`): permite pulsar cualquier fecha para probar los días que ya tengan su JSON; los que todavía no tengan contenido muestran el aviso de “próximamente”. Antes de publicar el calendario, cambia `testMode` a `false` en `public/script.js`. Entonces los días se desbloquearán automáticamente del 1 al 24 de diciembre de 2026, según la fecha local del dispositivo. Puedes cambiar `calendarYear` si preparas el calendario para otro año.

Al abrir un día por primera vez, queda marcado y suma una sola vez a la barra de progreso. Se puede volver a abrir. El estado se guarda en `localStorage` del navegador y dispositivo actuales; borrar sus datos del sitio lo reinicia.

Para este detalle personal no hace falta iniciar sesión: Render puede servir la web como sitio estático y `localStorage` mantiene el progreso en ese navegador. No sincroniza entre dispositivos ni impide que una persona técnica altere la fecha o el código en su navegador. Si más adelante necesitas progreso compartido, cuentas o desbloqueo realmente controlado por servidor, hará falta un backend con base de datos y autenticación.

## Publicar en Render

La aplicación es un sitio estático, sin backend ni compilación. En Render, crea un **Static Site** conectado a tu repositorio y configura:

- **Root Directory**: vacío.
- **Build Command**: `echo "No build required"` (no hay proceso de compilación).
- **Publish Directory**: `public`.

Render publicará el sitio y te proporcionará una URL. Puedes activar los despliegues automáticos para que se actualice al subir cambios a GitHub.

## Tecnologías

HTML, CSS y JavaScript sin frameworks ni dependencias. Las tipografías se cargan desde Google Fonts; sin conexión, se utilizan fuentes alternativas disponibles en el dispositivo.
