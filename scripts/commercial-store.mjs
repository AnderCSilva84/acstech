import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';

// Local fake stores only. No Netlify client, token or network is used here.
export function createCommercialStores({ directory }={}) {
  const stores=new Map(),faults=[];
  const audit=[];
  function nameOf(options){const name=typeof options==='string'?options:options.name;if(!/^acs-site-(content|media)-[a-f0-9]{12}$/.test(name))throw Error('Store comercial local não permitido');return name;}
  function fault(name,operation,key){const index=faults.findIndex(f=>f.store===name&&f.operation===operation&&(!f.key||f.key===key));if(index>=0){faults.splice(index,1);throw Error('Falha comercial simulada');}}
  function getStore(options) {
    const name=nameOf(options);if(stores.has(name))return stores.get(name);
    let entries={},queue=Promise.resolve();
    const file=directory?resolve(directory,name+'.json'):null;
    const ready=file?readFile(file,'utf8').then(raw=>{entries=JSON.parse(raw);}).catch(error=>{if(error.code!=='ENOENT')throw error;}):Promise.resolve();
    const serial=fn=>{const next=queue.then(fn);queue=next.catch(()=>{});return next;};
    const persist=async next=>{
      if(file){await mkdir(directory,{recursive:true});const temp=file+'.'+randomUUID()+'.tmp';await writeFile(temp,JSON.stringify(next),{flag:'wx'});await rename(temp,file);}
      entries=next;
    };
    const result=(entry,type)=>{
      if(type==='json')return JSON.parse(Buffer.from(entry.data,'base64').toString('utf8'));
      const bytes=Buffer.from(entry.data,'base64');
      if(type==='arrayBuffer')return Uint8Array.from(bytes).buffer;
      if(type==='blob')return new Blob([bytes]);
      if(type==='stream')return new Blob([bytes]).stream();
      return bytes.toString('utf8');
    };
    const api={
      async get(key,options={}){await ready;fault(name,'get',key);audit.push({store:name,operation:'get',key});return entries[key]?result(entries[key],options.type):null;},
      async getWithMetadata(key,options={}){await ready;fault(name,'getWithMetadata',key);const entry=entries[key];audit.push({store:name,operation:'getWithMetadata',key});return entry?{data:options.etag===entry.etag?null:result(entry,options.type),metadata:structuredClone(entry.metadata),etag:entry.etag}:null;},
      async getMetadata(key){await ready;fault(name,'getMetadata',key);const entry=entries[key];audit.push({store:name,operation:'getMetadata',key});return entry?{metadata:structuredClone(entry.metadata),etag:entry.etag}:null;},
      set(key,value,options={}){return serial(async()=>{
        await ready;fault(name,'set',key);
        if((options.onlyIfNew&&entries[key])||(options.onlyIfMatch&&entries[key]?.etag!==options.onlyIfMatch))return {modified:false};
        const bytes=typeof value==='string'?Buffer.from(value):value instanceof Blob?Buffer.from(await value.arrayBuffer()):Buffer.from(value);
        const etag='"'+createHash('sha256').update(bytes).update(randomUUID()).digest('hex')+'"';
        await persist({...entries,[key]:{data:bytes.toString('base64'),etag,metadata:options.metadata||{}}});
        audit.push({store:name,operation:'set',key});return {modified:true,etag};
      });},
      setJSON(key,value,options={}){return api.set(key,JSON.stringify(value),options);},
      delete(key){return serial(async()=>{await ready;fault(name,'delete',key);const next={...entries};delete next[key];await persist(next);audit.push({store:name,operation:'delete',key});});},
      async list({prefix=''}={}){await ready;return {blobs:Object.entries(entries).filter(([key])=>key.startsWith(prefix)).map(([key,e])=>({key,etag:e.etag}))};},
    };
    stores.set(name,api);return api;
  }
  return {getStore,audit,failNext(spec){nameOf(spec.store);if(!['get','set','delete','getMetadata','getWithMetadata'].includes(spec.operation))throw Error('Falha desconhecida');faults.push({...spec});}};
}
