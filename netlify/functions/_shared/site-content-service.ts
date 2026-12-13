import { getStore } from '@netlify/blobs';
import { createHash, randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Context } from '@netlify/functions';
import { adminAllowed, store as portfolioStore } from './core';
import { projects as bundledProjects } from '../../../src/data/projects';
import type { Project } from '../../../src/types/project';
import type { CommercialMedia, SiteContent, SiteControl, SiteRelease } from '../../../src/types/siteContent';
import { emptyContent, eligible, fail, mediaIdentifier, mediaReferences, object, SiteError, validateContent } from './site-validation';
import { IMAGE_LIMIT, inspectImage, readLimited } from './site-images';
import {inspectVideo} from './site-video';
import { isPublicPortfolioItem } from '../../../src/data/publicPortfolio';

const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
type CommercialDeploy=Pick<Context['deploy'],'context'|'id'>;
type CommercialStores={content:string;media:string};
const requestStores=new AsyncLocalStorage<CommercialStores>();
export function commercialStoreNames(deploy?:CommercialDeploy):CommercialStores {
  if(!deploy||!['production','deploy-preview','branch-deploy','dev','preview-server'].includes(deploy.context)||typeof deploy.id!=='string'||! /^[A-Za-z0-9_-]{1,128}$/.test(deploy.id))fail('Contexto de execução comercial inválido; operação recusada.',503);
  const suffix = deploy.context === 'production' ? '' : `-${digest([deploy.context,deploy.id]).slice(0,12)}`;
  return { content: `acs-site-content${suffix}`, media: `acs-site-media${suffix}` };
}
function stores() {
  const names = requestStores.getStore();
  if(!names)fail('Contexto de execução comercial ausente; operação recusada.',503);
  return { content: getStore({name:names.content,consistency:'strong'}), media: getStore({name:names.media,consistency:'strong'}) };
}
const initial = (): SiteControl => ({schemaVersion:1,draft:emptyContent(),draftRevision:randomUUID(),media:{},releases:[],active:null,previous:null});
// CDN compression may weaken HTTP ETag. Preserve the original control revision
// separately so administrative If-Match still uses the store's strong validator.
const response = (body: unknown, status=200, headers: Record<string,string>={}) => new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers,...(headers.etag?{'x-site-etag':headers.etag}:{})}});
async function control() {
  const result = await stores().content.getWithMetadata('control',{type:'json'});
  if(!result)return {state:initial(),etag:'"empty"'};
  const state=result.data as SiteControl;
  if(state?.schemaVersion!==1||!state.draft||!state.media||!Array.isArray(state.releases))fail('Configuração inválida; recuperação administrativa necessária.',503);
  if(!result.etag)fail('Armazenamento não informou ETag.',503);
  return {state,etag:result.etag};
}
function expected(req: Request, etag: string) {
  const conventional=req.headers.get('if-match');
  const explicit=req.headers.get('x-site-if-match');
  // Accept one opaque strong validator, never a list, wildcard or weak ETag.
  for(const value of [conventional,explicit]) {
    if(value!==null && !/^"[\x21\x23-\x7e\x80-\xff]+"$/.test(value))fail('Revisao de entrada invalida.',400);
  }
  if(conventional!==null && explicit!==null && conventional!==explicit)fail('Cabecalhos de revisao conflitantes.',409);
  const match=explicit??conventional;
  if(!match)fail('If-Match obrigatório. Recarregue o conteúdo.',428);
  if(match!==etag)fail('Conteúdo alterado por outra operação. Recarregue.',409);
}
async function save(state: SiteControl, etag: string) {
  const clean=JSON.parse(JSON.stringify(state)) as SiteControl;
  if(Buffer.byteLength(JSON.stringify(clean))>1024*1024)fail('Limite do catálogo comercial atingido.',413);
  const result=await stores().content.setJSON('control',clean,etag==='"empty"'?{onlyIfNew:true}:{onlyIfMatch:etag});
  if(!result.modified)fail('Conflito de gravação. Recarregue.',409);
  return result.etag!;
}
async function administrator(req: Request) {
  let allowed=false;
  try { allowed=await adminAllowed(req); } catch { /* malformed sessions are unauthorized */ }
  if(!allowed)fail('Acesso administrativo necessário.',401);
  if(!['GET','HEAD'].includes(req.method)) {
    if(req.headers.get('origin')!==new URL(req.url).origin || (req.headers.get('sec-fetch-site') && req.headers.get('sec-fetch-site')!=='same-origin' && req.headers.get('sec-fetch-site')!=='none')) fail('Origem da requisição recusada.',403);
  }
}
async function body(req: Request): Promise<Record<string,unknown>> {
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')fail('JSON obrigatório.',415);
  try { return JSON.parse(Buffer.from(await readLimited(req,256*1024)).toString('utf8')); }
  catch(error){if(error instanceof SiteError)throw error;return fail('JSON inválido.');}
}
async function referencedAssets(content: SiteContent, state: SiteControl) {
  const ids=mediaReferences(content);
  for(const id of ids){
    if(!state.media[id]||state.media[id].deleted||!await stores().media.getMetadata(id))fail('Mídia ausente ou removida. Publicação recusada.',409);
  }
  for(const product of content.products)if(product.logoMediaId && state.media[product.logoMediaId].bytes>256*1024)fail('Logomarca deve ter até 256 KiB.',409);
  for(const product of content.products)for(const id of [product.logoMediaId,product.promoMediaId])if(id&&state.media[id].contentType.startsWith('video/'))fail('Vídeos são exclusivos de campanhas.',422);
  for(const banner of content.banners)if(banner.posterMediaId){const poster=state.media[banner.posterMediaId];if(poster.contentType.startsWith('video/')||poster.contentType==='image/gif'||poster.animated)fail('Imagem de pausa deve ser estática.',422);}
  return ids;
}
async function resolveProjects(content: SiteContent): Promise<SiteContent> {
  if(!content.products.some(p=>p.projectRef))return content;
  // This is the only catalogue key read from the existing store. Never read client/financial keys.
  const catalog=(await portfolioStore.get('projects/catalog',{type:'json'}) as Project[]|null)||bundledProjects;
  return {...content,products:content.products.map(product=>{
    if(!product.projectRef)return product;
    const project=catalog.find(p=>p.slug===product.projectRef);if(!project) return fail('Projeto referenciado não encontrado.',409);
    return {...product,name:product.name||project.name,description:product.description||project.summary};
  })};
}
async function releaseById(id: string): Promise<SiteRelease|null> {
  const item=await stores().content.get(`releases/${id}`,{type:'json'}) as SiteRelease|null;
  if(!item)return null;
  const {sha256,...unsigned}=item;
  if(item.id!==id||digest(unsigned)!==sha256)return null;
  try { validateContent(item.content); } catch { return null; }
  return item;
}
async function currentRelease(state: SiteControl) {
  if(!state.active)return null; // explicit unpublication must not resurrect historical content
  for(const id of [...new Set([state.active,state.previous,...[...state.releases].reverse().map(r=>r.id)])])if(id&&state.releases.some(r=>r.id===id)){
    const release=await releaseById(id);if(!release)continue;
    try {await referencedAssets(release.content,state);return release;} catch(error){if(!(error instanceof SiteError))throw error;}
  }
  return fail('Nenhuma publicação válida disponível.',503);
}
export function publicProjection(content: SiteContent, now=Date.now()): SiteContent {
  return {...content,banners:content.banners.filter(b=>eligible(b,now)).sort((a,b)=>a.order-b.order),products:content.products.filter(p=>eligible(p,now)&&isPublicPortfolioItem(p)).sort((a,b)=>a.order-b.order),sections:content.sections.filter(s=>s.visible).sort((a,b)=>a.order-b.order)};
}
async function publish(req: Request, state: SiteControl, etag: string, selectedContent?:SiteContent) {
  expected(req,etag);
  const content=validateContent(await resolveProjects(validateContent(selectedContent||state.draft)));
  const mediaIds=await referencedAssets(content,state);
  const synchronized=!selectedContent||digest(content)===digest(validateContent(state.draft));
  const unsigned={id:randomUUID(),createdAt:new Date().toISOString(),content,mediaIds,...(synchronized?{draftRevision:state.draftRevision}:{})};
  const release={...unsigned,sha256:digest(unsigned)};
  const written=await stores().content.setJSON(`releases/${release.id}`,release,{onlyIfNew:true});
  if(!written.modified)fail('Não foi possível criar a publicação.',409);
  // The immutable object is invisible until the single conditional pointer change succeeds.
  const next={...state,previous:state.active,active:release.id,releases:[...state.releases,{id:release.id,createdAt:release.createdAt,mediaIds}].slice(-20)};
  const nextEtag=await save(next,etag);
  return response({published:release.id},201,{'etag':nextEtag});
}
async function mediaRead(req: Request, id: string, privateRead: boolean) {
  mediaIdentifier(id);
  if(privateRead)await administrator(req);
  const {state}=await control(),record=state.media[id];
  if(!record||record.deleted)return response({error:'Mídia não encontrada.'},404);
  if(!privateRead){
    const release=await currentRelease(state);
    if(!release||!mediaReferences(publicProjection(release.content)).includes(id))return response({error:'Mídia não encontrada.'},404);
  }
  const binary=await stores().media.get(id,{type:'arrayBuffer'});
  if(!binary)return response({error:'Mídia não encontrada.'},404);
  if(createHash('sha256').update(new Uint8Array(binary)).digest('hex')!==record.sha256)fail('Mídia inconsistente.',503);
  const headers={'content-type':record.contentType,'cache-control':privateRead?'no-store':'public, max-age=0, must-revalidate','netlify-cdn-cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox",'etag':`"${record.sha256}"`};
  if(req.headers.get('if-none-match')===headers.etag)return new Response(null,{status:304,headers});
  if(record.contentType.startsWith('video/')){
    const length=binary.byteLength,range=req.headers.get('range'),extra={'accept-ranges':'bytes'};
    if(range&&(!req.headers.get('if-range')||req.headers.get('if-range')===headers.etag)){
      const match=/^bytes=(\d*)-(\d*)$/.exec(range);
      if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{...headers,...extra,'content-range':`bytes */${length}`}});
      const start=match[1]?Number(match[1]):Math.max(0,length-Number(match[2]));
      const end=match[1]&&match[2]?Math.min(length-1,Number(match[2])):length-1;
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=length)return new Response(null,{status:416,headers:{...headers,...extra,'content-range':`bytes */${length}`}});
      return new Response(binary.slice(start,end+1),{status:206,headers:{...headers,...extra,'content-range':`bytes ${start}-${end}/${length}`,'content-length':String(end-start+1)}});
    }
    return new Response(binary,{headers:{...headers,...extra,'content-length':String(length)}});
  }
  return new Response(binary,{headers});
}
export async function handleSiteRequest(req:Request,context?:Pick<Context,'deploy'>):Promise<Response>{
  try{
    const names=commercialStoreNames(context?.deploy);
    return await requestStores.run(names,()=>handleScopedSiteRequest(req));
  }catch(error){
    if(error instanceof SiteError)return response({error:error.message},error.status);
    return response({error:'Contexto comercial indisponível; operação recusada.'},503);
  }
}
async function handleScopedSiteRequest(req: Request): Promise<Response> {
  try {
    const path=new URL(req.url).pathname;
    if(path==='/api/site-content'){
      if(req.method!=='GET')return response({error:'Método não permitido.'},405);
      const {state}=await control(),release=await currentRelease(state);
      const publicContent=release?publicProjection(release.content):emptyContent();
      const assets=Object.fromEntries(mediaReferences(publicContent).map(id=>{const media=state.media[id];return [id,{contentType:media.contentType,width:media.width,height:media.height,...(media.animated?{animated:true}:{})}];}));
      const payload={content:publicContent,assets},etag=`"${digest(payload)}"`;
      const headers={etag,'x-site-server-time':new Date().toISOString(),'netlify-cdn-cache-control':'no-store'};
      if(req.headers.get('if-none-match')===etag)return new Response(null,{status:304,headers:{...headers,'cache-control':'no-cache'}});
      return response(payload,200,headers);
    }
    const publicMedia=path.match(/^\/api\/site-media\/([^/]+)$/);
    if(publicMedia){if(req.method!=='GET')return response({error:'Método não permitido.'},405);return await mediaRead(req,publicMedia[1],false);}
    if(!path.startsWith('/api/site-admin/'))return response({error:'Não encontrado.'},404);
    await administrator(req);
    const mediaPath=path.match(/^\/api\/site-admin\/media\/([^/]+)$/);
    if(mediaPath&&req.method==='GET')return await mediaRead(req,mediaPath[1],true);
    const {state,etag}=await control();
    if(path==='/api/site-admin/content'&&req.method==='GET'){
      const active=state.active?await releaseById(state.active):null;
      return response({draft:state.draft,draftRevision:state.draftRevision,media:Object.values(state.media).filter(m=>!m.deleted),releases:state.releases,active:state.active,publishedBanners:active?.content.banners||[],publishedProducts:active?.content.products||[],hasDraftChanges:!active || active.draftRevision!==state.draftRevision},200,{etag});
    }
    if(path==='/api/site-admin/preview'&&req.method==='GET'){
      const at=new URL(req.url).searchParams.get('at');
      if(at&&!Number.isFinite(Date.parse(at)))fail('Data de prévia inválida.');
      const content=validateContent(await resolveProjects(validateContent(state.draft)));await referencedAssets(content,state);
      const includeInactive=new URL(req.url).searchParams.get('includeInactive')==='true';
      const preview=includeInactive?{...content,banners:[...content.banners].sort((a,b)=>a.order-b.order),products:[...content.products].sort((a,b)=>a.order-b.order)}:publicProjection(content,at?Date.parse(at):Date.now());
      return response({content:preview},200,{etag});
    }
    if(path==='/api/site-admin/content'&&req.method==='PUT'){
      expected(req,etag);const value=object(await body(req),['content']);
      const draft=validateContent(value.content);await referencedAssets(draft,state);
      const next=await save({...state,draft,draftRevision:randomUUID()},etag);
      return response({saved:true},200,{etag:next});
    }
    if(path==='/api/site-admin/media'&&req.method==='POST'){
      expected(req,etag);
      const purpose=req.headers.get('x-media-purpose')||'banner';if(purpose!=='banner'&&purpose!=='logo')fail('Finalidade de mídia inválida.');
      const bytes=await readLimited(req,purpose==='logo'?256*1024:IMAGE_LIMIT);
      const declared=req.headers.get('content-type')?.split(';')[0]||'';
      const info=declared.startsWith('video/')?(purpose==='banner'?inspectVideo(bytes,declared):fail('Vídeo não pode ser logomarca.',415)):inspectImage(bytes,declared,purpose);
      const record:CommercialMedia={id:randomUUID(),...info,createdAt:new Date().toISOString(),purpose};
      const written=await stores().media.set(record.id,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength) as ArrayBuffer,{onlyIfNew:true,metadata:{contentType:info.contentType,sha256:info.sha256}});
      if(!written.modified)fail('Falha na criação da mídia.',409);
      const next=await save({...state,media:{...state.media,[record.id]:record}},etag);
      return response({media:record},201,{etag:next});
    }
    if(mediaPath&&req.method==='DELETE'){
      expected(req,etag);const id=mediaIdentifier(mediaPath[1]),record=state.media[id];if(!record)return response({error:'Mídia inexistente.'},404);
      if(mediaReferences(state.draft).includes(id)||state.releases.some(r=>r.mediaIds.includes(id)))fail('Mídia utilizada por rascunho ou publicação retida.',409);
      const next=record.deleted?etag:await save({...state,media:{...state.media,[id]:{...record,deleted:true}}},etag);
      await stores().media.delete(id);
      return response({deleted:true},200,{etag:next});
    }
    if(path==='/api/site-admin/campaign'&&req.method==='POST'){
      expected(req,etag);
      const value=object(await body(req),['bannerId','action']);
      if(!['publish','schedule','deactivate'].includes(value.action as string))fail('Ação de campanha inválida.');
      const selected=state.draft.banners.find(b=>b.id===value.bannerId);
      if(!selected)fail('Salve o rascunho da campanha antes de publicar.',404);
      const now=Date.now(),action=value.action;
      if(action==='schedule'&&(!selected.startsAt||Date.parse(selected.startsAt)<=now))fail('Informe um início futuro em Fortaleza para agendar.');
      if(action!=='deactivate'&&selected.endsAt&&Date.parse(selected.endsAt)<=now)fail('O término já passou. Ajuste o período antes de publicar.');
      const banner={...selected,enabled:action!=='deactivate',...(action==='publish'?{startsAt:undefined}:{})};
      const draft=validateContent({...state.draft,banners:state.draft.banners.map(b=>b.id===banner.id?banner:b)});
      // Publish only this campaign. Other drafts, products and sections remain private.
      const active=await currentRelease(state),base=active?.content||emptyContent();
      const content={...base,banners:[...base.banners.filter(b=>b.id!==banner.id),banner]};
      return await publish(req,{...state,draft,draftRevision:randomUUID()},etag,content);
    }
    if(path==='/api/site-admin/products'&&req.method==='POST'){
      expected(req,etag);
      const active=await currentRelease(state),base=active?.content||emptyContent();
      // Publish saved products without exposing campaign or section drafts.
      return await publish(req,state,etag,{...base,products:state.draft.products});
    }
    if(path==='/api/site-admin/publish'&&req.method==='POST')return await publish(req,state,etag);
    if(path==='/api/site-admin/unpublish'&&req.method==='POST'){
      expected(req,etag);const next=await save({...state,active:null,previous:state.active||state.previous},etag);return response({unpublished:true},200,{etag:next});
    }
    if(path==='/api/site-admin/rollback'&&req.method==='POST'){
      expected(req,etag);const value=object(await body(req),['releaseId']),id=mediaIdentifier(value.releaseId);
      if(!state.releases.some(r=>r.id===id))return response({error:'Versão não retida.'},404);
      const release=await releaseById(id);if(!release)fail('Versão inválida.',409);await referencedAssets(release.content,state);
      const next=await save({...state,previous:state.active,active:id},etag);return response({restored:id},200,{etag:next});
    }
    return response({error:'Método ou endpoint não permitido.'},405);
  } catch(error) {
    if(error instanceof SiteError)return response({error:error.message},error.status);
    console.error('Falha no armazenamento comercial. Última publicação preservada.');
    return response({error:'Conteúdo temporariamente indisponível; nenhuma publicação foi substituída por dados parciais.'},503);
  }
}
