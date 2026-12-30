// Pasa lo encontrado al archivo que lee el juego.
import fs from 'fs';
const d=new URL('.',import.meta.url).pathname;
const l=Object.values(JSON.parse(fs.readFileSync(d+'encontradas.json'))).filter(x=>x.p&&!x.fuera).map(({y,a,t,l,id,p,art,u})=>({id,y,a,t,l,p,art,u:(u||'').replace(/&uo=\d+/,'')}));
fs.writeFileSync(d+'../canciones.js','const CANCIONES='+JSON.stringify(l).replace(/\},\{/g,'},\n{')+';\n');console.log(l.length);
