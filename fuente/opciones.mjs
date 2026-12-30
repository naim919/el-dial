// Enseña las versiones que ofrece Apple: node opciones.mjs "Artista|Título" ...
for(const k of process.argv.slice(2)){const[a,t]=k.split('|');let r;
 for(let i=0;i<4;i++){try{const q=await fetch('https://itunes.apple.com/search?'+new URLSearchParams({term:a+' '+t,country:'ES',media:'music',entity:'song',limit:'60'}));if(q.ok){r=(await q.json()).results;break}}catch{}await new Promise(r=>setTimeout(r,8000))}
 console.log('==',k);const v=new Set();for(const x of r||[]){if(!x.previewUrl||!x.artistName.toLowerCase().includes(a.toLowerCase().split(' ')[0]))continue;const s=x.trackName+x.collectionName;if(v.has(s)||v.size>11)continue;v.add(s);console.log(x.trackId,x.releaseDate.slice(0,4),x.trackName,'|',x.artistName,'|',x.collectionName)}
 await new Promise(r=>setTimeout(r,1500))}
