# Sistema Pi Absoluto (SPA)

Reloj y calendario en tiempo real de un sistema temporal alternativo en el que cada unidad dura π veces más que la convencional (1 día SPA = π días). La época es el año 0000, 1 de enero, 00:00:00 UTC.

Estética de consola ASCII monocromática: negro sobre blanco o blanco sobre negro según el tema del sistema (`prefers-color-scheme`). Tipografía JetBrains Mono desde jsDelivr.

## Conversor (panel 07)

Escribí en la línea de comandos (atajo: `/`). El resultado se calcula mientras tipeás; Enter lo guarda en el historial, ↑/↓ lo recorre y [COPY] copia el valor principal.

| Entrada | Resultado |
|---|---|
| `2026-12-24 21:00` · `24/12/2026 21:00` | Fecha convencional (hora AR) → SPA AR y UTC |
| `... utc` | Igual, pero la entrada se interpreta en UTC |
| `21:00` | Hoy a esa hora → SPA |
| `now` | Instante actual |
| `spa 646-01-01 07:30` | Fecha SPA → fecha convencional |
| `8h` · `2h 30m` · `1h30` · `45min` | Duración convencional → SPA (÷ π) |
| `spa 3h` | Duración SPA → convencional (× π) |

El panel 08 muestra la cuenta regresiva al próximo día, mes y año SPA (hora argentina).

## Estructura

| Archivo | Qué es |
|---|---|
| `favicon.svg` | Favicon π; se invierte en modo oscuro. |
| `index.html` | Página. Carga React 18 desde cdnjs y JetBrains Mono desde jsDelivr. |
| `spa-core.js` | Núcleo de cálculo: funciones puras, sin DOM. |
| `src/app.jsx` | Interfaz React (fuente). |
| `app.js` | `src/app.jsx` compilado. Es el que carga la página. |
| `tests/core.test.js` | Autodiagnóstico del calendario. |

## Desarrollo local

```bash
python3 -m http.server 8000   # y abrir http://localhost:8000
node tests/core.test.js       # correr las pruebas
```

Si editás `src/app.jsx`, volvé a compilarlo:

```bash
npx --yes -p @babel/cli -p @babel/core -p @babel/preset-react \
  babel src/app.jsx --presets @babel/preset-react -o app.js
```

## Deploy en GitHub Pages

Settings › Pages › Source: *Deploy from a branch* › Branch: `main`, carpeta `/ (root)`.
