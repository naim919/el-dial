/* El Dial: pantalla de la tele. Aquí vive la partida; los móviles solo mandan órdenes y reciben lo que pueden ver. */
const $=document.getElementById('app'),COL=['#cf2a1b','#1f5fa8','#7a2f8f','#1d7a45','#a34700','#0f6f78','#a61e5b','#4d4d4d'];
const WEB='https://naim919.github.io/el-dial/',MAXP=2,ESPERA=25,VIVO=10000;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// A distancia no hay tele: esta misma página lleva la partida, sin verse, dentro del móvil de quien la crea.
const LEJOS=new URLSearchParams(location.search).has('anfitrion'),cl=k=>'dial-'+k+(LEJOS&&(k==='sala'||k==='partida2')?'-lejos':'');let dueno=null;
const lee=(k,d)=>{try{return JSON.parse(localStorage.getItem(cl(k)))??d}catch{return d}};
const guarda=(k,v)=>{try{localStorage.setItem(cl(k),JSON.stringify(v))}catch{}};
const S=id=>CANCIONES.find(c=>c.id===id);
let conf=lee('conf2',{modo:matchMedia('(pointer:coarse) and (max-width:800px)').matches?'lejos':'movil',equipos:['Equipo 1','Equipo 2'],rondas:8,mezcla:'todo',desde:1950,hasta:2029});conf.pilas??=true;conf.juego??='dial';conf.temas??=15;
let E=null,hist=[],aviso='',sala=null,estado='';
const salva=()=>guarda('partida2',E);

/* ---------- música ---------- */
const audio=new Audio();audio.preload='auto';let pedido=0;
function suena(){if(LEJOS)return;const s=S(E.cur),n=++pedido;aviso='';audio.src=s.p;audio.play().catch(e=>{if(e.name==='NotAllowedError'&&n===pedido){aviso='Pulsa «Escuchar» en el ordenador para que suene.';pinta()}});
  audio.onerror=()=>{if(n!==pedido)return;audio.onerror=()=>falla(n);
    // Si Apple ha movido el archivo, se pide la dirección nueva.
    const cb='dial_'+n;window[cb]=r=>{delete window[cb];if(n!==pedido)return;const p=r.results?.[0]?.previewUrl;if(p&&p!==s.p){audio.src=p;audio.play().catch(()=>{})}else falla(n)};
    const j=document.createElement('script');j.src='https://itunes.apple.com/lookup?country=es&id='+s.id+'&callback='+cb;j.onerror=()=>falla(n);j.onload=()=>j.remove();document.head.append(j)}}
function falla(n){if(n!==pedido)return;aviso='Esta canción no carga. Comprueba el wifi o cámbiala'+(E.juego?'.':': no gasta pila.');E.gratis=true;pinta()}
function alterna(){if(audio.paused){if(audio.ended)audio.currentTime=0;audio.play().catch(()=>{})}else audio.pause()}
function repite(){audio.currentTime=0;audio.play().catch(()=>{})}
for(const e of['play','pause','ended'])audio.addEventListener(e,()=>{const b=document.getElementById('bplay');if(b)b.firstChild.textContent=audio.paused?'Escuchar':'Pausa'});
audio.addEventListener('timeupdate',()=>{const t=document.getElementById('t');if(t)t.style.width=100*audio.currentTime/(audio.duration||30)+'%'});

/* ---------- reglas ---------- */
const act=()=>E.eq[E.turno];
const cabe=(cartas,pos,y)=>(pos===0||S(cartas[pos-1]).y<=y)&&(pos===cartas.length||y<=S(cartas[pos]).y);
const mete=(cartas,id)=>{const i=cartas.findIndex(c=>S(c).y>S(id).y);cartas.splice(i<0?cartas.length:i,0,id)};
function saca(){const f=c=>(conf.mezcla==='todo'||c.l===conf.mezcla)&&c.y>=conf.desde&&c.y<=conf.hasta;
  const mesa=new Set([...E.eq.flatMap(e=>e.c),E.cur]);let usadas=new Set(lee('usadas',[]));
  let p=CANCIONES.filter(c=>f(c)&&!usadas.has(c.id)&&!mesa.has(c.id));
  if(!p.length){usadas=new Set();p=CANCIONES.filter(c=>f(c)&&!mesa.has(c.id))}
  if(!p.length)p=CANCIONES.filter(c=>!mesa.has(c.id));
  const s=p[Math.random()*p.length|0];usadas.add(s.id);guarda('usadas',[...usadas]);return s.id}
function foto(){hist.push(JSON.stringify(E));if(hist.length>30)hist.shift()}
function cambia(fn){foto();fn();salva();pinta()}
function empieza(){const m=conf.modo==='movil',n=m?sala.eq:conf.equipos;if(m&&n.length<2)return;
  if(conf.juego==='adivina'){E={juego:'adivina',movil:m,eq:n.map(n=>({n,p:0,c:[],pt:0})),R:conf.temas,ronda:1,turno:0,cur:null,num:0,emp:null};hist=[];return tema()}
  E={movil:m,pilas:!!conf.pilas,eq:n.map(n=>({n,p:2,c:[]})),R:conf.rondas,ronda:1,turno:0,cur:null,num:0};for(const e of E.eq)e.c.push(saca());hist=[];turno()}
function turno(){Object.assign(E,{cur:saca(),num:E.num+1,fase:'coloca',steals:[],paso:[],st:null,gratis:false,gana:null});E.pos=act().c.length>>1;salva();suena();pinta()}
function otra(){if(!E.gratis&&(!E.pilas||act().p<1))return;foto();if(!E.gratis)act().p--;turno()}
const ocupados=()=>[E.pos,...E.steals.map(s=>s.pos)];
const huecos=()=>act().c.length+1>ocupados().length;
const pueden=()=>E.pilas&&huecos()?E.eq.map((e,i)=>i).filter(i=>i!==E.turno&&E.eq[i].p>0&&!E.steals.some(s=>s.t===i)&&!E.paso.includes(i)&&(!E.movil||conectado(i))):[];
function fija(){cambia(()=>{if(pueden().length){E.fase='interfiere';E.fin=Date.now()+ESPERA*1000}else resuelve()})}
function interfiere(t){cambia(()=>{E.st=t;E.sp=[...Array(act().c.length+1).keys()].find(i=>!ocupados().includes(i))})}
function fijaInt(){cambia(()=>{E.eq[E.st].p--;E.steals.push({t:E.st,pos:E.sp});E.st=null})}
function resuelve(){const s=S(E.cur),c=act().c;E.fase='resultado';E.st=null;
  E.gana=cabe(c,E.pos,s.y)?E.turno:(E.steals.find(x=>cabe(c,x.pos,s.y))?.t??null);if(E.gana!==null)mete(E.eq[E.gana].c,E.cur);}
