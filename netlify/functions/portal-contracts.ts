import type {Config} from '@netlify/functions';
import {adminAllowed,json,store,listJSON,type Client} from './_shared/core';
import {financialHandler,financialRuntime} from './_shared/financial-runtime';
import {planContract,type ContractCommand} from '../../src/data/contractModel';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export default financialHandler(async req=>{
 if(!await adminAllowed(req))return json({error:'Acesso administrativo necessário.'},401);
 const repo=financialRuntime().repo;
 if(req.method==='GET'){const clients=await listJSON<Client>('clients/id-'),states=await Promise.all(clients.map(c=>repo.read(c.id)));return json({revision:0,excludedCharges:Object.assign({},...states.map(s=>s.state.excludedCharges||{})),contracts:states.flatMap(s=>s.state.contracts),charges:states.flatMap(s=>Object.entries(s.state.records).filter(([key])=>key.startsWith('charges/')).map(([,q])=>q)),payments:states.flatMap(s=>Object.entries(s.state.records).filter(([key])=>key.startsWith('payments/')).map(([,p])=>p))},200,{'cache-control':'no-store'});}
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Origem ou método recusado.'},403);
 const {command,preview,revision}=await req.json() as {command:ContractCommand;preview?:boolean;revision?:number};
 if(!command||typeof preview!=='boolean')return json({error:'Comando inválido.'},400);
 const client=await store.get(`clients/id-${command.clientId}`,{type:'json'}) as Client|null;if(!client)return json({error:'Cliente indisponível.'},404);
 const calculate=(state:Awaited<ReturnType<typeof repo.read>>['state'])=>planContract({...structuredClone(state),records:{...state.records,[`clients/id-${client.id}`]:{...client,establishments:state.establishments||client.establishments}}},command,today());
 if(preview){const {state,adopted}=await repo.read(client.id);if(!adopted)return json({error:'Cliente aguarda adoção financeira conferida.'},503);const p=calculate(state);return json({revision:state.revision,history:p.history,contract:p.after.contracts.find(c=>c.id===(command.contractId||'contract-'+command.operationId)),summary:p.summary,beforeSummary:p.beforeSummary,duplicate:p.duplicate});}
 // An already completed identical operation may be acknowledged without a second write.
 const current=await repo.read(client.id),candidate=calculate(current.state);if(candidate.duplicate)return json({revision:current.state.revision,duplicate:true});
 if(!Number.isSafeInteger(revision))return json({error:'Revisão da prévia obrigatória.'},428);
 return repo.transaction(client.id,async state=>{const p=calculate(state);state.records=Object.fromEntries(Object.entries(p.after.records).filter(([key])=>!key.startsWith('clients/')&&!key.startsWith('charge-index/')));state.contracts=p.after.contracts;state.completed=p.after.completed;return json({revision:state.revision+1,history:p.history});},revision);
});
export const config:Config={path:'/api/portal/contracts'};
