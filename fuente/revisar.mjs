// Comprueba que cada audio responde y señala años o versiones sospechosas. Recuerda lo ya comprobado.
import fs from 'fs';
const l=Object.values(JSON.parse(fs.readFileSync('encontradas.json'))).filter(x=>x.p),F='ok.json';
const ok=new Set(fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):[]),q=l.filter(x=>!ok.has(x.p)),mal=[];
await Promise.all([...Array(8)].map(async()=>{for(let x;x=q.shift();){try{const r=await fetch(x.p,{method:'HEAD',signal:AbortSignal.timeout(10000)});if(r.ok)ok.add(x.p);else mal.push(x.a+' '+x.t+' '+r.status)}catch(e){mal.push(x.a+' '+x.t+' '+e.message)}}}));
fs.writeFileSync(F,JSON.stringify([...ok]));console.log('audios bien',ok.size,'mal',mal);
console.log('AÑO ANTERIOR EN APPLE');for(const x of l)if(x._y<x.y)console.log(x.y,x.a,'-',x.t,'| Apple',x._y,x._c);
console.log('VERSIÓN DUDOSA');const n=s=>s.toLowerCase().replace(/[^a-zà-ÿ0-9]/g,'');for(const x of l)if(x._m>=2||n(x._t)!==n(x.t)||n(x._a)!==n(x.a))console.log(x.t,'|',x._t,'|',x._a,'|',x._c,'|',x._y,x._m.toFixed(1));
