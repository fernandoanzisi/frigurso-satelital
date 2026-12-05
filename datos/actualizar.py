#!/usr/bin/env python3
"""Baja de OpenStreetMap todas las estaciones y radares fijos de Argentina.
Uso: python3 datos/actualizar.py   (y después subir la versión de CACHE en sw.js)"""
import json, pathlib, sys, time, urllib.parse, urllib.request

CONSULTA = ('[out:json][timeout:180];area["ISO3166-1"="AR"][admin_level=2]->.a;'
            '(nwr["amenity"="fuel"](area.a);node["highway"="speed_camera"](area.a););out center tags;')

def convertir(crudo):
    nafta, radares = [], []
    for e in crudo['elements']:
        t, p = e.get('tags', {}), e.get('center', e)
        punto = [round(p['lat'], 5), round(p['lon'], 5)]
        if t.get('amenity') == 'fuel':
            nafta.append(punto + [t.get('brand') or t.get('name') or 'Estación de servicio'])
        else:
            m = t.get('maxspeed', '')
            radares.append(punto + [m if m.isdigit() else ''])
    return {'fecha': crudo['osm3s']['timestamp_osm_base'][:10], 'nafta': nafta, 'radares': radares}

def bajar():
    url = 'https://overpass-api.de/api/interpreter?' + urllib.parse.urlencode({'data': CONSULTA})
    for espera in (0, 30, 90):
        time.sleep(espera)
        try:
            pedido = urllib.request.Request(url, headers={'User-Agent': 'satelital-pwa'})
            crudo = json.load(urllib.request.urlopen(pedido, timeout=200))
            if 'remark' not in crudo:
                return crudo
            print(crudo['remark'], file=sys.stderr)
        except (OSError, ValueError) as error:
            print(error, file=sys.stderr)
    sys.exit('El servidor no respondió; los datos anteriores quedan como estaban.')

if __name__ == '__main__':
    crudo = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else bajar()
    datos = convertir(crudo)
    if len(datos['nafta']) < 1000:
        sys.exit('Respuesta sospechosamente chica, no se guarda.')
    destino = pathlib.Path(__file__).with_name('argentina.json')
    destino.write_text(json.dumps(datos, ensure_ascii=False, separators=(',', ':')))
    print(datos['fecha'], len(datos['nafta']), 'estaciones,', len(datos['radares']), 'radares')
