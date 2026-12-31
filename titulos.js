/* ¿Lo que ha escrito alguien es el título? Perdona tildes, mayúsculas, artículos, paréntesis y alguna errata. */
const nor=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' y ').replace(/[^a-z0-9]+/g,' ').trim();
const junta=s=>{const w=nor(String(s).replace(/['’´`]/g,'')).split(' ').map(x=>x==='and'||x==='n'?'y':x),f=w.filter(x=>!/^(the|a|an|el|la|los|las|un|una)$/.test(x));return(f.length?f:w).join('')};
function erratas(a,b){let f=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const g=[i];for(let j=1;j<=b.length;j++)g[j]=Math.min(f[j]+1,g[j-1]+1,f[j-1]+(a[i-1]!==b[j-1]));f=g}return f[b.length]}
function acierta(dicho,s){const sin=s.t.replace(/\([^)]*\)/g,' ').trim(),den=[...s.t.matchAll(/\(([^)]*)\)/g)].map(m=>m[1]).filter(x=>junta(x).length>7);
  const buenos=[...new Set([s.t,sin,...den,s.t.split(':')[0]].map(junta).filter(Boolean))];
  // También vale con el artista puesto delante o detrás.
  const n=nor(dicho),ar=nor(s.a),r=[n];if(ar&&n!==ar&&(' '+n+' ').includes(' '+ar+' '))r.push((' '+n+' ').replace(' '+ar+' ',' ').replace(/ (de|by|del) *$/,'').trim());
  const otra=junta(dicho);if(!buenos.includes(otra)&&CANCIONES.some(c=>junta(c.t)===otra))return false;
  return[otra,...r.map(junta)].some(x=>x&&buenos.some(b=>{const L=b.length;if(erratas(x,b)<=(L<4?0:L<10?1:L<15?2:L<20?3:4))return true;
    return x.length>=8&&x.length>=L*.6&&b.includes(x)}))}
