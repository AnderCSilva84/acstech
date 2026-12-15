import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Pure planning. No SDK, provider, environment credentials or data mutation.
export function planFinancialAdoption(source){
 const errors=[],warnings=[],clients=[],records=source?.records;
 if(source?.schema!==1||!records||!Array.isArray(source.contracts))throw Error('Snapshot schema 1 necessario.');
 const ids=Object.keys(records).filter(k=>k.startsWith('clients/id-')).map(k=>k.slice(11));
 for(const id of ids){
  if(!/^[A-Za-z0-9_-]{1,128}$/.test(id)){errors.push('Identificador de cliente invalido');continue;}
  const client=records['clients/id-'+id],financial=Object.fromEntries(Object.entries(records).filter(([k])=>k.startsWith('charges/'+id+'/')||k.startsWith('payments/'+id+'/'))),contracts=source.contracts.filter(c=>c.clientId===id),completed={};
  for(const [operation,signature]of Object.entries(source.completed||{}))try{if(JSON.parse(signature).clientId===id)completed[operation]=signature;}catch{errors.push('Assinatura de operacao invalida: '+operation);}
  for(const [key,q]of Object.entries(financial)){
   if(q.clientId!==id||q.id!==key.split('/').at(-1)||!Number.isSafeInteger(q.amount)||q.amount<=0)errors.push('Registro financeiro inconsistente: '+key);
   if(key.startsWith('charges/')){
    const validDate=typeof q.dueDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(q.dueDate)&&!Number.isNaN(Date.parse(q.dueDate+'T12:00:00Z'))&&new Date(q.dueDate+'T12:00:00Z').toISOString().slice(0,10)===q.dueDate;
    if(!validDate)errors.push('Vencimento invalido: '+key);
    if(q.contractId&&!contracts.some(c=>c.id===q.contractId))errors.push('Vinculo contratual ausente: '+key);
    if(!q.checkoutState)warnings.push('Checkout desconhecido preservado: '+key);
   }
   if(key.startsWith('payments/')&&q.chargeId&&!financial['charges/'+id+'/'+q.chargeId])errors.push('Pagamento com cobranca ausente: '+key);
  }
  for(const c of contracts)if(!client.establishments?.some(e=>e.id===c.establishmentId))errors.push('Estabelecimento contratual ausente: '+c.id);
  if(new Set((client.establishments||[]).map(e=>e.id)).size!==(client.establishments||[]).length)errors.push('Estabelecimentos duplicados: '+id);
  const state={schema:1,revision:source.revision||0,records:financial,contracts,completed,establishments:structuredClone(client.establishments||[])};
  if(Buffer.byteLength(JSON.stringify(state))>2*1024*1024)errors.push('Limite de documento excedido: '+id);
  clients.push({clientId:id,hash:hash(state),count:Object.keys(financial).length,state});
 }
 for(const [key,q]of Object.entries(records))if(/^(charges|payments)\//.test(key)&&!ids.includes(q.clientId))errors.push('Registro sem cliente: '+key);
 return {schema:1,sourceHash:hash(source),eligible:errors.length===0,errors,warnings,clients};
}
export function verifyFinancialBackup(backup){if(backup?.schema!==1||!Array.isArray(backup.clients)||!backup.eligible)throw Error('Backup nao elegivel');for(const c of backup.clients)if(hash(c.state)!==c.hash)throw Error('Hash divergente: '+c.clientId);return {valid:true,clients:backup.clients.length,sourceHash:backup.sourceHash};}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.argv.includes('--fictitious'))throw Error('Ferramenta local requer --fictitious; operacoes reais nao autorizadas.');
 const inputArg=process.argv.find(a=>a.startsWith('--input='));if(!inputArg)throw Error('Informe --input=arquivo local ficticio');
 const root=resolve('../.local-recovery'),input=resolve(inputArg.slice(8));if(!input.startsWith(root+'\\')&&!input.startsWith(root+'/'))throw Error('Entrada fora da recuperacao local recusada');
 const source=JSON.parse(await readFile(input,'utf8'));
 if(process.argv.includes('--verify')){console.log(JSON.stringify(verifyFinancialBackup(source)));}
 else{
  const customers=Object.entries(source.records||{}).filter(([k])=>k.startsWith('clients/id-'));if(!customers.length||customers.some(([,v])=>!String(v.name).includes('FICT')))throw Error('Somente clientes explicitamente ficticios sao permitidos');
  const plan=planFinancialAdoption(source),out=process.argv.find(a=>a.startsWith('--backup='));
  if(out){if(!plan.eligible)throw Error('Plano inconsistente; backup de adocao recusado');const target=resolve(out.slice(9));if(!target.startsWith(root+'\\')&&!target.startsWith(root+'/'))throw Error('Saida fora da recuperacao local recusada');await mkdir(dirname(target),{recursive:true});await writeFile(target,JSON.stringify(plan,null,2),{flag:'wx',mode:0o600});}
  console.log(JSON.stringify({eligible:plan.eligible,errors:plan.errors,warnings:plan.warnings.length,clients:plan.clients.map(({clientId,hash,count})=>({clientId,hash,count})),sourceHash:plan.sourceHash,applied:false}));if(!plan.eligible)process.exitCode=1;
 }
}
