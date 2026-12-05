# Frigurso Satelital

PWA de navegación para rutas argentinas: guía por voz, nafta y radares fijos sobre la ruta, ripio, clima a la hora de paso, calidad del aire y mapa estándar, satélite o relieve.

- `ruta.js`: matemática de ruta. Prueba: `node test/ruta.test.js`
- `datos/argentina.json`: estaciones y radares de OpenStreetMap (ODbL). Se renueva con `python3 datos/actualizar.py`; después hay que subir la versión de `CACHE` en `sw.js`.
- Con una clave de developer.tomtom.com (se pega en la app, nunca en el repo) la ruta y el tiempo salen de TomTom con tráfico; sin clave, de OSRM.
- Íconos: Lucide (licencia ISC), copiados dentro de `index.html`.
