import {readFile,writeFile,mkdir,rename,open,unlink} from 'node:fs/promises';
import {dirname} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const conflict=()=>Object.assign(Error('Gravação concorrente. Recarregue e refaça a prévia.'),{status:409});
const token=bytes=>createHash('sha256').update(bytes).digest('hex');
// Local CAS adapter. The exclusive lock is never stolen on a timer: a crashed
// process requires explicit recovery, rather than risking concurrent writers.
export function createFileContractStorage(file){
 const read=async()=>{try{const bytes=await readFile(file);return {state:JSON.parse(bytes.toString('utf8')),token:token(bytes)};}catch(error){if(error.code==='ENOENT')return {state:null,token:null};throw error;}};
 return {read,async compareAndSwap(expected,next){
  await mkdir(dirname(file),{recursive:true});let lock;
  try{lock=await open(file+'.lock','wx');}catch(error){if(error.code==='EEXIST')throw conflict();throw error;}
  const temp=file+'.'+randomUUID()+'.tmp';
  try{const current=await read();if(current.token!==expected)throw conflict();const bytes=Buffer.from(JSON.stringify(next));await writeFile(temp,bytes,{flag:'wx'});await rename(temp,file);return token(bytes);}
  finally{await lock.close();await unlink(file+'.lock');await unlink(temp).catch(error=>{if(error.code!=='ENOENT')throw error;});}
 }};
}
// Same single-key protocol for the existing Blobs SDK. No store is selected,
// copied or initialized implicitly; callers supply an explicitly isolated store.
export function createBlobsContractStorage(store){
 const strong=value=>{if(typeof value!=='string'||!value||value.startsWith('W/'))throw Object.assign(Error('Armazenamento não forneceu revisão forte.'),{status:503});return value;};
 return {async read(){const entry=await store.getWithMetadata('ledger',{type:'json'});return {state:entry?.data??null,token:entry?strong(entry.etag):null};},async compareAndSwap(expected,next){
  if(expected!==null)strong(expected);
  const result=await store.setJSON('ledger',next,expected===null?{onlyIfNew:true}:{onlyIfMatch:expected});if(!result.modified)throw conflict();return strong(result.etag);
 }};
}
