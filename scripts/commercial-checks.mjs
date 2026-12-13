import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
function crc(b){let v=0xffffffff;for(const byte of b){v^=byte;for(let n=0;n<8;n++)v=(v>>>1)^(0xedb88320&-(v&1));}return (v^0xffffffff)>>>0;}
function chunk(type,data){const head=Buffer.alloc(4),sum=Buffer.alloc(4),bytes=Buffer.concat([Buffer.from(type),data]);head.writeUInt32BE(data.length);sum.writeUInt32BE(crc(bytes));return Buffer.concat([head,bytes,sum]);}
export function testPng(){const header=Buffer.alloc(13);header.writeUInt32BE(1,0);header.writeUInt32BE(1,4);header[8]=8;header[9]=6;return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(Buffer.from([0,200,100,50,255]))),chunk('IEND',Buffer.alloc(0))]);}
export async function runCommercialChecks({dispatch,commercialStores,origin,records,storeNames}){
 const financeBefore=JSON.stringify([...records]);
 const send=(path,method='GET',data,headers={})=>dispatch(new Request(origin+path,{method,headers:{origin,'content-type':'application/json',...headers},body:data===undefined?undefined:JSON.stringify(data)}));
 assert.equal((await send('/api/site-admin/content')).status,401);
 const login=await send('/api/portal/admin-session','POST',{pin:'654321'});const cookie=login.headers.get('set-cookie').split(';')[0];
 const state=await send('/api/site-admin/content','GET',undefined,{cookie});assert.equal(state.status,200);let etag=state.headers.get('etag');const content=(await state.json()).draft;
 const upload=await dispatch(new Request(origin+'/api/site-admin/media',{method:'POST',headers:{cookie,origin,'if-match':etag,'content-type':'image/png'},body:testPng()}));assert.equal(upload.status,201);etag=upload.headers.get('etag');const id=(await upload.json()).media.id;
 assert.equal((await send('/api/site-media/'+id)).status,404);
 assert.equal((await send('/api/site-admin/media/'+id,'GET',undefined,{cookie})).status,200);
 content.banners=[{id:'ficticia',kind:'structured',title:'Campanha ficticia',alt:'Teste local',desktopMediaId:id,enabled:true,order:1,durationMs:6500,transition:'fade',alignment:'left',fit:'cover'}];
 content.products=[{id:'produto-ficticio',projectRef:'artran',enabled:true,order:0,distributions:[]}];
 const save=async()=>{const r=await send('/api/site-admin/content','PUT',{content},{cookie,'if-match':etag});assert.equal(r.status,200);etag=r.headers.get('etag');};await save();
 assert.equal((await (await send('/api/site-content')).json()).content.banners.length,0);
 const publish=async()=>{const r=await send('/api/site-admin/publish','POST',undefined,{cookie,'if-match':etag});assert.equal(r.status,201);etag=r.headers.get('etag');return (await r.json()).published;};
 const old=await publish();assert.equal((await send('/api/site-media/'+id)).status,200);
 const stale=await send('/api/site-admin/content','PUT',{content},{cookie,'if-match':'"stale"'});assert.equal(stale.status,409);
 const foreign=await send('/api/site-admin/publish','POST',undefined,{cookie,'if-match':etag,origin:'https://evil.invalid'});assert.equal(foreign.status,403);
 content.banners[0].title='Outra campanha ficticia';await save();
 commercialStores.failNext({store:storeNames.content,operation:'set',key:'control'});
 assert.equal((await send('/api/site-admin/publish','POST',undefined,{cookie,'if-match':etag})).status,503);
 assert.equal((await (await send('/api/site-content')).json()).content.banners[0].title,'Campanha ficticia');
 await publish();
 const rollback=await send('/api/site-admin/rollback','POST',{releaseId:old},{cookie,'if-match':etag});assert.equal(rollback.status,200);etag=rollback.headers.get('etag');
 assert.equal((await (await send('/api/site-content')).json()).content.banners[0].title,'Campanha ficticia');
 assert.equal((await send('/api/site-admin/media/'+id,'DELETE',undefined,{cookie,'if-match':etag})).status,409);
 const unpublish=await send('/api/site-admin/unpublish','POST',undefined,{cookie,'if-match':etag});assert.equal(unpublish.status,200);
 assert.equal((await send('/api/site-media/'+id)).status,404);
 etag=unpublish.headers.get('etag');
 content.banners.push({...content.banners[0],id:'campaign-cycle',title:'Ciclo ficticio',enabled:false,startsAt:'2099-01-01T12:00:00.000Z'});await save();
 assert.equal((await (await send('/api/site-admin/preview?includeInactive=true','GET',undefined,{cookie})).json()).content.banners.length,2);
 const campaign=async(action)=>{const r=await send('/api/site-admin/campaign','POST',{bannerId:'campaign-cycle',action},{cookie,'if-match':etag});assert.equal(r.status,201);etag=r.headers.get('etag');};
 await campaign('schedule');assert.equal((await (await send('/api/site-content')).json()).content.banners.length,0);
 const scheduled=await (await send('/api/site-admin/content','GET',undefined,{cookie})).json();assert.equal(scheduled.publishedBanners[0].startsAt,'2099-01-01T12:00:00.000Z');
 const beforePublish=etag;await campaign('publish');
 const publicResult=await (await send('/api/site-content')).json();assert.deepEqual(publicResult.content.banners.map(b=>b.id),['campaign-cycle']);assert.equal(publicResult.content.products.length,0);
 assert.equal((await send('/api/site-media/'+id)).status,200);
 assert.equal((await send('/api/site-admin/campaign','POST',{bannerId:'campaign-cycle',action:'publish'},{cookie,'if-match':beforePublish})).status,409);
 const persisted=await (await send('/api/site-admin/content','GET',undefined,{cookie})).json();assert.equal(persisted.draft.banners.length,2);assert.equal(persisted.draft.banners[1].enabled,true);
 content.banners=persisted.draft.banners;content.banners[1].title='Edicao ficticia';await save();
 commercialStores.failNext({store:storeNames.content,operation:'set',key:'control'});
 assert.equal((await send('/api/site-admin/campaign','POST',{bannerId:'campaign-cycle',action:'publish'},{cookie,'if-match':etag})).status,503);
 assert.equal((await (await send('/api/site-content')).json()).content.banners[0].title,'Ciclo ficticio');
 await campaign('publish');assert.equal((await (await send('/api/site-content')).json()).content.banners[0].title,'Edicao ficticia');
 await campaign('deactivate');assert.equal((await (await send('/api/site-content')).json()).content.banners.length,0);assert.equal((await send('/api/site-media/'+id)).status,404);
 assert.equal(JSON.stringify([...records]),financeBefore);
 assert(commercialStores.audit.every(entry=>entry.store.startsWith('acs-site-')));
 console.log('PASS Gate 02 integrado: autenticacao real, binario privado/publico, persistencia local, ETag, CSRF, publicacao, falha parcial, rollback, referencias e despublicacao');
 console.log('PASS registros financeiros ficticios identicos antes/depois dos testes comerciais; nenhuma saida real de rede');
 console.log('PASS Gate 04.1 integrado: rascunho/previa, agenda Fortaleza, publicacao individual, imagem, edicao, falha, ETag duplicado, desativacao e privacidade dos outros rascunhos');
}
