import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deflateSync } from 'node:zlib';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { SiteContent } from '../src/types/siteContent';
import { emptyContent } from '../netlify/functions/_shared/site-validation';
import { inspectImage } from '../netlify/functions/_shared/site-images';
import {mp4Fixture,webmFixture,animatedWebpFixture} from './media-fixtures';

type Entry={data:unknown;etag:string;metadata:Record<string,unknown>};
const state=vi.hoisted(()=>({stores:new Map<string,Map<string,Entry>>(),fault:null as null|{operation:string;key:string},authorized:true,financial:vi.fn(),writes:[] as string[],seq:0}));
vi.mock('../netlify/functions/_shared/core',()=>({adminAllowed:async()=>state.authorized,store:{get:state.financial}}));
vi.mock('@netlify/blobs',()=>({getStore:({name}:{name:string})=>{
 if(!name.startsWith('acs-site-'))throw Error('Finance access forbidden');
 if(!state.stores.has(name))state.stores.set(name,new Map());const data=state.stores.get(name)!;
 const trip=(operation:string,key:string)=>{if(state.fault?.operation===operation&&state.fault.key===key){state.fault=null;throw Error('Storage failure');}};
 return {
  get:async(key:string)=>{trip('get',key);return structuredClone(data.get(key)?.data??null);},
  getMetadata:async(key:string)=>data.has(key)?{metadata:data.get(key)!.metadata,etag:data.get(key)!.etag}:null,
  getWithMetadata:async(key:string)=>{trip('read',key);const item=data.get(key);return item?structuredClone(item):null;},
  setJSON:async(key:string,value:unknown,options:{onlyIfNew?:boolean;onlyIfMatch?:string}={})=>{
   trip('write',key);if((options.onlyIfNew&&data.has(key))||(options.onlyIfMatch&&data.get(key)?.etag!==options.onlyIfMatch))return {modified:false};
   const etag=`"${++state.seq}"`;data.set(key,{data:JSON.parse(JSON.stringify(value)),etag,metadata:{}});state.writes.push(name);return {modified:true,etag};
  },
  set:async(key:string,value:ArrayBuffer,options:{metadata:Record<string,unknown>})=>{trip('binary',key);const etag=`"${++state.seq}"`;data.set(key,{data:value,etag,metadata:options.metadata});state.writes.push(name);return {modified:true,etag};},
  delete:async(key:string)=>{trip('delete',key);data.delete(key);},
 };
}}));
import { commercialStoreNames, handleSiteRequest } from '../netlify/functions/_shared/site-content-service';

