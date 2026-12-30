// Aplica correcciones.json ("Artista|Título": id de Apple, o null para quitarla) sobre encontradas.json.
import fs from 'fs';
const c=JSON.parse(fs.readFileSync('correcciones.json')),o=JSON.parse(fs.readFileSync('encontradas.json')),ids=Object.values(c).filter(Boolean),m={};
for(let i=0;i<ids.length;i+=100)for(const x of(await(await fetch('https://itunes.apple.com/lookup?country=ES&id='+ids.slice(i,i+100))).json()).results)m[x.trackId]=x;
for(const[k,id]of Object.entries(c)){if(!o[k]){console.log('sin entrada',k);continue}if(!id){o[k].fuera=true;continue}const x=m[id];if(!x?.previewUrl){console.log('sin audio',k);continue}
 Object.assign(o[k],{id,p:x.previewUrl,art:x.artworkUrl100,u:x.trackViewUrl,_a:x.artistName,_t:x.trackName,_c:x.collectionName,_y:+x.releaseDate.slice(0,4),_m:0})}
fs.writeFileSync('encontradas.json',JSON.stringify(o,null,1));
