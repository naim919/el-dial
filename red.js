/* Mensajería por internet entre la tele y los móviles (MQTT sobre WebSocket, servidores públicos gratuitos).
   Funciona en cualquier red: cada aparato solo necesita internet. Por aquí pasan nombres y jugadas, nada más. */
const MENSAJEROS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];
const azar=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>(b%36).toString(36)).join('');
class Mensajero{
  constructor(url,tema,alAbrir,alRecibir,alCerrar){this.ok=false;this.fin=alCerrar;this.buf=new Uint8Array(0);
    try{this.ws=new WebSocket(url,'mqtt')}catch{return void setTimeout(()=>this.cierra())}
    const te=new TextEncoder(),td=new TextDecoder(),tx=s=>{const b=te.encode(s);return[b.length>>8,b.length&255,...b]};
    const paq=(tipo,cuerpo)=>{let n=cuerpo.length;const l=[];do{let b=n%128;n=n>>7;if(n)b|=128;l.push(b)}while(n);if(this.ws.readyState===1)this.ws.send(new Uint8Array([tipo,...l,...cuerpo]))};
    this.envia=(t,o)=>this.ok&&paq(0x30,[...tx(t),...te.encode(JSON.stringify(o))]);
    this.ws.binaryType='arraybuffer';this.ws.onopen=()=>paq(0x10,[...tx('MQTT'),4,2,0,40,...tx('eldial'+azar(12))]);
    this.ws.onclose=this.ws.onerror=()=>this.cierra();this.plazo=setTimeout(()=>this.ok||this.cierra(),8000);
    this.oido=Date.now();this.ws.onmessage=m=>{this.oido=Date.now();const n=new Uint8Array(m.data),b=new Uint8Array(this.buf.length+n.length);b.set(this.buf);b.set(n,this.buf.length);this.buf=b;
      for(;;){const d=this.buf;let i=1,l=0,k=1,x;do{if(i>=d.length)return;x=d[i++];l+=(x&127)*k;k*=128}while(x&128);if(d.length<i+l)return;const c=d.subarray(i,i+l);this.buf=d.slice(i+l);const tipo=d[0]>>4;
        if(tipo===2){if(c[1])return this.cierra();paq(0x82,[0,1,...tx(tema),0])}
        else if(tipo===9){if(c[2]===128)return this.cierra();this.ok=true;this.pul=setInterval(()=>{if(Date.now()-this.oido>35000)return this.cierra();paq(0xC0,[])},12000);alAbrir()}
        else if(tipo===3){const h=c[0]*256+c[1];let o;try{o=JSON.parse(td.decode(c.subarray(2+h)))}catch{continue}alRecibir(o)}}}}
  cierra(){if(this.muerto)return;this.muerto=true;this.ok=false;clearInterval(this.pul);clearTimeout(this.plazo);try{this.ws?.close()}catch{}this.fin?.()}
}
