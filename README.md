# Frigurso Satelital

PWA de navegación para rutas argentinas: guía por voz, nafta y radares fijos sobre la ruta, ripio, clima a la hora de paso, calidad del aire y mapa estándar, satélite o relieve.

- `ruta.js`: matemática de ruta. Prueba: `node test/ruta.test.js`
- `datos/argentina.json`: estaciones y radares de OpenStreetMap (ODbL). Se renueva con `python3 datos/actualizar.py`; después hay que subir la versión de `CACHE` en `sw.js`.
- La ruta y el tiempo salen de TomTom con tráfico, con la clave incluida en `index.html`; si falla o se agota el cupo, calcula OSRM sin tráfico.
- Íconos: Lucide (licencia ISC), copiados dentro de `index.html`.
