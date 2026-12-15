import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {createFileContractStorage} from './contract-cas-store.mjs';
// Isolated harness only. A single atomic file contains records + contracts + history.
export async function createContractLedger({file,records,planContract,today,persistOverride,storage}){
 let state={schema:1,revision:0,records:Object.fromEntries(records),contracts:[],completed:{}},queue=Promise.resolve();
 storage??=persistOverride?undefined:createFileContractStorage(file);
 let version=null;
 const valid=loaded=>{if(loaded.schema!==1||!loaded.records||!Array.isArray(loaded.contracts)||!loaded.completed||!Number.isSafeInteger(loaded.revision))throw Error('Ledger local inválido');return loaded;};
 if(storage){const loaded=await storage.read();version=loaded.token;if(loaded.state)state=valid(loaded.state);}
 else try{const loaded=JSON.parse(await readFile(file,'utf8'));state=valid(loaded);}catch(e){if(e.code!=='ENOENT')throw e;}
 const project=()=>{records.clear();for(const [key,value] of Object.entries(state.records))records.set(key,structuredClone(value));};project();
 const save=async next=>{if(storage)version=await storage.compareAndSwap(version,next);else if(persistOverride)await persistOverride(next);else{await mkdir(dirname(file),{recursive:true});const temp=file+'.'+randomUUID()+'.tmp';await writeFile(temp,JSON.stringify(next),{flag:'wx'});await rename(temp,file);}state=next;project();};
 const serial=task=>{const pending=queue.then(async()=>{if(storage){const loaded=await storage.read();version=loaded.token;if(loaded.state)state=valid(loaded.state);project();}return task();});queue=pending.catch(()=>{});return pending;};
 const snapshot=()=>structuredClone(state);
 return {snapshot,read:()=>serial(snapshot),
  preview(command){return serial(()=>{const planned=planContract(state,command,today());return {revision:state.revision,history:planned.history,contract:planned.after.contracts.find(c=>c.id===(command.contractId||'contract-'+command.operationId)),summary:planned.summary,beforeSummary:planned.beforeSummary,duplicate:planned.duplicate};});},
  commit(command,revision){return serial(async()=>{const planned=planContract(state,command,today());if(planned.duplicate)return {revision:state.revision,duplicate:true};if(revision!==state.revision)throw Object.assign(Error('Dados alterados. Refaça a prévia.'),{status:409});await save(planned.after);return {revision:state.revision,history:planned.history};});},
  dispatch(req,handler){return serial(async()=>{
   const before=snapshot(),path=new URL(req.url).pathname;let checkoutId;
   if(path==='/api/portal/checkout'&&req.method==='POST'){
    const authorized=await handler(new Request(new URL('/api/portal/data',req.url),{headers:req.headers}));if(!authorized.ok)return authorized;
    // Reserve before calling the existing simulated provider; unknown requests
    // may conservatively block an ID, but cannot change ownership or amounts.
    const {chargeId}=await req.clone().json();checkoutId=chargeId;const own=await authorized.json(),selected=own.charges?.find(q=>q.id===chargeId);if(!selected)return Response.json({error:'Cobrança indisponível'},{status:404});const entry=Object.entries(state.records).find(([key,q])=>key.startsWith('charges/')&&q.id===chargeId&&q.clientId===selected.clientId);
    if(entry?.[1].status==='paid')return Response.json({error:'Cobrança já paga'},{status:409});
    if(entry?.[1].checkoutState==='issued'&&entry[1].checkoutAmount===entry[1].amount&&entry[1].checkoutUrl)return Response.json({url:entry[1].checkoutUrl});
    if(entry?.[1].checkoutState==='reserved')return Response.json({error:'Emissão pendente de conferência; não repetir automaticamente.'},{status:409});
    if(entry){const next=snapshot();next.records[entry[0]].checkoutState='reserved';next.records[entry[0]].checkoutAmount=entry[1].amount;next.records[entry[0]].checkoutHistory=[...(entry[1].checkoutHistory||[]),{id:randomUUID(),amount:entry[1].amount,at:new Date().toISOString(),status:'reserved'}];next.revision++;await save(next);}
   }
   try{const response=await handler(req);if(!['GET','HEAD'].includes(req.method)){const next={...snapshot(),records:Object.fromEntries(records),revision:state.revision+1};if(path==='/api/portal/checkout'&&response.ok){const result=await response.clone().json();const entry=Object.entries(next.records).find(([key,q])=>key.startsWith('charges/')&&q.id===checkoutId&&q.checkoutState==='reserved');if(entry){entry[1].checkoutState='issued';entry[1].checkoutUrl=result.url;entry[1].checkoutIssuedAt=new Date().toISOString();const reservation=entry[1].checkoutHistory?.at(-1);if(reservation){reservation.status='issued';reservation.url=result.url;}}}if(!isDeepStrictEqual({...next,revision:state.revision},state))await save(next);}return response;}
   catch(error){state=path==='/api/portal/checkout'?snapshot():before;project();throw error;}
  })},
 };
}
