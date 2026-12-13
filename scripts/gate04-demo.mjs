import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const origin='http://localhost:5182';
function crc(b){let v=0xffffffff;for(const byte of b){v^=byte;for(let n=0;n<8;n++)v=(v>>>1)^(0xedb88320&-(v&1));}return (v^0xffffffff)>>>0;}
function chunk(name,data){const head=Buffer.alloc(4),sum=Buffer.alloc(4),bytes=Buffer.concat([Buffer.from(name),data]);head.writeUInt32BE(data.length);sum.writeUInt32BE(crc(bytes));return Buffer.concat([head,bytes,sum]);}
function png(width,height,variant=0){
 const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;
 const pixels=Buffer.alloc((width*4+1)*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const offset=y*(width*4+1)+1+x*4,grid=x%96<2||y%64<2,block=x>width*.55&&x<width*.88&&y>height*.22&&y<height*.78;
  pixels[offset]=Math.min(255,12+variant*9+(grid?28:0)+(block?24:0));pixels[offset+1]=Math.min(255,40+Math.floor(75*x/width)+(block?45:0));pixels[offset+2]=Math.min(255,75+Math.floor(80*y/height)+(block?32:0));pixels[offset+3]=255;
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
const gif=Buffer.concat([Buffer.from('47494638396101000100800000152f4d254e75000000','hex').subarray(0,19),Buffer.from('21ff0b4e45545343415045322e300301000000','hex'),Buffer.from('21f90400500000002c000000000100010000020244010021f90400500000002c00000000010001000002024c01003b','hex')]);
const login=await fetch(origin+'/api/portal/admin-session',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({pin:'654321'})});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0];
const stateResponse=await fetch(origin+'/api/site-admin/content',{headers:{cookie}});assert.equal(stateResponse.status,200);let etag=stateResponse.headers.get('etag');const initial=await stateResponse.json();
// Never replace a manual draft. The --gate04 simulator selects separate fictitious stores.
if(initial.draft.banners.length||initial.draft.products.length||initial.releases.length){console.log('Conteúdo já existente: nenhum rascunho ou publicação foi alterado.');process.exit(0);}
const recovery=resolve('../.local-recovery');await mkdir(recovery,{recursive:true});await writeFile(resolve(recovery,`gate04-demo-before-${Date.now()}.json`),JSON.stringify(initial,null,2));
async function upload(bytes,type='image/png',purpose='banner'){
 const r=await fetch(origin+'/api/site-admin/media',{method:'POST',headers:{cookie,origin,'if-match':etag,'content-type':type,'x-media-purpose':purpose},body:bytes});
 if(r.status!==201)throw Error(`Upload local recusado: ${r.status} ${await r.text()}`);etag=r.headers.get('etag');return (await r.json()).media.id;
}
const desktop=await upload(png(1200,360)),mobile=await upload(png(600,720,2)),art=await upload(png(1200,360,3)),logo=await upload(png(96,96,1),'image/png','logo'),privateArt=await upload(png(160,80,4)),animated=await upload(gif,'image/gif');
const content=structuredClone(initial.draft),now=Date.now();
const banner=(id,title,extra={})=>({id,kind:'structured',title,alt:title,enabled:true,order:0,durationMs:6500,transition:'fade',alignment:'left',fit:'cover',...extra});
content.banners=[
 banner('gate04-demo-structured','Campanha FICTÍCIA · Gestão conectada',{desktopMediaId:desktop,mobileMediaId:mobile,subtitle:'Demonstração do banner estruturado',description:'Dados exclusivos de homologação. Nenhuma operação financeira real.',buttonLabel:'Conhecer PDV ACS',destination:'https://pdvacs.acstech.dev.br/'}),
 banner('gate04-demo-art','Arte FICTÍCIA · Versões desktop e mobile',{kind:'art',desktopMediaId:art,mobileMediaId:mobile,destination:'https://ponto.acstech.dev.br/',order:1,durationMs:8000,transition:'slide'}),
 banner('gate04-demo-gif','GIF FICTÍCIO · Movimento opcional',{desktopMediaId:animated,posterMediaId:desktop,description:'Animação de homologação. A pausa e o movimento reduzido usam o pôster estático.',order:2,buttonLabel:'Conhecer No Bolso',destination:'https://nobolso.acstech.dev.br/'}),
 banner('gate04-demo-future','AGENDADA FICTÍCIA · Não deve aparecer agora',{desktopMediaId:privateArt,order:3,startsAt:new Date(now+2*60*60*1000).toISOString()}),
 banner('gate04-demo-expired','EXPIRADA FICTÍCIA · Não deve aparecer',{desktopMediaId:privateArt,order:4,endsAt:new Date(now-60000).toISOString()}),
 banner('gate04-demo-disabled','DESATIVADA FICTÍCIA · Não deve aparecer',{desktopMediaId:privateArt,order:5,enabled:false}),
];
content.products=[
 {id:'gate04-demo-pdv',name:'PDV ACS · DEMONSTRAÇÃO FICTÍCIA',description:'Identidade demonstrativa, não oficial. Exemplo de logomarca individual e imagem promocional.',enabled:true,order:0,logoMediaId:logo,promoMediaId:desktop,buttonLabel:'Acessar PDV ACS',commercialUrl:'https://pdvacs.acstech.dev.br/',distributions:[{id:'web-pdv',platform:'web',url:'https://pdvacs.acstech.dev.br/',officialSource:'https://pdvacs.acstech.dev.br/'}]},
 {id:'gate04-demo-ponto',name:'Tá no Ponto · DEMONSTRAÇÃO FICTÍCIA',description:'Exemplo sem logomarca oficial: a interface apresenta um placeholder neutro.',enabled:true,order:1,buttonLabel:'Acessar Tá no Ponto',commercialUrl:'https://ponto.acstech.dev.br/',distributions:[{id:'web-ponto',platform:'web',url:'https://ponto.acstech.dev.br/',officialSource:'https://ponto.acstech.dev.br/'}]},
 {id:'gate04-demo-bolso',name:'No Bolso · DEMONSTRAÇÃO FICTÍCIA',description:'Cadastro compartilhado entre os destaques e a central de aplicativos.',enabled:true,order:2,buttonLabel:'Acessar No Bolso',commercialUrl:'https://nobolso.acstech.dev.br/',distributions:[{id:'web-bolso',platform:'web',url:'https://nobolso.acstech.dev.br/',officialSource:'https://nobolso.acstech.dev.br/'}]},
];
const saved=await fetch(origin+'/api/site-admin/content',{method:'PUT',headers:{cookie,origin,'if-match':etag,'content-type':'application/json'},body:JSON.stringify({content})});assert.equal(saved.status,200,await saved.clone().text());etag=saved.headers.get('etag');
const published=await fetch(origin+'/api/site-admin/publish',{method:'POST',headers:{cookie,origin,'if-match':etag}});assert.equal(published.status,201,await published.clone().text());
const publicResponse=await (await fetch(origin+'/api/site-content')).json();assert.equal(publicResponse.content.banners.length,3);assert.equal(publicResponse.content.products.length,3);
assert.equal((await fetch(origin+'/api/site-media/'+privateArt)).status,404);
console.log('Demonstração FICTÍCIA criada e publicada somente no simulador Gate 04: 3 banners elegíveis, 3 produtos, agenda/expiração/desativação privadas e 3 links web confirmados.');
