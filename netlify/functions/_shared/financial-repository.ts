import {AsyncLocalStorage} from 'node:async_hooks';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import type {ContractLedger,FinancialRecord} from '../../../src/data/contractModel';
export interface BlobStore {
 get(key:string,options?:{type?:'json'}):Promise<unknown>;
 getWithMetadata(key:string,options:{type:'json'}):Promise<{data:unknown;etag:string}|null>;
 setJSON(key:string,value:unknown,options?:{onlyIfNew?:boolean;onlyIfMatch?:string}):Promise<{modified:boolean;etag?:string}>;
 list(options:{prefix:string}):Promise<{blobs:{key:string}[]}>;
 delete(key:string):Promise<unknown>;
}
export const financialFailure=(message:string,status=409):never=>{throw Object.assign(Error(message),{status});};
export const validClient=(id:unknown):id is string=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export const financialKey=(key:string)=>/^(charges|payments)\//.test(key);
type Stage={id:string;state:ContractLedger};
export function createFinancialRepository(legacy:BlobStore,documents:BlobStore){
 const stages=new AsyncLocalStorage<Stage>();
 const views=new Map<string,Promise<ContractLedger>>();
 const keyFor=(id:string)=>{if(!validClient(id))financialFailure('Cliente inválido.',400);return 'clients/'+id;};
 function validate(state:ContractLedger,id:string){
  if(state?.schema!==1||!Number.isSafeInteger(state.revision)||state.revision<0||!state.records||!state.completed||!Array.isArray(state.contracts))financialFailure('Estado financeiro inválido; operação bloqueada.',503);
  for(const [key,q]of Object.entries(state.records))if(!new RegExp(`^(charges|payments)/${id}/[^/]+$`).test(key)||q.clientId!==id||key.split('/').at(-1)!==q.id)financialFailure('Referência financeira inválida.',503);
  for(const c of state.contracts)if(c.clientId!==id||!c.id||!Array.isArray(c.history))financialFailure('Contrato de outro cliente recusado.',503);
  if(state.establishments&&(new Set(state.establishments.map(e=>e.id)).size!==state.establishments.length||state.contracts.some(c=>!state.establishments!.some(e=>e.id===c.establishmentId))))financialFailure('Referência de estabelecimento inválida.',503);
  if(Buffer.byteLength(JSON.stringify(state),'utf8')>2*1024*1024)financialFailure('Estado financeiro excede o limite conservador de 2 MiB; requer revisão.',413);
  return state;
 }
 async function legacyState(id:string):Promise<ContractLedger>{const records:Record<string,FinancialRecord>={};for(const prefix of [`charges/${id}/`,`payments/${id}/`]){const {blobs}=await legacy.list({prefix});for(const b of blobs){const value=await legacy.get(b.key,{type:'json'});if(!value)financialFailure('Registro legado ausente durante leitura.',503);records[b.key]=value as FinancialRecord;}}return validate({schema:1,revision:0,records,contracts:[],completed:{}},id);}
 async function read(id:string){const entry=await documents.getWithMetadata(keyFor(id),{type:'json'});if(!entry)return {state:await legacyState(id),etag:null,adopted:false};if(!entry.etag||entry.etag.startsWith('W/'))financialFailure('Revisão persistente indisponível.',503);return {state:validate(entry.data as ContractLedger,id),etag:entry.etag,adopted:true};}
 async function save(id:string,state:ContractLedger,etag:string|null){validate(state,id);const result=await documents.setJSON(keyFor(id),state,etag===null?{onlyIfNew:true}:{onlyIfMatch:etag});if(!result.modified)financialFailure('Dados alterados. Refaça a prévia.',409);if(!result.etag||result.etag.startsWith('W/'))financialFailure('Resultado da gravação requer releitura; não repetir emissão.',503);return result.etag;}
 async function transaction<T>(id:string,work:(state:ContractLedger)=>Promise<T>,revision?:number){
  const current=await read(id);if(!current.adopted)financialFailure('Cliente aguarda adoção financeira conferida; somente leitura disponível.',503);
  if(revision!==undefined&&revision!==current.state.revision)financialFailure('Dados alterados. Refaça a prévia.');
  const next=structuredClone(current.state);const result=await stages.run({id,state:next},()=>work(next));
  if(result instanceof Response&&!result.ok)return result;
  if(!isDeepStrictEqual(next,current.state)){next.revision=current.state.revision+1;await save(id,next,current.etag);}return result;
 }
 const viewState=(id:string)=>{const stage=stages.getStore();if(stage?.id===id)return Promise.resolve(stage.state);if(!views.has(id))views.set(id,read(id).then(r=>r.state));return views.get(id)!;};
 async function get(key:string){if(financialKey(key)){const state=await viewState(key.split('/')[1]);return structuredClone(state.records[key]??null);}const raw=await legacy.get(key,{type:'json'});if(raw&&key.startsWith('clients/id-')){const state=await viewState(key.slice(11));if(state.establishments)return {...raw as object,establishments:structuredClone(state.establishments)};}return raw;}
 async function list(prefix:string){if(!/^(charges|payments)\//.test(prefix))return legacy.list({prefix});const id=prefix.split('/')[1];if(id){const state=await viewState(id);return {blobs:Object.keys(state.records).filter(key=>key.startsWith(prefix)).map(key=>({key}))};}const clients=await legacy.list({prefix:'clients/id-'}),keys:string[]=[];for(const c of clients.blobs){const state=await viewState(c.key.slice('clients/id-'.length));keys.push(...Object.keys(state.records).filter(key=>key.startsWith(prefix)));}return {blobs:keys.map(key=>({key}))};}
 const view={get:async(key:string)=>get(key),list:async({prefix}:{prefix:string})=>list(prefix),setJSON:async(key:string,value:unknown)=>{if(financialKey(key)){const stage=stages.getStore();if(!stage||key.split('/')[1]!==stage.id)financialFailure('Gravação financeira fora da transação recusada.',503);stage!.state.records[key]=structuredClone(value as FinancialRecord);return {modified:true};}if(key.startsWith('charge-index/'))return {modified:true};return legacy.setJSON(key,value);},delete:async(key:string)=>{if(financialKey(key)||key.startsWith('charge-index/'))financialFailure('Exclusão de registro financeiro preservado recusada.');return legacy.delete(key);}};
 async function findCharge(id:string){const clients=await legacy.list({prefix:'clients/id-'});let found:string|null=null;for(const c of clients.blobs){const clientId=c.key.slice('clients/id-'.length);if((await read(clientId)).state.records[`charges/${clientId}/${id}`]){if(found)financialFailure('Identificador de cobrança ambíguo.',503);found=clientId;}}return found;}
 // Tooling only: no HTTP endpoint exposes adoption or restoration.
 async function adopt(id:string,input:ContractLedger){const state=validate(structuredClone(input),id);if((await documents.getWithMetadata(keyFor(id),{type:'json'})))financialFailure('Cliente já adotado; não sobrescrever.');await save(id,state,null);return {clientId:id,hash:digest(state),records:Object.keys(state.records).length,revision:state.revision};}
 return {legacy,view,read,transaction,findCharge,adopt,validate};
}