function sigue(){foto();if(E.fase==='finalres'){if(E.gana!==null)return acaba();return final(E.cerca)}
  if(E.turno<E.eq.length-1)E.turno++;else if(E.ronda<E.R){E.ronda++;E.turno=0}else{const m=Math.max(...E.eq.map(e=>e.c.length)),g=E.eq.map((e,i)=>i).filter(i=>E.eq[i].c.length===m);
    if(g.length===1){E.gana=g[0];return acaba()}return final(g)}
  turno()}
function acaba(){E.fase='fin';E.num++;audio.pause();guarda('partida2',null);pinta()}
// Empate: una misma canción para todos los empatados. Gana quien más se acerque al año.
function final(emp){Object.assign(E,{fase:'final',emp,anios:{},cur:saca(),num:E.num+1,gana:null,cerca:null});salva();suena();pinta()}
const anioOk=y=>Number.isInteger(y)&&y>=1900&&y<=2030;
function ponAnio(t,y){if(E.fase!=='final'||!E.emp.includes(t)||!anioOk(y))return;E.anios[t]=y;if(E.movil&&E.emp.every(i=>E.anios[i]))descubreFinal();else{salva();pinta()}}
function descubreFinal(){if(!E.emp.every(i=>anioOk(E.anios[i])))return;cambia(()=>{const y=S(E.cur).y,d=i=>Math.abs(E.anios[i]-y),m=Math.min(...E.emp.map(d));E.cerca=E.emp.filter(i=>d(i)===m);E.gana=E.cerca.length===1?E.cerca[0]:null;E.fase='finalres'})}
function deshace(){if(!hist.length)return;const antes=E.cur;E=JSON.parse(hist.pop());if(E.fin)E.fin=Date.now()+ESPERA*1000;salva();if(E.cur!==antes)suena();pinta()}
function mueve(d){const n=act().c.length;if(E.fase==='coloca')E.pos=Math.max(0,Math.min(n,E.pos+d));
  else if(E.fase==='interfiere'&&E.st!==null){let p=E.sp+d;while(p>=0&&p<=n&&ocupados().includes(p))p+=d;if(p<0||p>n)return;E.sp=p}else return;salva();pinta()}
function elige(i){if(E.fase==='coloca')E.pos=i;else if(E.st!==null&&!ocupados().includes(i))E.sp=i;salva();pinta()}

/* ---------- «Adivina la canción»: quien antes pulsa escribe el título ---------- */
const OYE=45,OTRA=20,ESCRIBE=20;
const clave=()=>E.num+E.fase+(E.juego&&E.no.length||'');
const juegan=()=>E.emp||E.eq.map((_,i)=>i);
const libres=()=>juegan().filter(i=>!E.no.includes(i)&&(!E.movil||conectado(i)));
function tema(){Object.assign(E,{cur:saca(),num:E.num+1,fase:'oye',no:[],mal:[],quien:null,gana:null,gratis:false,fin:Date.now()+OYE*1000});salva();suena();pinta()}
function pulsa(i){if(E.fase!=='oye'||!libres().includes(i))return;E.quien=i;E.fase='escribe';E.fin=Date.now()+ESCRIBE*1000;audio.pause();salva();pinta()}
function responde(r){if(E.fase!=='escribe')return;r=corta(r,60);if(r&&acierta(r,S(E.cur))){E.gana=E.quien;E.eq[E.gana].pt++;return destapa()}
  if(r)E.mal.push([E.quien,r]);E.no.push(E.quien);E.quien=null;E.fase='oye';if(!libres().length)return destapa();
  E.fin=Date.now()+OTRA*1000;if(!LEJOS){if(audio.ended)audio.currentTime=0;audio.play().catch(()=>{})}salva();pinta()}
function rinde(i){if(E.fase!=='oye'||!libres().includes(i))return;E.no.push(i);if(!libres().length)return destapa();salva();pinta()}
function destapa(){if(E.fase!=='oye'&&E.fase!=='escribe')return;E.fase='solucion';E.quien=null;if(!LEJOS){if(audio.ended)audio.currentTime=0;audio.play().catch(()=>{})}salva();pinta()}
// El corrector puede equivocarse: quien lleva la partida puede dar por buena una respuesta.
function daBuena(i){if(E.fase!=='solucion'||E.gana!==null||!E.mal.some(x=>x[0]===i))return;E.gana=i;E.eq[i].pt++;salva();pinta()}
function siguiente(){if(E.fase!=='solucion')return;if(!E.emp&&E.ronda<E.R){E.ronda++;return tema()}
  const j=juegan(),m=Math.max(...j.map(i=>E.eq[i].pt)),g=j.filter(i=>E.eq[i].pt===m);if(g.length===1){E.gana=g[0];return acaba()}E.emp=g;tema()}
function vistaAdivina(c,v){Object.assign(v,{juego:E.juego,ronda:E.ronda,R:E.R,emp:E.emp,quien:E.quien,no:E.no,gana:E.gana,gratis:E.gratis,mal:E.mal});if(c.t===null)return v;
  if(LEJOS&&E.fase!=='fin'){v.son=S(E.cur).p;v.para=E.fase==='escribe'}
  if(E.fase==='oye'||E.fase==='escribe')v.quedan=Math.max(0,(E.fin-Date.now())/1000);
  if(E.fase==='solucion')v.res={...carta(E.cur),u:S(E.cur).u};return v}
