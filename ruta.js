// Matemática de ruta, sin DOM: la usa index.html y la prueba test/ruta.test.js
(function(g){
const RAD=Math.PI/180;
function distKm(a,b){
  const x=Math.sin((b[0]-a[0])*RAD/2)**2+Math.cos(a[0]*RAD)*Math.cos(b[0]*RAD)*Math.sin((b[1]-a[1])*RAD/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(x)));
}
// coords: [[lat,lon],...]
function preparar(coords){
  const acum=[0];
  for(let i=1;i<coords.length;i++) acum.push(acum[i-1]+distKm(coords[i-1],coords[i]));
  return {coords, acum, total:acum[acum.length-1]};
}
function indiceEnKm(t,km){
  let lo=0, hi=t.acum.length-1;
  while(lo<hi){ const m=(lo+hi)>>1; if(t.acum[m]<km) lo=m+1; else hi=m; }
  return lo;
}
// Proyecta un punto sobre cada SEGMENTO (no sobre el vértice más cercano).
// desde/hasta (km) acotan la búsqueda. Devuelve {km, fueraM}.
function proyectar(t,p,desde,hasta){
  const c=t.coords, k=Math.cos(p[0]*RAD);
  let i0=1, i1=c.length-1;
  if(desde!=null) i0=Math.max(1,indiceEnKm(t,desde));
  if(hasta!=null) i1=Math.max(i0,Math.min(c.length-1,indiceEnKm(t,hasta)));
  let mejor=Infinity, km=0;
  for(let i=i0;i<=i1;i++){
    const ax=(c[i-1][1]-p[1])*k, ay=c[i-1][0]-p[0], bx=(c[i][1]-p[1])*k, by=c[i][0]-p[0];
    const dx=bx-ax, dy=by-ay, l=dx*dx+dy*dy;
    const f=l?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/l)):0;
    const d=(ax+f*dx)**2+(ay+f*dy)**2;
    if(d<mejor){ mejor=d; km=t.acum[i-1]+f*(t.acum[i]-t.acum[i-1]); }
  }
  return {km, fueraM:Math.sqrt(mejor)*RAD*6371000};
}
function puntoEnKm(t,km){
  const i=Math.max(1,indiceEnKm(t,Math.max(0,Math.min(t.total,km))));
  const a=t.coords[i-1], b=t.coords[i], l=t.acum[i]-t.acum[i-1];
  const f=l?Math.max(0,Math.min(1,(km-t.acum[i-1])/l)):0;
  return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f];
}
function rumbo(a,b){
  const y=Math.sin((b[1]-a[1])*RAD)*Math.cos(b[0]*RAD);
  const x=Math.cos(a[0]*RAD)*Math.sin(b[0]*RAD)-Math.sin(a[0]*RAD)*Math.cos(b[0]*RAD)*Math.cos((b[1]-a[1])*RAD);
  return (Math.atan2(y,x)/RAD+360)%360;
}
// Douglas-Peucker: pocos puntos en las rectas, muchos en las curvas
function simplificar(coords,tolM){
  if(coords.length<3) return coords.slice();
  const marca=new Uint8Array(coords.length); marca[0]=marca[coords.length-1]=1;
  const pila=[[0,coords.length-1]];
  while(pila.length){
    const [a,b]=pila.pop(); if(b-a<2) continue;
    const seg=preparar([coords[a],coords[b]]);
    let peor=0, idx=-1;
    for(let i=a+1;i<b;i++){ const d=proyectar(seg,coords[i]).fueraM; if(d>peor){peor=d;idx=i;} }
    if(peor>tolM){ marca[idx]=1; pila.push([a,idx],[idx,b]); }
  }
  return coords.filter((_,i)=>marca[i]);
}
// Ubica cada maniobra sobre la traza, avanzando en orden (la distancia de OSRM
// sirve de pista, para no confundirse si la ruta pasa dos veces por el mismo lugar)
function ubicarPasos(t,pasos){
  const suma=pasos.reduce((s,p)=>s+(p.distanciaM||0),0)/1000;
  const escala=suma?t.total/suma:1;
  let hecho=0, previo=0;
  return pasos.map(p=>{
    const pista=hecho*escala;
    const r=proyectar(t,[p.lat,p.lon],Math.max(previo,pista-1.5),pista+1.5);
    hecho+=(p.distanciaM||0)/1000; previo=r.km;
    return Object.assign({},p,{km:r.km});
  });
}
function minutosRestantes(pasos,km,total,duracionMin){
  if(!pasos.length || pasos.some(p=>p.duracionS==null)) return duracionMin*(total?(total-km)/total:0);
  let s=0;
  for(let i=0;i<pasos.length;i++){
    const ini=pasos[i].km, fin=i+1<pasos.length?pasos[i+1].km:total;
    if(km<=ini) s+=pasos[i].duracionS;
    else if(km<fin) s+=pasos[i].duracionS*(fin-km)/(fin-ini);
  }
  return s/60;
}
// Tramos sin estación: incluye salida→primera y última→destino
function huecosDeNafta(kms,total){
  const m=[0,...kms.slice().sort((a,b)=>a-b),total], out=[];
  for(let i=1;i<m.length;i++) out.push({desde:m[i-1],hasta:m[i],km:m[i]-m[i-1]});
  return out.sort((a,b)=>b.km-a.km);
}
// Puntos [lat,lon,...] que quedan a menos de maxM de la traza. La grilla descarta
// rápido lo que está lejos antes de proyectar.
function sobreRuta(t,puntos,maxM){
  const celda=(la,lo)=>Math.floor(la*50)+','+Math.floor(lo*50), cerca=new Set();
  for(let km=0;;km+=0.5){
    const p=puntoEnKm(t,km);
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) cerca.add(celda(p[0]+i*0.02,p[1]+j*0.02));
    if(km>=t.total) break;
  }
  const out=[];
  for(const x of puntos){
    if(!cerca.has(celda(x[0],x[1]))) continue;
    const r=proyectar(t,x);
    if(r.fueraM<=maxM) out.push({punto:x,km:r.km,fueraM:r.fueraM});
  }
  return out.sort((a,b)=>a.km-b.km);
}
// Convierte una ruta de TomTom (Routing API v1) a la forma de OSRM, que es la que lee la app
const _TT={
  ARRIVE:['arrive',''], ARRIVE_LEFT:['arrive','left'], ARRIVE_RIGHT:['arrive','right'], DEPART:['depart',''],
  STRAIGHT:['new name','straight'], FOLLOW:['new name','straight'], SWITCH_MAIN_ROAD:['new name','straight'], SWITCH_PARALLEL_ROAD:['new name','straight'],
  KEEP_RIGHT:['turn','slight right'], BEAR_RIGHT:['turn','slight right'], TURN_RIGHT:['turn','right'], SHARP_RIGHT:['turn','sharp right'],
  KEEP_LEFT:['turn','slight left'], BEAR_LEFT:['turn','slight left'], TURN_LEFT:['turn','left'], SHARP_LEFT:['turn','sharp left'],
  MAKE_UTURN:['turn','uturn'], TRY_MAKE_UTURN:['turn','uturn'],
  ENTER_MOTORWAY:['merge',''], ENTER_FREEWAY:['merge',''], ENTER_HIGHWAY:['merge',''], ENTRANCE_RAMP:['merge',''],
  TAKE_EXIT:['off ramp','slight right'], MOTORWAY_EXIT_RIGHT:['off ramp','slight right'], MOTORWAY_EXIT_LEFT:['off ramp','slight left'],
  ROUNDABOUT_CROSS:['roundabout','straight'], ROUNDABOUT_RIGHT:['roundabout','right'], ROUNDABOUT_LEFT:['roundabout','left'], ROUNDABOUT_BACK:['roundabout','uturn']
};
function deTomTom(ruta){
  const s=ruta.summary, ins=(ruta.guidance&&ruta.guidance.instructions)||[];
  if(!ins.length) throw new Error('TomTom sin indicaciones');
  const coords=[]; ruta.legs.forEach(l=>l.points.forEach(p=>coords.push([p.longitude,p.latitude])));
  const steps=ins.map((x,i)=>{
    let [type,modifier]=_TT[x.maneuver]||['new name','straight'];
    const ant=ins[i-1], sig=ins[i+1];
    // la salida de una rotonda ya está dicha en la instrucción de entrada
    if(x.maneuver==='TAKE_EXIT'&&ant&&/^ROUNDABOUT/.test(ant.maneuver)&&x.routeOffsetInMeters-ant.routeOffsetInMeters<500) type='exit roundabout';
    return {
      name:x.street||'', ref:(x.roadNumbers||[]).join(';'),
      distance:sig?sig.routeOffsetInMeters-x.routeOffsetInMeters:0,
      duration:sig?sig.travelTimeInSeconds-x.travelTimeInSeconds:0,
      maneuver:{type,modifier,exit:x.roundaboutExitNumber,location:[x.point.longitude,x.point.latitude]}
    };
  });
  return {distance:s.lengthInMeters, duration:s.travelTimeInSeconds, demora:s.trafficDelayInSeconds||0, geometry:{coordinates:coords}, legs:[{steps}]};
}
const api={deTomTom,sobreRuta,distKm,preparar,proyectar,puntoEnKm,rumbo,simplificar,ubicarPasos,minutosRestantes,huecosDeNafta};
if(typeof module!=='undefined') module.exports=api; else g.Ruta=api;
})(this);
