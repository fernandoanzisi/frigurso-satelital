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
console.log('ruta.js: ok');
