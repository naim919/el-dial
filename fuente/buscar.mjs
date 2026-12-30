// Busca cada canción en el buscador público de Apple y guarda su fragmento de 30 s.
import fs from 'fs';
const N='encontradas.json', out=fs.existsSync(N)?JSON.parse(fs.readFileSync(N)):{};
const n=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,'y').replace(/[^a-z0-9]/g,'');
const base=s=>n(s.replace(/\(.*?\)|\[.*?\]/g,'').replace(/ - .*/,''))||n(s);
const malo=/karaoke|tribute|live|directo|vivo|remix|cover|instrumental|acoustic|acústic|acustic|sped|slowed|demo|re-?recorded|unplugged|concierto|concert|mixed|mix\b|homenaje|medley|session at|rehearsal|sinf[oó]nic|orchest|versi[oó]n/i;
let lang; const lista=[];
for(const l of fs.readFileSync('canciones.txt','utf8').split('\n')){ if(l[0]==='#'){lang=l.slice(1);continue} if(!l.trim())continue; const [y,a,t]=l.split('|'); lista.push({y:+y,a,t,l:lang}); }
const zz=ms=>new Promise(r=>setTimeout(r,ms));
for(const s of lista){ const k=s.a+'|'+s.t; if(out[k]?.p){Object.assign(out[k],s);continue}
  let r; for(let i=0;i<8;i++){ try{ const q=await fetch('https://itunes.apple.com/search?'+new URLSearchParams({term:s.a.replace('*','')+' '+s.t.replace(/[()]/g,''),country:'ES',media:'music',entity:'song',limit:'50'})); if(q.ok){r=(await q.json()).results;break} }catch{} await zz(20000); }
  const c=(r||[]).filter(x=>x.previewUrl&&(n(x.artistName).includes(n(s.a).replace(/^the/,''))||n(s.a).includes(n(x.artistName)))&&(base(x.trackName)===base(s.t)||n(x.trackName).startsWith(base(s.t))))
   .map(x=>({x,m:(malo.test(x.trackName.replace(s.t,''))?10:0)+(malo.test(x.collectionName||'')?5:0)+(base(x.trackName)===base(s.t)?0:2)+Math.min(3,Math.abs(+x.releaseDate.slice(0,4)-s.y)/10)})).sort((p,q)=>p.m-q.m)[0];
  out[k]=c?{...s,id:c.x.trackId,p:c.x.previewUrl,art:c.x.artworkUrl100,u:c.x.trackViewUrl,_a:c.x.artistName,_t:c.x.trackName,_c:c.x.collectionName,_y:+c.x.releaseDate.slice(0,4),_m:c.m}:{...s};
  fs.writeFileSync(N,JSON.stringify(out,null,1)); if(!c)console.log('NO',k,(r||[]).length); await zz(3000); }
console.log('FIN',Object.values(out).filter(x=>x.p).length,'de',lista.length);