function crc(bytes:Buffer){let value=0xffffffff;for(const b of bytes){value^=b;for(let n=0;n<8;n++)value=(value>>>1)^(0xedb88320&-(value&1));}return (value^0xffffffff)>>>0;}
function chunk(name:string,data:Buffer){const part=Buffer.concat([Buffer.from(name),data]),length=Buffer.alloc(4),sum=Buffer.alloc(4);length.writeUInt32BE(data.length);sum.writeUInt32BE(crc(part));return Buffer.concat([length,part,sum]);}
const png=()=>{const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(1,0);ihdr.writeUInt32BE(1,4);ihdr[8]=8;ihdr[9]=6;return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(Buffer.from([0,255,0,0,255]))),chunk('IEND',Buffer.alloc(0))]);};
let etag='"empty"';
let testDeploy={context:'dev',id:'unit-tests',published:false};
async function call(path:string,method='GET',value?:unknown,headers:Record<string,string>={}){
 const binary=ArrayBuffer.isView(value);
 const r=await handleSiteRequest(new Request('http://localhost:5181'+path,{method,headers:{origin:'http://localhost:5181','content-type':binary?'image/png':'application/json','if-match':etag,...headers},body:value===undefined?undefined:binary?Buffer.from(value as Uint8Array) as unknown as BodyInit:JSON.stringify(value)}),{deploy:testDeploy});
 if(r.headers.has('etag')&&path.startsWith('/api/site-admin/')&&!(path.includes('/media/')&&method==='GET'))etag=r.headers.get('etag')!;return r;
}
async function draft(content:SiteContent){const r=await call('/api/site-admin/content','PUT',{content});expect(r.status).toBe(200);}
async function publish(){const r=await call('/api/site-admin/publish','POST');expect(r.status).toBe(201);return (await r.json()).published as string;}
async function publicContent(){return (await (await call('/api/site-content')).json()).content as SiteContent;}
async function upload(){const r=await call('/api/site-admin/media','POST',png());expect(r.status).toBe(201);return (await r.json()).media.id as string;}
function banner(id='ad',extra={}){return {id,kind:'structured' as const,title:'Campanha fictícia',alt:'Arte fictícia',enabled:true,order:1,durationMs:6500,transition:'fade' as const,alignment:'left' as const,fit:'cover' as const,...extra};}
beforeEach(()=>{testDeploy={context:'dev',id:'unit-tests',published:false};state.stores.clear();state.fault=null;state.authorized=true;state.financial.mockReset();state.writes=[];state.seq=0;etag='"empty"';vi.stubGlobal('Netlify',{env:{get:()=>undefined}});});
afterEach(()=>vi.unstubAllGlobals());
describe('Gate 06-B.3: precondicao comercial',()=>{
 const write=(headers:Record<string,string>,raw=JSON.stringify({content:emptyContent()}))=>handleSiteRequest(new Request('http://localhost:5181/api/site-admin/content',{method:'PUT',headers:{origin:'http://localhost:5181','content-type':'application/json',...headers},body:raw}),{deploy:testDeploy});
 afterEach(()=>{expect(state.financial).not.toHaveBeenCalled();expect(state.writes.every(name=>name.startsWith('acs-site-content-'))).toBe(true);});
 it('aceita If-Match convencional valido',async()=>{expect((await write({'if-match':'"empty"'})).status).toBe(200);});
 it('aceita somente o cabecalho personalizado valido',async()=>{expect((await write({'x-site-if-match':'"empty"'})).status).toBe(200);});
 it('recusa ausencia de ambos com 428 sem persistencia',async()=>{expect((await write({})).status).toBe(428);expect(state.writes).toHaveLength(0);});
 it('recusa revisao obsoleta com 409 sem alterar o store',async()=>{
  await write({'x-site-if-match':'"empty"'});const before=structuredClone(state.stores);
  expect((await write({'x-site-if-match':'"empty"'})).status).toBe(409);expect(state.stores).toEqual(before);
 });
 it('recusa cabecalhos conflitantes sem persistencia',async()=>{
  expect((await write({'if-match':'"empty"','x-site-if-match':'"other"'})).status).toBe(409);expect(state.writes).toHaveLength(0);
 });
 it('retorna 400 para JSON invalido com revisao valida sem persistencia',async()=>{
  for(const headers of [{'if-match':'"empty"'},{'x-site-if-match':'"empty"'}])expect((await write(headers as Record<string,string>,'{')).status).toBe(400);
  expect(state.writes).toHaveLength(0);
 });
 it('persiste gravacao valida e permite releitura em nova requisicao isolada',async()=>{
  const content=emptyContent();content.banners=[banner('persisted')];
  const saved=await write({'if-match':'"empty"','x-site-if-match':'"empty"'},JSON.stringify({content}));expect(saved.status).toBe(200);
  const loaded=await call('/api/site-admin/content');expect((await loaded.json()).draft).toEqual(content);expect(loaded.headers.get('x-site-etag')).toBe(saved.headers.get('x-site-etag'));
 });
 it('preserva CAS em gravacoes concorrentes com a mesma revisao',async()=>{
  const results=await Promise.all([write({'if-match':'"empty"'}),write({'x-site-if-match':'"empty"'})]);expect(results.map(r=>r.status).sort()).toEqual([200,409]);expect(state.writes).toHaveLength(1);
 });
 it.each(['W/"empty"','*','empty','"one", "two"',''])('recusa revisao invalida %j em qualquer cabecalho',async value=>{
  for(const name of ['if-match','x-site-if-match'])expect((await write({[name]:value})).status).toBe(400);
  expect((await write({'if-match':'"empty"','x-site-if-match':value})).status).toBe(400);expect(state.writes).toHaveLength(0);
 });
});
describe('Gate 06-C.1: produtos e imagens publicados',()=>{
 it.each([['video/mp4',mp4Fixture],['video/webm',webmFixture],['image/webp',animatedWebpFixture]] as const)('midia animada %s completa upload privado, publicacao, leitura e desativacao',async(type,fixture)=>{
  const bytes=fixture();const uploaded=await call('/api/site-admin/media','POST',bytes,{'content-type':type});expect(uploaded.status).toBe(201);const id=(await uploaded.json()).media.id;
  expect((await call('/api/site-media/'+id)).status).toBe(404);const content=emptyContent();content.banners=[banner('animated',{desktopMediaId:id})];await draft(content);await publish();
  const publicRead=await call('/api/site-media/'+id);expect(publicRead.status).toBe(200);expect(Buffer.from(await publicRead.arrayBuffer())).toEqual(bytes);
  if(type.startsWith('video/')){const partial=await call('/api/site-media/'+id,'GET',undefined,{range:'bytes=0-9'});expect(partial.status).toBe(206);expect((await partial.arrayBuffer()).byteLength).toBe(10);expect((await call('/api/site-media/'+id,'GET',undefined,{range:'bytes=999999-'})).status).toBe(416);}
  expect((await call('/api/site-admin/media/'+id,'DELETE')).status).toBe(409);expect((await call('/api/site-admin/campaign','POST',{bannerId:'animated',action:'deactivate'})).status).toBe(201);expect((await call('/api/site-media/'+id)).status).toBe(404);expect(state.financial).not.toHaveBeenCalled();
 });
 it('publica produtos com logo e promocao, preserva campanhas e secoes privadas e persiste a releitura',async()=>{
  const content=emptyContent();content.banners=[banner('live')];await draft(content);await publish();
  const id=await upload();content.products=[{id:'pdv-acs',name:'PDV ACS',enabled:true,order:0,logoMediaId:id,promoMediaId:id,distributions:[{id:'web',platform:'web',url:'https://pdvacs.acstech.dev.br/',officialSource:'https://pdvacs.acstech.dev.br/'}]},{id:'artran',name:'ARTRAN',enabled:true,order:1,distributions:[]}];content.banners=[banner('private')];content.sections.find(s=>s.id==='faq')!.visible=false;await draft(content);
  expect((await call('/api/site-media/'+id)).status).toBe(404);
  const stale=etag;const response=await call('/api/site-admin/products','POST');expect(response.status).toBe(201);
  const publicResponse=await call('/api/site-content'),publicData=await publicResponse.json();expect(publicData.content.products.map((p:{id:string})=>p.id)).toEqual(['pdv-acs']);expect(publicData.content.products[0]).toMatchObject({logoMediaId:id,promoMediaId:id});expect(publicData.assets[id]).toMatchObject({contentType:'image/png'});
  expect(publicData.content.banners.map((b:{id:string})=>b.id)).toEqual(['live']);expect(publicData.content.sections.find((s:{id:string})=>s.id==='faq').visible).toBe(true);expect((await call('/api/site-media/'+id)).status).toBe(200);
  const reloaded=await (await call('/api/site-admin/content')).json();expect(reloaded.draft).toEqual(content);expect(reloaded.publishedProducts[0].logoMediaId).toBe(id);expect(reloaded.hasDraftChanges).toBe(true);
  expect((await call('/api/site-admin/products','POST',undefined,{'if-match':stale})).status).toBe(409);expect(state.financial).not.toHaveBeenCalled();
 });
 it('recusa publicar produtos sem autorizacao ou revisao e preserva a versao em falha de persistencia',async()=>{
  state.authorized=false;expect((await call('/api/site-admin/products','POST')).status).toBe(401);state.authorized=true;
  expect((await call('/api/site-admin/products','POST',undefined,{'if-match':''})).status).toBe(400);expect(state.writes).toHaveLength(0);
  state.fault={operation:'write',key:'control'};expect((await call('/api/site-admin/products','POST')).status).toBe(503);expect((await publicContent()).products).toHaveLength(0);
 });
});
describe('Gate 02: conteúdo comercial isolado',()=>{
 it('transporta a revisão forte fora do ETag HTTP e mantém a proteção condicional',async()=>{
  const loaded=await call('/api/site-admin/content');expect(loaded.headers.get('x-site-etag')).toBe(loaded.headers.get('etag'));const content=emptyContent();content.banners=[banner()];
  const saved=await call('/api/site-admin/content','PUT',{content});expect(saved.status).toBe(200);expect(saved.headers.get('x-site-etag')).toBe(saved.headers.get('etag'));
  const published=await call('/api/site-admin/publish','POST');expect(published.status).toBe(201);expect(published.headers.get('x-site-etag')).toBe(published.headers.get('etag'));
 });
 it('seleciona produção pelo contexto do runtime, sem variáveis de build, com persistência e rollback entre deploys',async()=>{
  testDeploy={context:'production',id:'production-a',published:true};const image=await upload(),content=emptyContent();content.banners=[banner('stable',{desktopMediaId:image})];await draft(content);const original=await publish();
  testDeploy={context:'production',id:'production-b',published:true};expect((await publicContent()).banners[0].desktopMediaId).toBe(image);expect((await call('/api/site-media/'+image)).status).toBe(200);
  content.banners[0].title='Versão B';await draft(content);await publish();
  testDeploy={context:'production',id:'production-c',published:true};expect((await call('/api/site-admin/rollback','POST',{releaseId:original})).status).toBe(200);expect((await publicContent()).banners[0].title).toBe('Campanha fictícia');
  expect((await (await call('/api/site-admin/content')).json()).draft.banners[0].title).toBe('Versão B');expect([...state.stores.keys()].sort()).toEqual(['acs-site-content','acs-site-media']);expect(state.financial).not.toHaveBeenCalled();
 });
 it('mantém o namespace local anterior sem migração e isola dev, homologação e previews',()=>{
  const local=commercialStoreNames({context:'dev',id:'local-homolog-gate04'});expect(local).toEqual({content:'acs-site-content-1ac4211c722d',media:'acs-site-media-1ac4211c722d'});
  const contexts=[{context:'dev',id:'local-homolog-gate04'},{context:'dev',id:'local-homolog'},{context:'deploy-preview',id:'preview-a'},{context:'branch-deploy',id:'branch-a'},{context:'preview-server',id:'server-a'}];
  const names=contexts.map(commercialStoreNames);expect(new Set(names.map(n=>n.content)).size).toBe(contexts.length);expect(names.every(n=>n.content!=='acs-site-content'&&n.media!=='acs-site-media')).toBe(true);
 });
 it('recusa contexto ausente/inválido e não aceita headers ou env como fallback',async()=>{
  vi.stubGlobal('Netlify',{env:{get:(key:string)=>key==='CONTEXT'?'production':key==='DEPLOY_ID'?'forged':undefined}});
  const req=()=>new Request('http://localhost:5181/api/site-content',{headers:{'x-nf-deploy-context':'production','x-nf-deploy-id':'forged'}});
  expect((await handleSiteRequest(req())).status).toBe(503);
  for(const deploy of [{context:'unknown',id:'valid'},{context:'production',id:''},{context:'dev',id:'../../production'}])expect((await handleSiteRequest(req(),{deploy:{...deploy,published:false}})).status).toBe(503);
  expect(state.stores.size).toBe(0);expect(state.writes).toHaveLength(0);expect(state.financial).not.toHaveBeenCalled();
 });
 it('não mistura stores entre requisições concorrentes de produção e preview',async()=>{
  const deployments=[{context:'production',id:'production-a',published:true},{context:'deploy-preview',id:'preview-a',published:false},{context:'dev',id:'homolog-a',published:false}];
  const writes=await Promise.all(deployments.map(deploy=>{const content=emptyContent();content.banners=[banner(deploy.id,{title:deploy.id})];return handleSiteRequest(new Request('http://localhost/api/site-admin/content',{method:'PUT',headers:{origin:'http://localhost','content-type':'application/json','if-match':'"empty"'},body:JSON.stringify({content})}),{deploy});}));
  expect(writes.map(r=>r.status)).toEqual([200,200,200]);
  const results=await Promise.all(deployments.map(async deploy=>(await (await handleSiteRequest(new Request('http://localhost/api/site-admin/content'),{deploy})).json()).draft.banners[0].title));expect(results).toEqual(deployments.map(d=>d.id));
 });
 it('publica apenas a campanha escolhida, preserva outros rascunhos e completa o ciclo com mídia',async()=>{
  const id=await upload(),content=emptyContent();content.banners=[banner('chosen',{enabled:false,desktopMediaId:id}),banner('private')];
  content.products=[{id:'private-product',name:'Não publicar',enabled:true,order:0,distributions:[]}];
  await draft(content);expect((await publicContent()).banners).toHaveLength(0);
  expect((await call('/api/site-media/'+id)).status).toBe(404);
  expect((await (await call('/api/site-admin/preview?includeInactive=true')).json()).content.banners).toHaveLength(2);
  const stale=etag;
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'chosen',action:'publish'})).status).toBe(201);
  expect((await publicContent()).banners.map(b=>b.id)).toEqual(['chosen']);expect((await publicContent()).products).toHaveLength(0);
  expect((await call('/api/site-media/'+id)).status).toBe(200);
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'chosen',action:'publish'},{'if-match':stale})).status).toBe(409);
  const admin=await (await call('/api/site-admin/content')).json();expect(admin.publishedBanners[0].enabled).toBe(true);expect(admin.draft.banners).toHaveLength(2);
  admin.draft.banners[0].title='Edição salva';await draft(admin.draft);
  expect((await publicContent()).banners[0].title).not.toBe('Edição salva');
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'chosen',action:'publish'})).status).toBe(201);
  expect((await publicContent()).banners[0].title).toBe('Edição salva');
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'chosen',action:'deactivate'})).status).toBe(201);
  expect((await publicContent()).banners).toHaveLength(0);expect((await call('/api/site-media/'+id)).status).toBe(404);
  expect(state.financial).not.toHaveBeenCalled();
 });
 it('valida agendamento individual, origem e autorização e preserva publicação em falha',async()=>{
  const content=emptyContent();content.banners=[banner('ad',{startsAt:'2099-01-01T12:00:00Z'})];await draft(content);
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'ad',action:'schedule'})).status).toBe(201);
  expect((await publicContent()).banners).toHaveLength(0);
  const saved=await (await call('/api/site-admin/content')).json();expect(saved.publishedBanners[0].startsAt).toBe('2099-01-01T12:00:00.000Z');
  state.fault={operation:'write',key:'control'};
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'ad',action:'publish'})).status).toBe(503);
  expect((await publicContent()).banners).toHaveLength(0);
  expect((await (await call('/api/site-admin/content')).json()).draft.banners[0].startsAt).toBe('2099-01-01T12:00:00.000Z');
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'ad',action:'publish'},{origin:'https://evil.invalid'})).status).toBe(403);
  state.authorized=false;expect((await call('/api/site-admin/campaign','POST',{bannerId:'ad',action:'publish'})).status).toBe(401);state.authorized=true;
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'ad',action:'publish'})).status).toBe(201);
  expect((await publicContent()).banners).toHaveLength(1);
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'ad',action:'schedule'})).status).toBe(400);
  const current=await (await call('/api/site-admin/content')).json();current.draft.banners[0].endsAt='2000-01-01T00:00:00Z';await draft(current.draft);
  expect((await call('/api/site-admin/campaign','POST',{bannerId:'ad',action:'publish'})).status).toBe(400);
 });
 it('cria, lê, edita e remove conteúdo em rascunho sem publicar',async()=>{
  const content=emptyContent();content.banners=[banner()];await draft(content);
  expect((await publicContent()).banners).toHaveLength(0);
  expect((await (await call('/api/site-admin/content')).json()).draft.banners[0].title).toBe('Campanha fictícia');
  content.banners[0].title='Revisão';await draft(content);
  expect((await (await call('/api/site-admin/preview')).json()).content.banners[0].title).toBe('Revisão');
  content.banners=[];await draft(content);expect((await publicContent()).banners).toHaveLength(0);
 });
 it('exige autorização, origem, ETag e schemas estritos',async()=>{
  state.authorized=false;expect((await call('/api/site-admin/content')).status).toBe(401);expect((await call('/api/site-admin/media','POST',png())).status).toBe(401);
  state.authorized=true;
  expect((await call('/api/site-admin/content','PUT',{content:emptyContent()},{origin:'https://evil.invalid'})).status).toBe(403);
  expect((await call('/api/site-admin/content','PUT',{content:emptyContent()},{'if-match':''})).status).toBe(428);
  expect((await call('/api/site-admin/content','PUT',{content:{...emptyContent(),clients:[]}})).status).toBe(400);
  const content=emptyContent();content.banners=[banner('ad',{title:'<script>alert(1)</script>'})];expect((await call('/api/site-admin/content','PUT',{content})).status).toBe(400);
  content.banners=[banner('ad',{destination:'javascript:alert(1)'})];expect((await call('/api/site-admin/content','PUT',{content})).status).toBe(400);
 });
 it('detecta gravação concorrente sem sobrescrever o vencedor',async()=>{
  const content=emptyContent();const stale=etag;await draft(content);
  expect((await call('/api/site-admin/content','PUT',{content},{'if-match':stale})).status).toBe(409);
  const current=etag;const a={...content,banners:[banner('first')]},b={...content,banners:[banner('second')]};
  const requests=await Promise.all([call('/api/site-admin/content','PUT',{content:a},{'if-match':current}),call('/api/site-admin/content','PUT',{content:b},{'if-match':current})]);
  expect(requests.map(r=>r.status).sort()).toEqual([200,409]);
 });
 it('valida PNG real e mantém mídia privada até publicação elegível',async()=>{
  const id=await upload();expect((await call('/api/site-media/'+id)).status).toBe(404);
  expect((await call('/api/site-admin/media/'+id)).headers.get('content-type')).toBe('image/png');
  const content=emptyContent();content.banners=[banner('with-media',{desktopMediaId:id})];await draft(content);await publish();
  const r=await call('/api/site-media/'+id);expect(r.status).toBe(200);expect(Buffer.from(await r.arrayBuffer())).toEqual(png());
  expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  await call('/api/site-admin/unpublish','POST');expect((await publicContent()).banners).toHaveLength(0);expect((await call('/api/site-media/'+id)).status).toBe(404);
 });
 it('rejeita HTML, MIME forjado, arquivos truncados, vídeos e excesso de tamanho',async()=>{
  for(const [bytes,mime] of [[Buffer.from('<html><script>alert(1)</script></html>'),'image/png'],[png(),'image/jpeg'],[png().subarray(0,30),'image/png'],[Buffer.from('00000000ftypisom000000000000'),'video/mp4']] as const){expect((await call('/api/site-admin/media','POST',bytes,{'content-type':mime})).status).toBeGreaterThanOrEqual(400);}
  expect((await call('/api/site-admin/media','POST',Buffer.alloc(2*1024*1024+1))).status).toBe(413);
  const corrupt=png();corrupt[30]^=1;expect((await call('/api/site-admin/media','POST',corrupt)).status).toBe(422);
 });
 it('aplica agendamento, ordem e ativação no servidor sem expor mídias futuras',async()=>{
  const id=await upload(),content=emptyContent();content.banners=[banner('last',{order:2}),banner('first',{order:1}),banner('disabled',{enabled:false}),banner('future',{startsAt:'2099-01-01T00:00:00Z',desktopMediaId:id}),banner('expired',{endsAt:'2000-01-01T00:00:00Z'})];
  await draft(content);await publish();expect((await publicContent()).banners.map(b=>b.id)).toEqual(['first','last']);expect((await call('/api/site-media/'+id)).status).toBe(404);
  const future=await call('/api/site-admin/preview?at=2099-01-02T00:00:00Z');expect((await future.json()).content.banners.some((b:{id:string})=>b.id==='future')).toBe(true);
 });
 it('faz rollback independente do rascunho e protege referências históricas',async()=>{
  const id=await upload(),content=emptyContent();content.banners=[banner('old',{desktopMediaId:id})];await draft(content);const old=await publish();
  content.banners=[banner('new')];await draft(content);await publish();
  expect((await call('/api/site-admin/media/'+id,'DELETE')).status).toBe(409);
  expect((await call('/api/site-admin/rollback','POST',{releaseId:old})).status).toBe(200);expect((await publicContent()).banners[0].id).toBe('old');
  expect((await (await call('/api/site-admin/content')).json()).draft.banners[0].id).toBe('new');
 });
 it('exclui mídia sem referências e impede uso após exclusão',async()=>{
  const id=await upload();expect((await call('/api/site-admin/media/'+id,'DELETE')).status).toBe(200);expect((await call('/api/site-admin/media/'+id)).status).toBe(404);
  const content=emptyContent();content.banners=[banner('bad',{desktopMediaId:id})];expect((await call('/api/site-admin/content','PUT',{content})).status).toBe(409);
 });
 it('preserva a publicação após falha no ponteiro e recupera snapshot anterior válido',async()=>{
  const content=emptyContent();content.banners=[banner('valid')];await draft(content);const old=await publish();
  content.banners=[banner('candidate')];await draft(content);state.fault={operation:'write',key:'control'};
  expect((await call('/api/site-admin/publish','POST')).status).toBe(503);expect((await publicContent()).banners[0].id).toBe('valid');
  const newId=await publish();const entries=state.stores.get(commercialStoreNames(testDeploy).content)!;entries.get('releases/'+newId)!.data={id:newId};
  expect((await publicContent()).banners[0].id).toBe('valid');
  expect(entries.has('releases/'+old)).toBe(true);
 });
 it('falha fechada em indisponibilidade e nunca grava em stores financeiros',async()=>{
  state.fault={operation:'read',key:'control'};expect((await call('/api/site-content')).status).toBe(503);
  await draft(emptyContent());await upload();expect(state.writes.every(name=>name.startsWith('acs-site-'))).toBe(true);expect(state.financial).not.toHaveBeenCalled();
 });
 it('resolve referência ao portfólio somente na chave pública e congela o snapshot',async()=>{
  state.financial.mockResolvedValue([{slug:'sample',name:'Projeto fictício',summary:'Resumo do portfólio'}]);
  const content=emptyContent();content.products=[{id:'product',projectRef:'sample',enabled:true,order:0,distributions:[]}];await draft(content);await publish();
  expect((await publicContent()).products[0].name).toBe('Projeto fictício');expect(state.financial).toHaveBeenCalledWith('projects/catalog',{type:'json'});
 });
 it('substitui mídia criando novo identificador e preservando bytes antigos',async()=>{
  const first=await upload(),content=emptyContent();content.banners=[banner('with-image',{desktopMediaId:first})];await draft(content);const old=await publish();
  const second=await upload();expect(second).not.toBe(first);content.banners[0].desktopMediaId=second;await draft(content);await publish();
  expect((await call('/api/site-admin/media/'+first,'DELETE')).status).toBe(409);
  expect((await call('/api/site-admin/rollback','POST',{releaseId:old})).status).toBe(200);
  expect((await publicContent()).banners[0].desktopMediaId).toBe(first);
 });
 it('uma falha no registro do upload não expõe o arquivo órfão',async()=>{
  state.fault={operation:'write',key:'control'};expect((await call('/api/site-admin/media','POST',png())).status).toBe(503);
  const binaries=state.stores.get(commercialStoreNames(testDeploy).media)!;expect(binaries.size).toBe(1);
  const id=[...binaries.keys()][0];expect((await call('/api/site-media/'+id)).status).toBe(404);expect((await call('/api/site-admin/media/'+id)).status).toBe(404);
 });
 it('permite excluir item em rascunho e impede remover mídia ainda referenciada',async()=>{
  const id=await upload(),content=emptyContent();content.banners=[banner('reference',{desktopMediaId:id})];await draft(content);
  expect((await call('/api/site-admin/media/'+id,'DELETE')).status).toBe(409);
  content.banners=[];await draft(content);expect((await call('/api/site-admin/media/'+id,'DELETE')).status).toBe(200);
 });
 it('não expõe conteúdo privado após 304 e exige identidade em prévias',async()=>{
  const id=await upload(),content=emptyContent();content.banners=[banner('reference',{desktopMediaId:id})];await draft(content);await publish();
  const r=await call('/api/site-media/'+id),imageEtag=r.headers.get('etag')!;expect((await call('/api/site-media/'+id,'GET',undefined,{'if-none-match':imageEtag})).status).toBe(304);
  await call('/api/site-admin/unpublish','POST');expect((await call('/api/site-media/'+id,'GET',undefined,{'if-none-match':imageEtag})).status).toBe(404);
  state.authorized=false;expect((await call('/api/site-admin/preview')).status).toBe(401);expect((await call('/api/site-admin/media/'+id)).status).toBe(401);
 });
 it('não libera binários incompletos nem seções estruturais inválidas',async()=>{
  const content=emptyContent();content.products=[{id:'product',name:'Fictício',enabled:true,order:0,distributions:[{id:'exe',platform:'windows',url:'https://example.invalid/setup.exe',officialSource:'https://example.invalid/releases'}]}];
  expect((await call('/api/site-admin/content','PUT',{content})).status).toBe(400);
  content.products=[];content.sections[0].visible=false;expect((await call('/api/site-admin/content','PUT',{content})).status).toBe(400);
 });
 it('isola nomes de stores de prévia dos nomes de produção',()=>{
  const local=commercialStoreNames(testDeploy);vi.stubGlobal('Netlify',{env:{get:(key:string)=>key==='CONTEXT'?'production':undefined}});
  expect(commercialStoreNames({context:'production',id:'production-a'})).toEqual({content:'acs-site-content',media:'acs-site-media'});expect(commercialStoreNames(testDeploy)).toEqual(local);expect(local.content).not.toBe('acs-site-content');expect(local.media).not.toBe('acs-site-media');
 });
 it('expõe diferenças de rascunho e permite prévia autenticada de itens inativos',async()=>{
  const content=emptyContent();content.banners=[banner('disabled',{enabled:false})];content.products=[{id:'product',name:'Produto fictício',enabled:false,order:0,buttonLabel:'Conhecer',distributions:[]}];await draft(content);
  expect((await (await call('/api/site-admin/content')).json()).hasDraftChanges).toBe(true);
  expect((await (await call('/api/site-admin/preview')).json()).content.banners).toHaveLength(0);
  const preview=await call('/api/site-admin/preview?includeInactive=true');expect((await preview.json()).content.products[0].buttonLabel).toBe('Conhecer');
  await publish();expect((await (await call('/api/site-admin/content')).json()).hasDraftChanges).toBe(false);expect((await publicContent()).products).toHaveLength(0);
  content.banners[0].title='Outra revisão';await draft(content);expect((await (await call('/api/site-admin/content')).json()).hasDraftChanges).toBe(true);
  state.authorized=false;expect((await call('/api/site-admin/preview?includeInactive=true')).status).toBe(401);
 });
 it('publica somente metadados mínimos das mídias elegíveis e informa o relógio do servidor',async()=>{
  const active=await upload(),privateId=await upload(),content=emptyContent();content.banners=[banner('active',{desktopMediaId:active}),banner('future',{desktopMediaId:privateId,startsAt:'2099-01-01T00:00:00Z'})];await draft(content);await publish();
  const response=await call('/api/site-content'),payload=await response.json();expect(Object.keys(payload.assets)).toEqual([active]);expect(Object.keys(payload.assets[active]).sort()).toEqual(['contentType','height','width']);expect(JSON.stringify(payload)).not.toContain(privateId);expect(Number.isFinite(Date.parse(response.headers.get('x-site-server-time')!))).toBe(true);
  expect((await call('/api/site-content','GET',undefined,{'if-none-match':response.headers.get('etag')!})).status).toBe(304);
 });
});

