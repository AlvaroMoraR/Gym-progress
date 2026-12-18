#!/bin/sh
# Ensambla index.html a partir de src/ (un único archivo, sin dependencias)
cd "$(dirname "$0")"
{ cat src/01-head.html src/fx.css src/glass.css src/type.css src/ob.css; echo '<script>'; cat src/02-engine.js src/025-game.js src/026-icons.js src/03-app.js; echo '</script>'; echo '</body></html>'; } > index.html
echo "index.html generado"
