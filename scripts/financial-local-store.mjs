import {createFileContractStorage} from './contract-cas-store.mjs';
import {resolve} from 'node:path';
import {mkdir,readdir} from 'node:fs/promises';
export function createFinancialLocalStores(directory){
 const stores=new Map();return {getStore({name}){if(!/^acs-financial-[a-f0-9]{12}$/.test(name))throw Error('Store financeiro local recusado');if(stores.has(name))return stores.get(name);
 const root=resolve(directory,name),file=key=>{if(!/^clients\/[A-Za-z0-9_-]{1,128}$/.test(key))throw Error('Chave financeira recusada');return createFileContractStorage(resolve(root,key.slice(8)+'.json'));};
 const api={async get(key){return (await file(key).read()).state;},async getWithMetadata(key){const entry=await file(key).read();return entry.state?{data:entry.state,etag:entry.token}:null;},async setJSON(key,value,options={}){const storage=file(key);try{const etag=await storage.compareAndSwap(options.onlyIfNew?null:options.onlyIfMatch,value);return {modified:true,etag};}catch(e){if(e.status===409)return {modified:false};throw e;}},async list({prefix}){await mkdir(root,{recursive:true});return {blobs:(await readdir(root)).filter(n=>n.endsWith('.json')).map(n=>({key:'clients/'+n.slice(0,-5)})).filter(n=>n.key.startsWith(prefix))};},async delete(){throw Error('Exclusao financeira local recusada');}};stores.set(name,api);return api;}};
}