function recibeAdivina(c,d){const t=c.t;
  if(d.a==='pulsa')return pulsa(t);if(d.a==='paso')return rinde(t);
  if(d.a==='resp'){if(t===E.quien)responde(d.r);return}
  if(d.a==='falla'){if(LEJOS&&E.fase==='oye'&&!E.gratis){E.gratis=true;salva();pinta()}return}
  if(d.a==='otra'){if(E.fase==='oye'&&E.gratis)tema();return}
  if(d.a==='buena'){if(jefe(c))daBuena(d.t);return}
  if(d.a==='sigue'&&E.fase==='solucion'&&(t===E.gana||jefe(c)||E.gana===null||!conectado(E.gana)))siguiente()}

/* ---------- sala y móviles ---------- */
let peer=null,rele=[];const con=new Set();
const conectado=i=>[...con].some(c=>c.t===i&&c.open&&Date.now()-c.visto<VIVO);
const enlace=()=>(location.protocol==='file:'?WEB:location.href.replace(/[^/]*([?#].*)?$/,''))+'movil.html?v=9#'+sala.code;
const nuevoCodigo=()=>[...crypto.getRandomValues(new Uint8Array(5))].map(b=>'ABCDEFGHJKMNPQRSTUVWXYZ'[b%23]).join('');
function abreSala(){sala={code:nuevoCodigo(),eq:[],jug:{}};guarda('sala',sala);red();pinta()}
// Cada móvil que escribe por el mensajero se trata como una conexión más.
function abreRele(url){const cod=sala.code,m=new Mensajero(url,`eldial/${cod}/tv`,()=>{estado='';pinta()},o=>{if(!sala||sala.code!==cod||!rele.includes(m)||typeof o?.de!=='string'||!/^[a-z0-9]{8,20}$/.test(o.de)||!o.d||typeof o.d!=='object')return;
    let c=[...con].find(c=>c.m===m&&c.de===o.de);if(!c){if(con.size>60)return;c={m,de:o.de,t:null,open:true,send:d=>m.envia(`eldial/${cod}/m/${o.de}`,d),close(){this.open=false}};con.add(c)}
    c.visto=Date.now();if(!c.pid&&o.d.a!=='hola')return c.send({k:'quien'});recibe(c,o.d)},
  ()=>{const i=rele.indexOf(m);if(i<0)return;rele.splice(i,1);for(const c of con)if(c.m===m)con.delete(c);setTimeout(()=>{if(sala?.code===cod)abreRele(url)},m.oido?600:4000)});rele.push(m)}
const cierraRele=()=>{const r=rele;rele=[];r.forEach(m=>m.cierra())};
function red(){cierraRele();con.clear();if(!sala)return;estado='Abriendo la sala…';MENSAJEROS.forEach(abreRele);directa()}
function directa(){peer?.destroy();for(const c of con)if(!c.m)con.delete(c);if(!sala)return;const p=peer=new Peer('el-dial-'+sala.code.toLowerCase());
  const mio=()=>peer===p;
  p.on('open',()=>{});
  p.on('disconnected',()=>setTimeout(()=>{if(mio()&&!p.destroyed&&p.disconnected)p.reconnect()},2500));
  p.on('error',e=>{if(!mio()||e.type==='peer-unavailable'||e.type==='webrtc')return;
    if(p.destroyed||e.type==='unavailable-id')setTimeout(()=>{if(mio())directa()},4000)});
  p.on('connection',c=>{c.t=null;c.visto=Date.now();con.add(c);c.on('data',d=>{c.visto=Date.now();if(mio()&&d&&typeof d==='object')recibe(c,d)});c.on('close',()=>{con.delete(c);if(mio())pinta()});c.on('error',()=>{})})}
function cierraSala(){cierraRele();const p=peer;peer=null;p?.destroy();con.clear();sala=null;estado='';guarda('sala',null)}
function quitaEquipo(i){sala.eq.splice(i,1);for(const k in sala.jug){if(sala.jug[k]===i)delete sala.jug[k];else if(sala.jug[k]>i)sala.jug[k]--}for(const c of con)c.t=sala.jug[c.pid]??null;guarda('sala',sala);pinta()}
const corta=(s,n)=>String(s??'').trim().slice(0,n);
const hechas=new Set();
function recibe(c,d){
  // El móvil dice cuál fue la última pantalla que recibió: si va atrasado, se le reenvía.
  if(d.a==='ping'){if(c.pid&&d.r!==c.r)manda(c);else c.send({k:'pong'});return}
  // Cada jugada se confirma y solo cuenta una vez, aunque el móvil la repita.
  if(d.id){c.send({k:'ok',id:d.id});const h=c.pid+d.id;if(hechas.has(h))return;hechas.add(h);if(hechas.size>3000)hechas.delete(hechas.values().next().value)}
  if(d.a==='hola'){c.pid=corta(d.pid,40);for(const o of con)if(o!==c&&o.pid===c.pid){con.delete(o);o.close()}c.t=sala.jug[c.pid]??null;pinta();return}
  if(!c.pid)return;const une=t=>{sala.jug[c.pid]=c.t=t;guarda('sala',sala);pinta()};
  if(d.a==='crear'){const n=corta(d.n,18);if(E||!n||c.t!==null)return;const j=sala.eq.findIndex(x=>nor(x)===nor(n)&&x);if(j>=0)return une(j);if(sala.eq.length>=8)return;sala.eq.push(n);return une(sala.eq.length-1)}
  if(d.a==='unir'){if(sala.eq[d.t]!==undefined)une(d.t);return}
  if(d.a==='cambiar'){delete sala.jug[c.pid];c.t=null;guarda('sala',sala);pinta();return}
  if(c.t===null)return;
  if(d.a==='empieza'){if(!E&&jefe(c))empieza();return}
  if(d.a==='juego'){if(!E&&jefe(c)&&(d.j==='dial'||d.j==='adivina')){conf.juego=d.j;guarda('conf2',{...conf,modo:LEJOS?'lejos':conf.modo});pinta()}return}
  // Un botón pulsado justo cuando otro falla vale igual: es la misma canción.
  if(E?.juego&&E.fase==='oye'&&(d.a==='pulsa'||d.a==='paso')&&d.s===String(d.s).match(/^\d+oye\d?$/)?.[0]&&parseInt(d.s)===E.num)return recibeAdivina(c,d);
  if(!E||d.s!==clave())return;
  if(d.a==='sala'){if(E.fase==='fin'&&jefe(c)){E=null;guarda('partida2',null);pinta()}return}
  if(d.a==='revancha'){if(E.fase==='fin'&&jefe(c))empieza();return}
  if(E.juego)return recibeAdivina(c,d);
  if(LEJOS){
    if(d.a==='falla'){if(E.fase==='coloca'&&!E.gratis){E.gratis=true;salva();pinta()}return}
    if(d.a==='salta')return salta(c.t)}
const mio=c.t===E.turno,pos=Number.isInteger(d.pos)&&d.pos>=0&&d.pos<=act().c.length?d.pos:null;
  if(E.fase==='coloca'&&mio){
    if(pos!==null)E.pos=pos;
    if(d.a==='fija')return fija();if(d.a==='otra')return otra();if(d.a==='repite')return repite();if(d.a==='alterna')return alterna();
    salva();if(d.a==='mueve')pinta();return}
  if(E.fase==='interfiere'&&pueden().includes(c.t)){
    if(d.a==='interfiere'&&pos!==null&&!ocupados().includes(pos)){foto();E.eq[c.t].p--;E.steals.push({t:c.t,pos})}else if(d.a==='paso')E.paso.push(c.t);else return pinta();
    if(!pueden().length)resuelve();salva();return pinta()}
  if(d.a==='anio')return ponAnio(c.t,d.y);
  if(d.a==='sigue'&&((E.fase==='resultado'&&(mio||LEJOS&&!conectado(E.turno)))||(E.fase==='finalres'&&E.emp.includes(c.t))))sigue()}
const jefe=c=>LEJOS?c.pid===dueno:c.t===0;
// Si a alguien se le va la conexión, los demás pueden seguir sin esperarle.
function salta(t){if(E.fase==='coloca'&&t!==E.turno&&!conectado(E.turno)){E.fase='resultado';E.gana=null;E.saltado=true;salva();sigue()}
  else if(E.fase==='final'){const q=E.emp.filter(conectado);if(!q.length||q.length===E.emp.length)return;E.emp=q;if(q.length===1){E.gana=q[0];return acaba()}if(q.every(i=>E.anios[i]))return descubreFinal();salva();pinta()}}
function anfitriona(pid,cod){dueno=pid;conf.modo='movil';const s=lee('sala',null);if(cod&&s?.code===cod){sala=s;E=lee('partida2',null);if(E?.fin)E.fin=Date.now()+ESPERA*1000;red();pinta()}else{guarda('partida2',null);abreSala()}return sala.code}
if(LEJOS){let ido=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)ido=Date.now();else if(ido&&Date.now()-ido>4000){if(E?.fin)E.fin=Date.now()+ESPERA*1000;[...rele].forEach(m=>m.cierra())}})}
const carta=id=>{const s=S(id);return{y:s.y,t:s.t,a:s.a,...(LEJOS?{i:s.art}:{})}};
// Lo que ve cada móvil. La canción que suena no se manda hasta descubrirla.
function vista(c){const v={k:'v',t:c.t,sala:sala.code,jefe:jefe(c),lejos:LEJOS,eq:sala.eq.map((n,i)=>({n,on:conectado(i),...(E?{p:E.eq[i].p,c:E.juego?E.eq[i].pt:E.eq[i].c.length}:{})}))};
  if(!E)return{...v,fase:'sala',s:'sala',juego:conf.juego};
  if(E.juego)return vistaAdivina(c,Object.assign(v,{fase:E.fase,s:clave()}));
  Object.assign(v,{fase:E.fase,s:clave(),ronda:E.ronda,R:E.R,pilas:!!E.pilas,turno:E.turno,gana:E.gana});if(c.t===null)return v;
  const mio=c.t===E.turno;if(LEJOS&&E.fase!=='fin'){v.son=S(E.cur).p;v.caido=E.fase==='final'?E.emp.some(i=>!conectado(i)):!conectado(E.turno)}
  if(E.fase==='coloca'||E.fase==='interfiere'){v.dial=E.eq[E.fase==='coloca'&&!LEJOS?c.t:E.turno].c.map(carta);v.pos=E.pos;v.marcas=[[E.pos,E.turno],...E.steals.map(s=>[s.pos,s.t])];if(LEJOS&&!mio)v.mias=E.eq[c.t].c.map(carta);if(E.fase==='interfiere')v.quedan=Math.max(0,Math.ceil((E.fin-Date.now())/1000));v.gratis=E.gratis;v.ocup=ocupados();v.puede=E.fase==='interfiere'&&pueden().includes(c.t);v.hecho=E.steals.some(s=>s.t===c.t)}
  if(E.fase==='resultado'){v.res={...carta(E.cur),u:S(E.cur).u};v.dial=E.eq[LEJOS?E.gana??E.turno:c.t].c.map(carta)}
  if(E.fase==='final'){v.emp=E.emp;v.puesto=E.anios[c.t]??null;v.listos=Object.keys(E.anios).map(Number)}
  if(E.fase==='finalres'){v.emp=E.emp;v.anios=E.anios;v.res=carta(E.cur)}
  if(E.fase==='fin')v.dial=E.eq[c.t].c.map(carta);
  return v}
function manda(c){try{const v=vista(c);v.r=c.r=(c.r||0)+1;c.send(v)}catch{}}
// El mensajero pierde alguno si van muy seguidos: cada pantalla se manda otra vez al momento.
let eco=0;const aTodos=()=>{if(sala)for(const c of con)if(c.open&&c.pid)manda(c)};
function reparte(){aTodos();clearTimeout(eco);eco=setTimeout(()=>{aTodos();if(E?.juego)eco=setTimeout(aTodos,450)},350)}
let vivos='';
setInterval(()=>{if(!sala)return;for(const c of con)if(c.m&&Date.now()-c.visto>25000)con.delete(c);const hay=rele.some(m=>m.ok)||peer?.open;if(!hay&&!estado){estado='Sin conexión para los móviles. Reintentando…';pinta()}else if(hay&&estado){estado='';pinta()}const v=sala.eq.map((_,i)=>+conectado(i)).join();if(v!==vivos){vivos=v;pinta()}
  if(E?.juego)return;
  if(E?.movil&&E.fase==='interfiere'){const q=Math.ceil((E.fin-Date.now())/1000),r=document.getElementById('reloj');if(q<=0||!pueden().length)cambia(resuelve);else if(r)r.textContent=q}},500);

// Relojes de «Adivina la canción». A quien escribe se le deja un margen para que llegue lo que mandó en el último segundo.
setInterval(()=>{if(!E?.juego||E.fase!=='escribe'&&!(E.fase==='oye'&&E.movil))return;const q=Math.ceil((E.fin-Date.now())/1000),r=document.getElementById('reloj');if(r)r.textContent=Math.max(0,q);
  if(E.fase==='escribe'){if(q<=(E.movil?-3:0))responde(document.getElementById('resp')?.value||'')}else if(q<=0||!libres().length&&E.eq.some((_,i)=>conectado(i)))destapa()},300);

/* ---------- pantalla ---------- */
function pantallaAdivina(){const s=S(E.cur),bot=(t,f,c='')=>`<button class="${c}" onclick="${f}">${t}</button>`,nom=i=>esc(E.eq[i].n),reloj=`<span id="reloj" class="reloj">${Math.max(0,Math.ceil((E.fin-Date.now())/1000))}</span>`;let cab,man='';
  const oye=`<button id="bplay" onclick="alterna()"><span>${audio.paused?'Escuchar':'Pausa'}</span></button>`+bot('Repetir','repite()');
  if(E.fase==='oye')cab=`<div class="esc"><p class="grande">¿Qué canción es? ${E.movil?reloj:''}</p><p class="sub">${E.mal.length?`No es «${esc(E.mal.at(-1)[1])}». `:''}${E.movil?'El primero que pulse en su móvil, escribe el título.':'El primero que pulse su número en el teclado, escribe el título.'}</p></div>`,man=oye+(E.gratis?bot('No carga: cambiar canción','tema()'):'')+bot('Nadie la sabe','destapa()');
  else if(E.fase==='escribe')cab=`<div class="esc"><p class="grande">Responde ${nom(E.quien)} ${reloj}</p>${E.movil?'<p class="sub">Está escribiendo el título en su móvil.</p>':`<form class="resp" onsubmit="event.preventDefault();responde(document.getElementById('resp').value)"><input id="resp" maxlength="60" autocomplete="off" spellcheck="false" aria-label="Título de la canción" placeholder="Título de la canción"><button class="pri">Responder</button></form>`}</div>`;
  else if(E.fase==='solucion'){cab=`<div class="esc sol"><img alt="" src="${s.art.replace('100x100','300x300')}"><div><p class="tit">${esc(s.t)}</p><p class="art">${esc(s.a)}, ${s.y}</p></div><p class="vd ${E.gana===null?'no':''}">${E.gana===null?'Nadie la acierta':`¡Bien!<br>Punto para ${nom(E.gana)}`}</p></div>`;
    man=oye+(E.gana===null?E.mal.map(([i,r])=>bot(`Dar por buena «${esc(r)}» (${nom(i)})`,`daBuena(${i})`)).join(''):'')+bot(E.emp||E.ronda===E.R?'Continuar':'Siguiente canción','siguiente()','pri')}
  else cab=`<div class="esc"><p class="grande">Gana ${nom(E.gana)}</p></div>`,man=bot('Otra partida','empieza()','pri')+bot('Cambiar juego o jugadores','E=null;pinta()');
  const dice=i=>E.fase==='oye'||E.fase==='escribe'?E.quien===i?'Escribiendo…':E.emp&&!E.emp.includes(i)?'Fuera del desempate':E.no.includes(i)?E.mal.some(x=>x[0]===i)?'Ha fallado':'No la sabe':E.movil&&!conectado(i)?'Sin móvil':E.movil?'Puede pulsar':`Tecla ${i+1}`:'';
  $.innerHTML=`<div class="barra"><span class="marca">El Dial <small>${E.fase==='fin'?'Final':E.emp?'Desempate: gana el primero que acierte':`Canción ${E.ronda} de ${E.R}`}</small></span><span>${E.movil&&E.fase!=='fin'?'<button class="min" onclick="verQR()">Ver QR</button>':''}<button class="min" onclick="pantalla()">Pantalla completa</button><button class="min" onclick="salir()">Salir</button></span></div>${aviso||E.movil&&estado?`<p class="aviso" role="status">${aviso||estado}</p>`:''}<div class="medio">${cab}<div class="mandos">${man}</div><div class="puntos">${E.eq.map((e,i)=>{const p=E.fase==='oye'&&!E.movil&&libres().includes(i),T=p?'button':'div';return `<${T} class="ta ${E.quien===i||E.gana===i?'mejor':''} ${dice(i)&&E.quien!==i&&!libres().includes(i)?'fuera':''}" ${p?`onclick="pulsa(${i})"`:''}><b>${esc(e.n)}</b><strong>${e.pt}</strong><span>${dice(i)||(e.pt===1?'punto':'puntos')}</span></${T}>`}).join('')}</div></div>`;
  if(E.fase==='escribe'&&!E.movil)document.getElementById('resp').focus()}
const eligeJuego=()=>`<div class="modo dosj" role="group" aria-label="Juego">${[['dial','Ordena por años'],['adivina','Adivina la canción']].map(([k,t])=>`<button aria-pressed="${conf.juego===k}" onclick="conf.juego='${k}';guarda('conf2',conf);pinta()">${t}</button>`).join('')}</div>`;
// ¿Lo lleva un móvil? Si se desconecta, el ordenador recupera los mandos de ese turno.
const remoto=()=>E.movil&&conectado(E.turno);
const pilas=p=>`<span class="pilas" role="img" aria-label="${p} pilas">${[...Array(MAXP)].map((_,k)=>`<i class="${k<p?'on':''}"></i>`).join('')}</span>`;
function marcador(){const f=E.fase==='final'||E.fase==='finalres';return `<div class="equipos">${E.eq.map((e,i)=>`<div class="eq ${(f?E.emp.includes(i):i===E.turno)?'act':''}"><b>${esc(e.n)}${E.movil&&!conectado(i)?' <small>sin móvil</small>':''}</b><div class="pts"><span>${e.c.length} ${e.c.length===1?'canción':'canciones'}</span>${E.pilas?pilas(e.p):''}</div></div>`).join('')}</div>`}
const musica=()=>`<div class="tiempo"><i id="t"></i></div><div class="mandos"><button id="bplay" onclick="alterna()"><span>${audio.paused?'Escuchar':'Pausa'}</span><kbd>Espacio</kbd></button><button onclick="repite()">Desde el principio<kbd>R</kbd></button>`;
const ficha=(s,v)=>`<div class="res"><img alt="" src="${s.art.replace('100x100','600x600')}"><div class="anio">${s.y}</div><div><p class="tit">${esc(s.t)}</p><p class="art">${esc(s.a)}</p><p class="ver">${v}</p>${s.u?`<a href="${s.u}" target="_blank" rel="noopener">Escuchar entera en Apple Music</a>`:''}</div></div>`;
// Una fila fija por jugador con sus canciones; la que suena es la ficha «?» en la fila de quien juega.
const robo=k=>E.st!==null&&E.sp===k?E.st:E.steals.find(s=>s.pos===k)?.t??null;
function filas(){const N=E.eq.length,max=Math.max(...E.eq.map(e=>e.c.length))+1,toca=E.fase==='coloca'&&!remoto();
  return `<div class="filas ${N>4||max>8?'mini':''}" style="--n:${max}">${E.eq.map((e,i)=>{const a=i===E.turno&&E.fase!=='fin',q=a&&(E.fase==='coloca'||E.fase==='interfiere'),mal=a&&E.fase==='resultado'&&E.gana!==E.turno,roba=q&&E.st!==null;
    const ficha=(id,cl)=>{const s=S(id);return `<div class="fic ${cl}"><img alt="" src="${s.art.replace('100x100','200x200')}" onerror="this.remove()"><strong>${s.y}</strong><span>${esc(s.t)}</span></div>`};
    const en=k=>q?E.pos===k?'<div class="fic duda"><strong>?</strong></div>':robo(k)!==null?`<div class="fic duda ladron"><strong>?</strong><span>${esc(E.eq[robo(k)].n)}</span></div>`:toca||roba?`<button class="aqui" aria-label="Poner en el hueco ${k+1}" onclick="elige(${k})">+</button>`:'':mal&&E.pos===k?ficha(E.cur,'mala'):'';
    return `<div class="jug ${a||E.fase==='fin'&&i===E.gana?'act':''}"><div class="quien"><b>${esc(e.n)}</b><span>${e.c.length} ${e.c.length===1?'canción':'canciones'}${E.movil&&!conectado(i)?' · sin móvil':''}</span>${E.pilas?pilas(e.p):''}</div><div class="tira">${en(0)}${e.c.map((id,k)=>ficha(id,E.fase==='resultado'&&id===E.cur?'nueva':'')+en(k+1)).join('')}</div></div>`}).join('')}</div>`}
function sencilla(){const s=S(E.cur),a=act(),rem=remoto(),bot=(t,f,c='')=>`<button class="${c}" onclick="${f}">${t}</button>`;let cab,man='';
  if(E.fase==='fin')cab=`<div class="esc"><p class="grande">Gana ${esc(E.eq[E.gana].n)}</p></div>`,man=bot('Otra partida','empieza()','pri')+bot('Cambiar jugadores','E=null;pinta()');
  else{const oye=`<button id="bplay" onclick="alterna()"><span>${audio.paused?'Escuchar':'Pausa'}</span></button>`+bot('Repetir','repite()');
    if(E.fase==='coloca')cab=`<div class="esc"><p class="grande">Le toca a ${esc(a.n)}</p><p class="sub">¿Entre qué años va la canción que suena? ${rem?'Elígelo en tu móvil.':'Toca un hueco de tu fila y confirma.'}</p></div>`,man=oye+(E.gratis?bot('No carga: cambiar canción','otra()'):!rem&&a.p>0&&E.pilas?bot('Cambiar canción (1 pila)','otra()'):'')+(rem?'':bot('Confirmar','fija()','pri'));
    else if(E.fase==='interfiere'){const l=E.st!==null?esc(E.eq[E.st].n):'';cab=`<div class="esc"><p class="grande">${l?`${l}, ¿dónde la pones tú?`:`¿Alguien se la roba a ${esc(a.n)}?`}${E.movil?` <span id="reloj" class="reloj">${Math.max(0,Math.ceil((E.fin-Date.now())/1000))}</span>`:''}</p><p class="sub">${l?`Toca otro hueco de la fila de ${esc(a.n)}.`:`Si creéis que falla, elegid otro hueco${E.movil?' en el móvil':''}. Cuesta 1 pila.`}</p></div>`;
      man=l?bot('Mejor no','deshace()')+bot('Confirmar','fijaInt()','pri'):oye+(E.movil?'':pueden().map(i=>bot(`Roba ${esc(E.eq[i].n)}`,`interfiere(${i})`)).join(''))+bot('Descubrir','cambia(resuelve)','pri')}
    else cab=`<div class="esc sol"><img alt="" src="${s.art.replace('100x100','300x300')}"><b class="anio">${s.y}</b><div><p class="tit">${esc(s.t)}</p><p class="art">${esc(s.a)}</p></div><p class="vd ${E.gana===null?'no':''}">${E.gana===null?`No iba ahí.<br>${esc(a.n)} no se la queda`:E.gana===E.turno?`¡Bien!<br>${esc(a.n)} se la queda`:`${esc(a.n)} falla.<br>¡${esc(E.eq[E.gana].n)} se la roba!`}</p></div>`,man=oye+bot(E.turno===E.eq.length-1&&E.ronda===E.R?'Ver resultado':'Siguiente','sigue()','pri')}
  $.innerHTML=`<div class="barra"><span class="marca">El Dial <small>${E.fase==='fin'?'Final':`Ronda ${E.ronda} de ${E.R}`}</small></span><span>${E.movil&&E.fase!=='fin'?'<button class="min" onclick="verQR()">Ver QR</button>':''}<button class="min" onclick="pantalla()">Pantalla completa</button><button class="min" onclick="salir()">Salir</button></span></div>${aviso||E.movil&&estado?`<p class="aviso" role="status">${aviso||estado}</p>`:''}${cab}${filas()}<div class="mandos">${man}</div>`}
function pinta(){reparte();if(LEJOS)return;if(!E)return conf.modo==='movil'&&sala?pintaSala():inicio();if(E.juego)return pantallaAdivina();if(!E.fase.startsWith('final'))return sencilla();let m='';const s=S(E.cur);
  if(E.fase==='final')m=`<div><p class="frase">Empate. Canción final</p><p class="sub">Es la misma para todos: gana quien más se acerque al año.${E.movil?' Escribidlo en secreto en el móvil.':' Apuntadlo en un papel y escribidlo aquí cuando lo tengáis todos.'}</p></div><div class="anios">${E.emp.map(i=>`<div class="ta"><b>${esc(E.eq[i].n)}</b>${E.movil&&conectado(i)?`<span>${E.anios[i]?'Listo':'Pensando'}</span>`:`<input type="number" inputmode="numeric" min="1900" max="2030" placeholder="Año" aria-label="Año de ${esc(E.eq[i].n)}" value="${E.anios[i]??''}" onchange="ponAnio(${i},+this.value)">`}</div>`).join('')}</div>${musica()}${E.movil&&E.emp.every(conectado)?'':'<button class="pri" onclick="descubreFinal()">Descubrir</button>'}</div>`;
  if(E.fase==='finalres')m=`${ficha(s,E.gana!==null?`${esc(E.eq[E.gana].n)} es quien más se acerca`:'Siguen empatados: otra canción')}<div class="anios">${E.emp.map(i=>{const d=Math.abs(E.anios[i]-s.y);return `<div class="ta ${E.cerca.includes(i)?'mejor':''}"><b>${esc(E.eq[i].n)}</b><strong>${E.anios[i]}</strong><span>${d?`A ${d} ${d===1?'año':'años'}`:'Año exacto'}</span></div>`}).join('')}</div>${musica()}<button class="pri" onclick="sigue()">${E.gana!==null?'Ver ganador':'Otra canción final'}<kbd>Intro</kbd></button></div>`;
  const r=E.fase.startsWith('final')?'Desempate':`Ronda ${E.ronda} de ${E.R}`;
  $.innerHTML=`<div class="barra"><span class="marca">El Dial <small>${r}</small></span><span>${E.movil?'<button class="min" onclick="verQR()">Conectar un móvil</button>':''}<button class="min" onclick="deshace()" ${hist.length?'':'disabled'}>Deshacer</button><button class="min" onclick="pantalla()">Pantalla completa<kbd>F</kbd></button><button class="min" onclick="salir()">Salir</button></span></div>${marcador()}<div class="medio ${E.fase==='resultado'||E.fase==='finalres'?'r':''}">${aviso||E.movil&&estado?`<p class="aviso" role="status">${aviso||estado}</p>`:''}${m}</div>`}
function salir(){audio.pause();pedido++;E=null;pinta()}
function pantalla(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}
function qr(){const q=qrcode(0,'M');q.addData(enlace());q.make();return q.createSvgTag({cellSize:8,margin:16,scalable:true})}
const invita=()=>`<div class="qr">${qr()}</div><p class="sub" style="text-align:left">O entra en <b>${esc(enlace().replace(/^https?:\/\//,'').replace(/#.*/,''))}</b><br>con el código <b class="cod">${sala.code}</b></p>`;
function verQR(){const d=document.getElementById('dqr');d.innerHTML=`<h2>Conectar un móvil</h2>${invita()}<button class="pri" onclick="this.closest('dialog').close()">Cerrar</button>`;d.showModal()}
function pintaSala(){const n=sala.eq.length;$.innerHTML=`<div class="barra"><span class="marca">El Dial</span><span><button class="min" onclick="pantalla()">Pantalla completa<kbd>F</kbd></button><button class="min" onclick="cierraSala();pinta()">Salir</button></span></div><div class="ini"><div class="invita"><h2>Escanead el código con el móvil</h2>${invita()}</div>
  <div class="panel">${eligeJuego()}<h2>Jugadores</h2>${estado?`<p class="aviso" style="text-align:left" role="status">${estado}</p>`:''}${n?sala.eq.map((x,i)=>`<div class="fila"><i style="background:${COL[i]}"></i><b>${esc(x)}</b><span>${conectado(i)?'Conectado':'Sin conexión'}</span><button class="min" aria-label="Quitar ${esc(x)}" onclick="quitaEquipo(${i})">✕</button></div>`).join(''):'<p class="sub" style="text-align:left">Aún no hay nadie. Cada uno entra con su móvil y pone su nombre.</p>'}
  <button class="pri" style="font-size:1.6rem" onclick="empieza()" ${n<2?'disabled':''}>${n<2?'Faltan jugadores (mínimo 2)':'Empezar partida'}</button></div></div>`}
function inicio(){const p=lee('partida2',null),mov=conf.modo==='movil',lej=conf.modo==='lejos',adi=conf.juego==='adivina',o=(l,v)=>l.map(([k,t])=>`<option value="${k}" ${k==v?'selected':''}>${t}</option>`).join(''),dec=[1950,1960,1970,1980,1990,2000,2010,2020];
  $.innerHTML=`<div class="ini"><div><h1>El Dial</h1><p style="margin-top:1rem">${adi?'Suena una canción. El primero que pulse, escribe el título.':'Suena una canción. ¿Va antes o después de las que ya tienes?'}</p><ol>${adi?`<li>Suena la misma canción para todos. Quien la reconozca, ${mov||lej?'pulsa el botón de su móvil':'pulsa su número en el teclado'}.</li><li>La música se para y tiene ${ESCRIBE} segundos para escribir el título. Las tildes y las pequeñas erratas no cuentan.</li><li>Si acierta, gana un punto. Si falla, la música sigue y pueden probar los demás.</li><li>Gana quien tenga más puntos. Si hay empate, gana el primero de los empatados que acierte otra.</li>`:`<li>Cada uno empieza con una canción, y todos juegan las mismas rondas.</li><li>Por turnos, suena una canción y eliges entre cuáles de las tuyas va por su año. Si aciertas, te la quedas; si no, se descarta.</li>${conf.pilas?'<li>Tienes 2 pilas para toda la partida. Gasta una para cambiar de canción, o para robar la de otro si crees que la ha puesto mal.</li>':''}<li>Gana quien tenga más canciones. Si hay empate, suena una igual para todos y gana quien más se acerque al año.</li>`}</ol><p class="cred">Fragmentos y portadas por cortesía de Apple Music. Juego independiente, sin relación con Apple.</p></div>
  <div class="panel">${eligeJuego()}<div class="modo" role="group" aria-label="Cómo jugar"><button aria-pressed="${mov}" onclick="conf.modo='movil';pinta()">En la tele, con móviles</button><button aria-pressed="${lej}" onclick="conf.modo='lejos';pinta()">A distancia</button><button aria-pressed="${!mov&&!lej}" onclick="conf.modo='teclado';pinta()">Solo un ordenador</button></div><p class="cred" style="margin:0">${mov?`En la tele suena la música y se ven ${adi?'los puntos':'las canciones de todos'}. Cada uno juega con su móvil.`:lej?'Cada uno en su casa y en su móvil, todos en la misma partida y en directo. Invitas con un enlace.':'Todos delante de la misma pantalla, con el teclado.'}</p>
  ${mov||lej?'':`<div><span class="lab">Equipos</span>${conf.equipos.map((n,i)=>`<div class="nom"><input aria-label="Nombre del equipo ${i+1}" maxlength="18" value="${esc(n)}" onchange="conf.equipos[${i}]=this.value.trim()||'Equipo ${i+1}'"><button aria-label="Quitar equipo ${i+1}" ${conf.equipos.length<2?'disabled':''} onclick="conf.equipos.splice(${i},1);pinta()">✕</button></div>`).join('')}
  <button style="margin-top:.6rem" ${conf.equipos.length>7?'disabled':''} onclick="conf.equipos.push('Equipo '+(conf.equipos.length+1));pinta()">Añadir equipo</button></div>`}
  <div class="dos"><label>Música<select onchange="conf.mezcla=this.value">${o([['todo','Mezcla'],['esp','En español'],['int','Internacional']],conf.mezcla)}</select></label>${adi?`<label>Canciones<select onchange="conf.temas=+this.value">${o([5,10,15,20,30].map(n=>[n,n+' canciones']),conf.temas)}</select></label>`:`<label>Rondas<select onchange="conf.rondas=+this.value">${o([3,4,5,6,7,8,9,10].map(n=>[n,n+' rondas']),conf.rondas)}</select></label>`}
  <label>Desde<select onchange="conf.desde=+this.value;if(conf.hasta<conf.desde)conf.hasta=conf.desde+9;pinta()">${o(dec.map(d=>[d,'Años '+d]),conf.desde)}</select></label><label>Hasta<select onchange="conf.hasta=+this.value;if(conf.desde>conf.hasta)conf.desde=conf.hasta-9;pinta()">${o(dec.map(d=>[d+9,'Años '+d]),conf.hasta)}</select></label></div>
  ${adi?'':`<label class="chk"><input type="checkbox" ${conf.pilas?'checked':''} onchange="conf.pilas=this.checked;pinta()"><span>Jugar con pilas<small>Sirven para cambiar de canción o robársela a otro.</small></span></label>`}
  <button class="pri" style="font-size:1.6rem" onclick="guarda('conf2',conf);${mov?'abreSala()':lej?`location.href='movil.html?v=9&crear=1'`:'empieza()'}">${mov||lej?'Crear partida':'Empezar partida'}</button>${p?`<button onclick="retoma()">Continuar la partida a medias</button>`:''}<button class="min" onclick="pantalla()">Pantalla completa</button></div></div>`}
function retoma(){E=lee('partida2',null);if(!E)return pinta();hist=[];if(E.fin)E.fin=Date.now()+ESPERA*1000;conf.modo=E.movil?'movil':'teclado';if(E.movil&&!peer){sala=lee('sala',null);if(sala)red()}if(!sala)E.movil=false;suena();pinta()}
addEventListener('keydown',e=>{if(/INPUT|SELECT/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return;const k=e.key;if(k==='f'||k==='F')return pantalla();if(!E||E.fase==='fin')return;
  if(E.juego&&!E.movil&&E.fase==='oye'&&/^[1-8]$/.test(k)&&+k<=E.eq.length){e.preventDefault();return pulsa(k-1)}
  if(E.juego&&k!==' '&&k!=='Enter'&&!/^r$/i.test(k)||E.fase==='escribe')return;
  if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();if(!(E.fase==='coloca'&&remoto()))mueve(k==='ArrowLeft'?-1:1)}
  else if(k===' '){e.preventDefault();if(!e.repeat)alterna()}else if(k==='r'||k==='R')repite();
  else if(k==='Enter'){if(e.target.tagName==='BUTTON'&&!e.target.classList.contains('hueco'))return;e.preventDefault();if(!e.repeat)document.querySelector('.mandos .pri')?.click()}});
// Que la pantalla no se apague durante la partida.
const despierta=()=>LEJOS||navigator.wakeLock?.request('screen').catch(()=>{});addEventListener('click',despierta,{once:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)despierta()});
pinta();
