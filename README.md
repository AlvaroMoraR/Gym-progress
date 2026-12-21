# BEAST MODE

Entrenador personal adaptativo en forma de PWA. Entreno principal: **la Cueva** (casa, mancuernas ajustables + barra de dominadas con agarre supino), 5 sesiones de ~30 min que rotan Torso → Pierna y core → Metabólico, en superseries A1/A2 con finisher EMOM/AMRAP. También genera sesiones de gimnasio. Todo se ajusta según tiempo, energía, sueño y molestias; plan progresivo de 8 semanas; modo entrenamiento con temporizadores; índice de fuerza; seguimiento corporal; XP, niveles, retos semanales, metas e hitos. Temas Verde, Rojo y Rosa.

- 100 % local (IndexedDB), sin registro ni servidor.
- Instalable: abre la web en Safari → Compartir → Añadir a pantalla de inicio.
- Exporta/importa tus datos desde Perfil.

Web: https://alvaromorar.github.io/Gym-progress/

## Estructura

| Ruta | Contenido |
|---|---|
| `index.html` | App compilada (la que sirve GitHub Pages) |
| `manifest.json`, `sw.js`, `icon-*.png` | PWA: manifest, service worker offline, iconos |
| `src/01-head.html` | HTML base, estilos de base, pantalla de carga |
| `src/fx.css`, `src/glass.css`, `src/type.css` | Animaciones, estilo glass, tipografía fluida |
| `src/02-engine.js` | Motor: biblioteca de 71 ejercicios (gimnasio, Cueva y calistenia), generador de sesiones de gimnasio y de la Cueva (superseries y finisher), progresión de cargas, índice de fuerza |
| `src/025-game.js` | XP, niveles, retos, metas e hitos |
| `src/03-app.js` | Interfaz, modo entrenamiento, almacenamiento |
| `src/026-icons.js` | Iconos Tabler (MIT, https://tabler.io/icons) |
| `src/ob.css` | Test inicial, selectores −/+ y tablas del plan |
| `logo-*.png`, `apple-*.png`, `icon-*-*.png` | Logos del oso por tema (verde, rojo, rosa) e iconos |
| `tests/` | Pruebas del motor (Node) y end-to-end (Playwright) |

## Desarrollo

```sh
sh build.sh                      # regenera index.html desde src/
node tests/engine.test.js        # comprueba el motor
node tests/game.test.js          # comprueba XP/hitos
python3 -m http.server 8765 &    # sirve la app
python3 tests/e2e.py             # pruebas end-to-end (Playwright + Chrome)
```

Tras cambiar la app, sube el número de versión de la caché en `sw.js` (const C) para que los móviles descarguen la nueva.
