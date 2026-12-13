import type { CommercialMedia, SiteBanner, SiteContent, SiteControl } from '../types/siteContent';
export interface SiteAdminState {
  draft: SiteContent; draftRevision: string; media: CommercialMedia[];
  releases: SiteControl['releases']; active: string | null; hasDraftChanges: boolean;
  publishedBanners?:SiteBanner[];
  publishedProducts?:SiteContent['products'];
}
export class SiteAdminError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
async function request<T>(path: string, init: RequestInit = {}): Promise<{data:T;etag:string}> {
  if(init.headers){
    const headers=new Headers(init.headers);
    const revision=headers.get('if-match');
    if(revision!==null)headers.set('x-site-if-match',revision);
    init={...init,headers};
  }
  const response=await fetch(`/api/site-admin/${path}`,{credentials:'same-origin',...init});
  const data=await response.json().catch(()=>({error:'Resposta inválida do servidor.'}));
  if(!response.ok)throw new SiteAdminError(response.status,data.error||'Não foi possível concluir a operação.');
  return {data:data as T,etag:response.headers.get('x-site-etag')||response.headers.get('etag')||''};
}
export const siteAdminApi={
  load:()=>request<SiteAdminState>('content'),
  save:(content:SiteContent,etag:string)=>request('content',{method:'PUT',headers:{'content-type':'application/json','if-match':etag},body:JSON.stringify({content})}),
  upload:(file:File,purpose:'logo'|'banner',etag:string)=>request<{media:CommercialMedia}>('media',{method:'POST',headers:{'content-type':file.type,'x-media-purpose':purpose,'if-match':etag},body:file}),
  removeMedia:(id:string,etag:string)=>request(`media/${id}`,{method:'DELETE',headers:{'if-match':etag}}),
  preview:(includeInactive=false)=>request<{content:SiteContent}>(`preview${includeInactive?'?includeInactive=true':''}`),
  publish:(etag:string)=>request('publish',{method:'POST',headers:{'if-match':etag}}),
  publishProducts:(etag:string)=>request('products',{method:'POST',headers:{'if-match':etag}}),
  campaign:(bannerId:string,action:'publish'|'schedule'|'deactivate',etag:string)=>request('campaign',{method:'POST',headers:{'content-type':'application/json','if-match':etag},body:JSON.stringify({bannerId,action})}),
  unpublish:(etag:string)=>request('unpublish',{method:'POST',headers:{'if-match':etag}}),
  rollback:(releaseId:string,etag:string)=>request('rollback',{method:'POST',headers:{'content-type':'application/json','if-match':etag},body:JSON.stringify({releaseId})}),
};
