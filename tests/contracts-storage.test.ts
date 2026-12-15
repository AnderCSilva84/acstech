import {expect,it,vi} from 'vitest';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {createContractLedger} from '../scripts/contract-ledger.mjs';
import {createBlobsContractStorage,createFileContractStorage} from '../scripts/contract-cas-store.mjs';
import {planContract,type ContractCommand} from '../src/data/contractModel';
const today='2026-12-14';
const command=(system:string):ContractCommand=>({operationId:crypto.randomUUID(),action:'create',clientId:'a',establishmentId:'e',system,amount:10000,startsAt:today,firstDue:'2027-01-10',mode:'fixed',count:3,effective:today,includeCurrent:false,reason:'Contrato de teste isolado'});
const records=()=>new Map([['clients/id-a',{id:'a',establishments:[{id:'e'}]}]]);
it('dois adaptadores de arquivo respeitam CAS e releem contratos criados por outro processo',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'contracts-cas-'));try{
  const file=join(dir,'state.json'),a=await createContractLedger({file,records:records(),planContract,today:()=>today}),b=await createContractLedger({file,records:records(),planContract,today:()=>today});
  const ca=command('Sistema A'),cb=command('Sistema B');const [pa,pb]=await Promise.all([a.preview(ca),b.preview(cb)]);expect(pa.revision).toBe(pb.revision);
  const result=await Promise.allSettled([a.commit(ca,pa.revision),b.commit(cb,pb.revision)]);expect(result.filter(r=>r.status==='fulfilled')).toHaveLength(1);expect((await a.read()).contracts).toHaveLength(1);expect((await b.read()).contracts).toHaveLength(1);
  const loser=result[0].status==='rejected'?ca:cb;const fresh=await b.preview(loser);await b.commit(loser,fresh.revision);expect((await a.read()).contracts).toHaveLength(2);
 }finally{await rm(dir,{recursive:true,force:true});}
});
it('arquivo com trava existente recusa escrita sem apagar a trava alheia',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'contracts-cas-'));try{const file=join(dir,'state.json'),storage=createFileContractStorage(file);await writeFile(file+'.lock','owned by another worker');await expect(storage.compareAndSwap(null,{schema:1})).rejects.toMatchObject({status:409});expect(await storage.read()).toEqual({state:null,token:null});}finally{await rm(dir,{recursive:true,force:true});}
});
it('protocolo Blobs usa somente criação condicional/revisão exata e preserva estado em conflito',async()=>{
 let entry:null|{data:unknown;etag:string}=null,seq=0;
 const writes:unknown[]=[];const store={getWithMetadata:async()=>structuredClone(entry),setJSON:async(_key:string,data:unknown,condition:{onlyIfNew?:boolean;onlyIfMatch?:string})=>{writes.push(condition);if(condition.onlyIfNew&&entry||condition.onlyIfMatch&&entry?.etag!==condition.onlyIfMatch)return {modified:false};entry={data:structuredClone(data),etag:`"${++seq}"`};return {modified:true,etag:entry.etag};}};
 const storage=createBlobsContractStorage(store);await storage.compareAndSwap(null,{version:1});expect(writes[0]).toEqual({onlyIfNew:true});await storage.compareAndSwap('"1"',{version:2});expect(writes[1]).toEqual({onlyIfMatch:'"1"'});await expect(storage.compareAndSwap('"1"',{version:3})).rejects.toMatchObject({status:409});expect((await storage.read()).state).toEqual({version:2});
});
it('revisões ausentes/fracas e falhas de persistência são recusadas',async()=>{
 const write=vi.fn();const storage=createBlobsContractStorage({getWithMetadata:async()=>({data:{},etag:'W/"weak"'}),setJSON:write});await expect(storage.read()).rejects.toMatchObject({status:503});await expect(storage.compareAndSwap('W/"weak"',{})).rejects.toMatchObject({status:503});expect(write).not.toHaveBeenCalled();
});
it('resposta sem alteracao de registros nao grava nem invalida a previa financeira',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'contracts-cas-'));try{const save=vi.fn();const ledger=await createContractLedger({file:join(dir,'none.json'),records:records(),planContract,today:()=>today,persistOverride:save});const before=ledger.snapshot();const response=await ledger.dispatch(new Request('http://localhost:5182/api/portal/admin-session',{method:'POST'}),async()=>Response.json({error:'Acesso negado'},{status:401}));expect(response.status).toBe(401);expect(save).not.toHaveBeenCalled();expect(ledger.snapshot()).toEqual(before);}finally{await rm(dir,{recursive:true,force:true});}
});
it('total previsto conserva valores pagos e nao estima historico legado ausente',()=>{
 const base={schema:1 as const,revision:0,contracts:[],completed:{},records:Object.fromEntries(records())};const cmd=command('Sistema');const first=planContract(base,cmd,today);const q=Object.values(first.after.records).find(q=>q.contractId)!;q.status='paid';q.amount=13000;
 const revised=planContract(first.after,{...cmd,operationId:crypto.randomUUID(),action:'edit',contractId:first.after.contracts[0].id,amount:9000},today);expect(revised.summary?.total).toBe(31000);
 const legacy=planContract(base,{...command('Legado'),legacy:true,startsAt:'2025-01-01',firstDue:'2025-01-10'},today);expect(legacy.summary?.total).toBeNull();expect(legacy.summary?.missingHistorical).toBe(3);
});
