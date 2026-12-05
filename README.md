# Frigurso Satelital

PWA de navegación para rutas argentinas: guía por voz, nafta y radares fijos sobre la ruta, ripio, clima a la hora de paso, calidad del aire y mapa estándar, satélite o relieve.

- `ruta.js`: matemática de ruta. Prueba: `node test/ruta.test.js`
- `datos/argentina.json`: estaciones y radares de OpenStreetMap (ODbL). Se renueva con `python3 datos/actualizar.py`; después hay que subir la versión de `CACHE` en `sw.js`.
- Tráfico: necesita una clave de developer.tomtom.com, que se pega desde Capas.
- Íconos: Lucide (licencia ISC), copiados dentro de `index.html`.
