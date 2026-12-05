// node test/ruta.test.js
const assert=require('assert'), R=require('../ruta.js');
// recta de ~11,1 km hacia el norte con solo dos vértices
const t=R.preparar([[-39,-68],[-38.9,-68]]);
const p=R.proyectar(t,[-38.973,-68.0005]);
assert(Math.abs(p.km-3.002)<0.01,'proyecta sobre el segmento, no sobre el vértice: '+p.km);
assert(Math.abs(p.fueraM-43)<3,'distancia lateral: '+p.fueraM);
const q=R.puntoEnKm(t,p.km); assert(Math.abs(q[0]+38.973)<1e-4);
assert(Math.abs(R.rumbo(t.coords[0],t.coords[1]))<0.01);
// ida y vuelta por el mismo camino: la ventana evita saltar a la vuelta
const iv=R.preparar([[-39,-68],[-38.9,-68],[-39,-68]]);
assert(R.proyectar(iv,[-38.95,-68],12,20).km>11);
assert(R.proyectar(iv,[-38.95,-68],0,8).km<11);
const h=R.huecosDeNafta([11,116,189],243); assert.strictEqual(h[0].desde,11); assert.strictEqual(h[0].km,105);
assert.strictEqual(R.simplificar([[0,0],[0,0.5],[0,1]],50).length,2);
const pasos=[{lat:-39,lon:-68,distanciaM:5560,duracionS:600},{lat:-38.95,lon:-68,distanciaM:5560,duracionS:200}];
const u=R.ubicarPasos(t,pasos); assert(Math.abs(u[1].km-5.56)<0.01);
assert(Math.abs(R.minutosRestantes(u,u[1].km,t.total,13.3)-200/60)<0.01);
const s=R.sobreRuta(t,[[-38.95,-68.0005,'cerca'],[-38.95,-68.02,'lejos'],[-38.99,-68,'antes']],100);
assert.deepStrictEqual(s.map(x=>x.punto[2]),['antes','cerca']);
// forma tomada de la documentación de TomTom, no de una respuesta real
const tt=R.deTomTom({summary:{lengthInMeters:1000,travelTimeInSeconds:90,trafficDelayInSeconds:30},
  legs:[{points:[{latitude:-39,longitude:-68},{latitude:-38.991,longitude:-68}]}],
  guidance:{instructions:[
    {maneuver:'DEPART',routeOffsetInMeters:0,travelTimeInSeconds:0,point:{latitude:-39,longitude:-68},street:'Salida'},
    {maneuver:'ROUNDABOUT_RIGHT',roundaboutExitNumber:2,routeOffsetInMeters:400,travelTimeInSeconds:50,point:{latitude:-38.9964,longitude:-68},roadNumbers:['RN22']},
    {maneuver:'CODIGO_NUEVO',routeOffsetInMeters:1000,travelTimeInSeconds:90,point:{latitude:-38.991,longitude:-68}}]}});
assert.deepStrictEqual(tt.geometry.coordinates[0],[-68,-39]);
assert.deepStrictEqual(tt.legs[0].steps.map(x=>[x.distance,x.duration]),[[400,50],[600,40],[0,0]]);
assert.strictEqual(tt.legs[0].steps[1].maneuver.type,'roundabout');
assert.strictEqual(tt.legs[0].steps[1].maneuver.exit,2);
assert.strictEqual(tt.legs[0].steps[1].ref,'RN22');
assert.strictEqual(tt.legs[0].steps[2].maneuver.type,'new name');
const rot=R.deTomTom({summary:{lengthInMeters:900,travelTimeInSeconds:60},legs:[{points:[{latitude:-39,longitude:-68}]}],
  guidance:{instructions:['ROUNDABOUT_LEFT','TAKE_EXIT','TAKE_EXIT'].map((m,i)=>({maneuver:m,routeOffsetInMeters:[0,130,900][i],travelTimeInSeconds:i*30,point:{latitude:-39,longitude:-68}}))}});
assert.deepStrictEqual(rot.legs[0].steps.map(x=>x.maneuver.type),['roundabout','exit roundabout','off ramp']);
console.log('ruta.js: ok');
