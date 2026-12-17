# Ajedrez Scratchy SEA

App didáctica de ajedrez para Windows. Solo se juega contra la máquina (Stockfish 19), y los personajes de Scratchy SEA hacen de profesor y de rivales.

## Qué hace
- **Dificultad:** *se adapta a tu nivel* (un Elo que se guarda y cambia en cada partida) o *manual* (niveles 1-20, de unos 400 a 2800 de Elo).
- **Tutor (Dani):** clasifica cada jugada tuya como teoría, mejor, excelente, buena, imprecisión, error o blunder. Explica qué se debió jugar y qué amenaza el rival.
- **Aperturas, gambitos y trampas:** 51 líneas. Te dice el nombre y la idea de cada una, te sugiere la jugada de teoría y te avisa si vas hacia una trampa.
- **Trucos:** detecta horquillas, jaques, capturas gratis y mates. Con el botón *Pista* te da una ayuda sin decirte la jugada.
- **Modo entrenamiento:** en cada turno muestra las 3 mejores jugadas con su % de victoria coloreando las casillas del tablero (origen y destino), más la barra de evaluación.
- **Skins:** 3 juegos de piezas (Clásica, Mérida, Pixel SEA) y 4 tableros.

## Módulos (`src/modules/`)
Cada carpeta tiene una sola responsabilidad. Un arreglo o una mejora toca solo la suya.

| Módulo | Qué hace |
|---|---|
| `engine/` | Habla con Stockfish (Web Worker + WebAssembly). Calcula el % de victoria. |
| `tutor/` | Clasifica jugadas, explica errores, detecta trucos tácticos y calcula la precisión. |
| `openings/` | Datos (`openings-data.js`) y detección de aperturas, gambitos y trampas. |
| `difficulty/` | Niveles, parámetros del motor y Elo adaptativo. |
| `characters/` | El reparto de Scratchy SEA: profesor y rivales por nivel. |
| `skins/` | Juegos de piezas y colores de tablero. |
| `board/` | Dibuja el tablero, mueve piezas (clic o arrastrar) , colorea casillas con porcentajes (`setSquareMarks`) y aún sabe pintar flechas (`setArrows`). |
| `game/` | Une todo y gestiona los turnos. |
| `ui/` | Iconos pixel art. |

`src/renderer/` contiene las pantallas y `src/main/` la ventana de Electron.

## Comandos
```bash
npm install
npm start          # abrir la app
npm test           # pruebas unitarias
npm run dist       # generar el instalador .exe y el .zip portable en dist/
```

## Windows Defender / SmartScreen
- Stockfish va dentro como WebAssembly: no hay un segundo .exe que pueda levantar sospechas.
- El .exe lleva nombre, versión e icono, y no usa compresores tipo UPX, que son la causa típica de falsos positivos.
- Sin certificado de firma de código, SmartScreen puede mostrar *"Windows protegió tu PC"* la primera vez. Se abre con *Más información → Ejecutar de todas formas*. Para que el aviso no salga nunca, el .exe tiene que firmarse con un certificado de firma de código.

Créditos y licencias en `CREDITOS.md`.

## Versión navegador (localhost en Chrome)
`npm run dist:web` genera `dist/Ajedrez-Scratchy-SEA-<versión>-navegador.exe` (~12 MB): un servidor local en Go
(`tools/web/main.go`) que lleva la web dentro y la abre en Chrome en `http://localhost:8765`. Solo escucha en
127.0.0.1. Cerrar su ventana apaga el juego. La versión de escritorio (Electron) sigue igual con `npm run dist:exe`.