it('valida GIF e WebP estruturados e rejeita sufixos executáveis',()=>{
 const gif=Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==','base64');expect(inspectImage(gif,'image/gif','banner').width).toBe(1);
 expect(()=>inspectImage(Buffer.concat([gif,Buffer.from('<script>')]),'image/gif','banner')).toThrow();
 const webp=Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
 expect(inspectImage(webp,'image/webp','banner').width).toBe(1);
 const quant=Buffer.concat([Buffer.from('ffdb004300','hex'),Buffer.alloc(64,1)]);
 const huffman=Buffer.concat([Buffer.from('ffc40026','hex'),Buffer.from([0,1,...Array(15).fill(0),0,16,1,...Array(15).fill(0),0])]);
 const jpeg=Buffer.concat([Buffer.from('ffd8','hex'),quant,Buffer.from('ffc0000b080001000101011100','hex'),huffman,Buffer.from('ffda0008010100003f003fffd9','hex')]);
 expect(inspectImage(jpeg,'image/jpeg','banner').width).toBe(1);
 expect(()=>inspectImage(Buffer.concat([jpeg,Buffer.from('arbitrary')]),'image/jpeg','banner')).toThrow();
});

it('simulador persiste binários, metadados e ETags em stores distintos após reabertura',async()=>{
 // Runtime import from the existing local simulator; no package or network dependency.
 // @ts-expect-error local .mjs is intentionally outside the application bundle
 const {createCommercialStores}=await import('../scripts/commercial-store.mjs');
 const folder=await mkdtemp(join(tmpdir(),'acs-commercial-test-'));
 try{
  const name='acs-site-content-123456abcdef',media='acs-site-media-123456abcdef';
  const first=createCommercialStores({directory:folder});const content=first.getStore(name),files=first.getStore(media);
  const result=await content.setJSON('control',{draft:'ficticio'},{onlyIfNew:true});await files.set('binary',Uint8Array.from(png()).buffer,{metadata:{contentType:'image/png'}});
  const second=createCommercialStores({directory:folder});expect(await second.getStore(name).get('control',{type:'json'})).toEqual({draft:'ficticio'});
  expect(Buffer.from(await second.getStore(media).get('binary',{type:'arrayBuffer'}))).toEqual(png());
  expect((await second.getStore(name).setJSON('control',{}, {onlyIfMatch:'"stale"'})).modified).toBe(false);
  expect((await second.getStore(name).getMetadata('control')).etag).toBe(result.etag);
  second.failNext({store:name,operation:'set',key:'control'});await expect(second.getStore(name).setJSON('control',{})).rejects.toThrow();
  expect(await second.getStore(name).get('control',{type:'json'})).toEqual({draft:'ficticio'});
 }finally{await rm(folder,{recursive:true,force:true});}
});
