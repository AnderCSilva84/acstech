import {AsyncLocalStorage} from 'node:async_hooks';
import {createHash} from 'node:crypto';
import {getStore} from '@netlify/blobs';
import type {Context} from '@netlify/functions';
import {createFinancialRepository,financialFailure,type BlobStore} from './financial-repository';
export function financialStoreNames(deploy?:Pick<Context['deploy'],'context'|'id'>){
 if(!deploy||!['production','deploy-preview','branch-deploy','dev','preview-server'].includes(deploy.context)||! /^[A-Za-z0-9_-]{1,128}$/.test(deploy.id))financialFailure('Contexto financeiro inválido.',503);
 const suffix=deploy!.context==='production'?'production':createHash('sha256').update(deploy!.context+':'+deploy!.id).digest('hex').slice(0,12);
 return {legacy:deploy!.context==='production'?'acs-client-portal':'acs-portal-'+suffix,documents:'acs-financial-'+suffix};
}
type Runtime={repo:ReturnType<typeof createFinancialRepository>;context:Context;origin:string};
const scope=new AsyncLocalStorage<Runtime>();
export const financialRuntime=()=>scope.getStore()||financialFailure('Contexto financeiro ausente.',503);
export const financialHandler=(handler:(req:Request,context:Context)=>Promise<Response|void>)=>async(req:Request,context:Context)=>{
 try{const names=financialStoreNames(context?.deploy);if(Netlify.env.get('ACS_FINANCIAL_MODE')!=='client-cas-v1')financialFailure('Integração financeira requer ativação explícita.',503);
  const repo=createFinancialRepository(getStore({name:names.legacy,consistency:'strong'}) as unknown as BlobStore,getStore({name:names.documents,consistency:'strong'}) as unknown as BlobStore);
  const response=await scope.run({repo,context,origin:new URL(req.url).origin},()=>handler(req,context))||new Response(null,{status:204});response.headers.set('cache-control','no-store');return response;
 }catch(e){const error=e as Error&{status?:number};return Response.json({error:error.status?error.message:'Falha de persistência; releia o estado antes de repetir.'},{status:error.status||503,headers:{'cache-control':'no-store'}});}
};
export function assertFinancialProvider(){const r=financialRuntime(),mode=Netlify.env.get('ACS_FINANCIAL_PAYMENTS');const local=r.context.deploy.context==='dev'&&/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(r.origin)&&mode==='local-simulated';if(!local&&!(r.context.deploy.context==='production'&&mode==='live'))financialFailure('Chamadas ao provedor bloqueadas neste ambiente.',503);}
export function financialFetch(url:string,options:RequestInit){assertFinancialProvider();return fetch(url,options);}
