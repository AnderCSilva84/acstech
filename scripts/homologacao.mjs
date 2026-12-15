// Local-only harness. Never imported by src/ or netlify/functions/.
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomBytes, webcrypto } from 'node:crypto';
import { createCommercialStores } from './commercial-store.mjs';
import {planFinancialAdoption} from './financial-migration.mjs';
import {createFinancialLocalStores} from './financial-local-store.mjs';
import {createContractLedger} from './contract-ledger.mjs';
import {createFileContractStorage} from './contract-cas-store.mjs';

if (process.env.NETLIFY || process.env.CONTEXT || process.env.DEPLOY_ID || process.env.NODE_ENV === 'production') {
  throw new Error('Homologação local recusada em ambiente de deploy/produção.');
}
globalThis.crypto ??= webcrypto;
const port=Number(process.argv.find(value=>value.startsWith('--port='))?.split('=')[1]||5181);
if(![5181,5182].includes(port))throw Error('Porta local não permitida.');
const origin = `http://localhost:${port}`;
const r3=process.argv.includes('--contracts-r3');
const maintenance=process.argv.includes('--mensalidades11')||r3;
const financialStores=createFinancialLocalStores(resolve('../.local-recovery/mensalidades11-r3/documents'));
let legacyStorage,legacyVersion=null,legacyQueue=Promise.resolve();
function persistLegacy(){if(!legacyStorage)return Promise.resolve();const pending=legacyQueue.then(async()=>{legacyVersion=await legacyStorage.compareAndSwap(legacyVersion,{records:Object.fromEntries(records)});});legacyQueue=pending.catch(()=>{});return pending;}
const gate06c=process.argv.includes('--gate06c1')||maintenance;
const gate051=process.argv.includes('--gate051');
const gate04=process.argv.includes('--gate04')||gate051;
const frontendRoot=process.argv.includes('--hotfix01-r1')?'../.local-recovery/hotfix01-r1-build/static':process.argv.includes('--hotfix01')?'../.local-recovery/hotfix01-build/static':r3?'../.local-recovery/mensalidades11-r3-build/static':maintenance?'../.local-recovery/mensalidades11-build/static':gate06c?(process.argv.includes('--midias')?'../.local-recovery/gate06c1-midias-build/static':'../.local-recovery/gate06c1-build/static'):gate051?'.gate051-dist':gate04?'.gate04-dist':process.argv.includes('--gate03')?'.gate03-dist':'dist';
const simulatedDeploy={context:'dev',id:r3?'local-mensalidades11-r3':maintenance?'local-mensalidades11':gate06c?'local-homolog-gate06c1':gate04?'local-homolog-gate04':'local-homolog',published:false};
const values = { PORTAL_SESSION_SECRET: randomBytes(32).toString('hex'), ADMIN_API_SECRET: randomBytes(32).toString('hex'), ADMIN_LOGIN_PIN: '654321', INFINITEPAY_HANDLE: 'homologacao-ficticia', PUBLIC_CHECKOUT_ENABLED: 'true', EMAIL_NOTIFICATIONS_ENABLED: 'false', PAYMENT_REMINDERS_ENABLED: 'false' };
// Preserve the existing signed session lifetime across local simulator restarts.
// This file is outside the served build and is never imported into production.
if(maintenance){const localAuth=createFileContractStorage(resolve('../.local-recovery/mensalidades11-ledger/local-session.json'));let stored=await localAuth.read();if(!stored.state){await localAuth.compareAndSwap(stored.token,{secret:values.PORTAL_SESSION_SECRET});stored=await localAuth.read();}if(!/^[0-9a-f]{64}$/.test(stored.state?.secret||''))throw Error('Chave de sessão local inválida; inicialização recusada');values.PORTAL_SESSION_SECRET=stored.state.secret;}
if(r3){values.ACS_FINANCIAL_MODE='client-cas-v1';values.ACS_FINANCIAL_PAYMENTS='local-simulated';}
globalThis.Netlify = {env:{get:key=>values[key]}};
const records = new Map();
globalThis.__acsHomologStore = {
  get:async key=>structuredClone(records.get(key) ?? null),
  setJSON:async(key,value)=>{records.set(key,structuredClone(value));await persistLegacy();},
  delete:async key=>{records.delete(key);await persistLegacy();},
  list:async({prefix='' }={})=>({blobs:[...records.keys()].filter(key=>key.startsWith(prefix)).map(key=>({key}))}),
};
const sessions = new Map();
const providerStorage=maintenance?createFileContractStorage(resolve(r3?'../.local-recovery/mensalidades11-r3/provider-sessions.json':'../.local-recovery/mensalidades11-ledger/provider-sessions.json')):null;
let providerVersion=null,providerQueue=Promise.resolve();
function persistSimulatedProvider(){if(!providerStorage)return Promise.resolve();const pending=providerQueue.then(async()=>{providerVersion=await providerStorage.compareAndSwap(providerVersion,{sessions:Object.fromEntries(sessions)});});providerQueue=pending.catch(()=>{});return pending;}
const audit = { simulatedCheckout:0, simulatedVerification:0, suppressedNotifications:0, blockedOutbound:0, realNetworkCalls:0 };
// No native fetch reference is retained. Every function's outbound fetch ends here.
globalThis.fetch = async(input,init={})=>{
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  const body = JSON.parse(typeof init.body === 'string' && init.body.startsWith('{') ? init.body : '{}');
  if(url.href === 'https://api.checkout.infinitepay.io/links' && init.method === 'POST') {
    const id=randomBytes(16).toString('hex');
    sessions.set(id,{...body,paid:false});audit.simulatedCheckout++;
    await persistSimulatedProvider();
    return Response.json({url:`${origin}/__homolog/payment?id=${id}`});
  }
  if(url.href === 'https://api.checkout.infinitepay.io/payment_check' && init.method === 'POST') {
    const session=[...sessions.values()].find(s=>s.order_nsu===body.order_nsu && s.transaction===body.transaction_nsu);
    audit.simulatedVerification++;
    return Response.json({paid:!!session?.paid,amount:session?.items.reduce((n,i)=>n+i.price*i.quantity,0)});
  }
  if(url.origin === origin && url.pathname === '/__forms.html') {audit.suppressedNotifications++;return new Response('',{status:200});}
  audit.blockedOutbound++;
  throw new Error(`Saída de rede bloqueada na homologação: ${url.origin}`);
};
const temp=await mkdtemp(resolve(tmpdir(),'acs-homolog-'));
const commercialStores=createCommercialStores({directory:process.argv.includes('--check')?resolve(temp,'commercial'):maintenance?resolve('../.local-recovery/mensalidades11-content'):gate06c?resolve('../.local-recovery/gate06c1-content'):resolve('.homolog-content')});
globalThis.__acsHomologGetStore=options=>{
  const name=typeof options==='string'?options:options.name;
  if(name.startsWith('acs-financial-'))return financialStores.getStore(options);
  if(name.startsWith('acs-portal-')||name==='acs-client-portal')return globalThis.__acsHomologStore;
  return commercialStores.getStore(options);
};
const names=['admin-session','portal-login','portal-admin','portal-data','portal-checkout','portal-receipt','infinitepay-webhook','projects','receipt-share','payment-reminders','site-content','site-admin','site-media',...(r3?['portal-contracts']:[])];
await build({stdin:{contents:names.map((n,i)=>`import * as f${i} from './netlify/functions/${n}.ts';`).join('\n')+`\nexport const functions=[${names.map((_,i)=>`f${i}`).join(',')}];export {planContract} from './src/data/contractModel.ts'; export {createFinancialRepository} from './netlify/functions/_shared/financial-repository.ts'; export {financialStoreNames} from './netlify/functions/_shared/financial-runtime.ts'; export {hashPin} from './netlify/functions/_shared/core.ts'; export {projects} from './src/data/projects.ts'; export {commercialStoreNames} from './netlify/functions/_shared/site-content-service.ts';`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',outfile:resolve(temp,'functions.mjs'),plugins:[{name:'isolated-memory-only',setup(b){b.onResolve({filter:/^@netlify\/blobs$/},()=>({path:'memory',namespace:'homolog'}));b.onLoad({filter:/.*/,namespace:'homolog'},()=>({contents:'export const getStore=options=>globalThis.__acsHomologGetStore(options);'}));}}]});
const bundled=await import(pathToFileURL(resolve(temp,'functions.mjs')).href);
const routes=bundled.functions.flatMap(f=>(Array.isArray(f.config.path)?f.config.path:[f.config.path]).map(path=>({pattern:new RegExp('^'+path.replace(/:id/g,'([^/]+)')+'$'),handler:f.default})));
let contractLedger;
async function dispatchOriginal(req){
  for(const route of routes){const match=new URL(req.url).pathname.match(route.pattern);if(match)return route.handler(req,{deploy:simulatedDeploy,ip:'127.0.0.1',geo:{},params:{id:match[1]}});}
  return Response.json({error:'API indisponível na homologação.'},{status:404});
}
async function dispatch(req){
 if(!contractLedger)return dispatchOriginal(req);
 if(new URL(req.url).pathname==='/api/portal/contracts'){
  const allowed=await dispatchOriginal(new Request(origin+'/api/portal/admin',{headers:req.headers}));if(allowed.status!==200)return Response.json({error:'Acesso administrativo necessário'},{status:401});
  if(req.method==='GET'){const state=await contractLedger.read();return Response.json({revision:state.revision,contracts:state.contracts,charges:Object.entries(state.records).filter(([key])=>key.startsWith('charges/')).map(([,q])=>q),payments:Object.entries(state.records).filter(([key])=>key.startsWith('payments/')).map(([,p])=>p)});}
  if(req.method!=='POST'||req.headers.get('origin')!==origin)return Response.json({error:'Origem ou método recusado'},{status:403});
  try{const {command,revision,preview}=await req.json();const result=preview?await contractLedger.preview(command):await contractLedger.commit(command,revision);return Response.json(result);}catch(e){return Response.json({error:e.message},{status:e.status||400});}
 }
 return contractLedger.dispatch(req,dispatchOriginal);
}
async function invoke(path,method='GET',body,headers={}) {
  const req=new Request(origin+path,{method,headers:{'content-type':'application/json',origin,...headers},body:body===undefined?undefined:JSON.stringify(body)});
  return dispatch(req);
}
async function seed() {
  records.clear();sessions.clear();
  records.set('projects/catalog',bundled.projects);
  if(gate06c)records.set('projects/catalog',JSON.parse(await readFile('../.local-recovery/gate06b-approved-projects.json','utf8')));
  for(const [id,name,phone,pin] of [['demo-a','Empresa Aurora FICTÍCIA','85900000001','1234'],['demo-b','Empresa Boreal FICTÍCIA','85900000002','5678']]) {
    const salt=randomBytes(16).toString('hex');
    const client={id,name,phone,email:`${id}@example.invalid`,personType:'pj',document:'00000000000000',establishments:[{id:`loja-${id}`,name:`Loja ${id} FICTÍCIA`,system:'PDV ACS',url:`${origin}/__homolog/system`}],pinHash:await bundled.hashPin(pin,salt),salt,active:true};
    records.set(`clients/id-${id}`,client);records.set(`clients/phone-${phone}`,client);
    for(let n=1;n<=(maintenance?36:3);n++) {const now=new Date();const period=gate06c?new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+n-2,1)).toISOString().slice(0,7):`2027-0${n}`;const charge={id:`${id}-mensal-${n}`,clientId:id,description:`Mensalidade FICTÍCIA ${n}/3`,amount:9900,dueDate:`${period}-10`,status:'pending',createdAt:new Date().toISOString()};records.set(`charges/${id}/${charge.id}`,charge);records.set(`charge-index/${charge.id}`,{clientId:id});}
    if(gate06c)records.set(`payments/${id}/partial`,{id:'partial',clientId:id,chargeId:`${id}-mensal-2`,description:'Recebimento parcial FICTÍCIO',amount:2500,paidAt:new Date().toISOString(),method:'SIMULADO'});
  }
}
async function settle(id,paid) {
  const session=sessions.get(id);if(!session)return new Response('Sessão inexistente',{status:404});
  if(paid){session.paid=true;session.transaction ??= `sim-${randomBytes(8).toString('hex')}`;
    await persistSimulatedProvider();
    const response=await invoke('/api/infinitepay/webhook','POST',{order_nsu:session.order_nsu,transaction_nsu:session.transaction,invoice_slug:id,amount:session.items.reduce((n,i)=>n+i.price*i.quantity,0),capture_method:'SIMULADO — sem transferência',receipt_url:`${origin}/cliente`});
    if(!response.ok)return response;
  }
  const target=new URL(session.redirect_url);if(target.origin!==origin)throw Error('Retorno externo recusado');
  if(!paid){target.searchParams.delete('pagamento');target.searchParams.set('simulacao','cancelada');if(target.pathname.startsWith('/checkout/'))target.pathname='/checkout/cancelado';}
  return new Response(null,{status:303,headers:{location:target.href}});
}
await seed();
const {runChecks}=await import('./homolog-checks.mjs');
if(!maintenance&&!process.argv.includes('--commercial-only'))await runChecks({invoke,settle,records,audit,origin});
await seed(); // Manual session always starts clean, without automated test writes.
if(r3&&!(await providerStorage.read()).state){let previous;try{previous=JSON.parse(await readFile('../.local-recovery/mensalidades11-ledger/provider-sessions.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}if(previous)await providerStorage.compareAndSwap(null,previous);}
if(providerStorage){const persisted=await providerStorage.read();providerVersion=persisted.token;for(const [id,session] of Object.entries(persisted.state?.sessions||{}))sessions.set(id,session);}
if(maintenance&&!r3)contractLedger=await createContractLedger({file:resolve('../.local-recovery/mensalidades11-ledger/state.json'),records,planContract:bundled.planContract,today:()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())});
if(r3){
 legacyStorage=createFileContractStorage(resolve('../.local-recovery/mensalidades11-r3/legacy.json'));const previous=await legacyStorage.read();legacyVersion=previous.token;const original=JSON.parse(await readFile('../.local-recovery/mensalidades11-ledger/state.json','utf8'));const raw=previous.state?.records||original.records;records.clear();for(const [key,value]of Object.entries(raw))records.set(key,value);if(!previous.state)await persistLegacy();
 const names=bundled.financialStoreNames(simulatedDeploy),repo=bundled.createFinancialRepository(globalThis.__acsHomologStore,financialStores.getStore({name:names.documents}));
 const plan=planFinancialAdoption(original);if(!plan.eligible)throw Error('Adocao ficticia inconsistente: '+plan.errors.join('; '));for(const entry of plan.clients){const current=await repo.read(entry.clientId);if(!current.adopted)await repo.adopt(entry.clientId,entry.state);}
}
if(gate06c){
 const auth={'x-admin-secret':values.ADMIN_API_SECRET};const loaded=await invoke('/api/site-admin/content','GET',undefined,auth);if(!loaded.ok)throw Error('Falha na leitura isolada');const state=await loaded.json();
 if(!state.active&&!state.draft.products.length){const content=JSON.parse(await readFile('../.local-recovery/gate06b-approved-content.json','utf8'));const saved=await invoke('/api/site-admin/content','PUT',{content},{...auth,'if-match':loaded.headers.get('x-site-etag')});if(!saved.ok)throw Error('Falha no catálogo isolado');const published=await invoke('/api/site-admin/products','POST',undefined,{...auth,'if-match':saved.headers.get('x-site-etag')});if(!published.ok)throw Error('Falha na publicação isolada');}
}
if(process.argv.includes('--check')){const {runCommercialChecks}=await import('./commercial-checks.mjs');await runCommercialChecks({dispatch,commercialStores,origin,records,storeNames:bundled.commercialStoreNames(simulatedDeploy)});console.log(JSON.stringify(audit));await rm(temp,{recursive:true,force:true});process.exit(0);}
const banner=`<style>.contract-overlay,.settlement-backdrop{top:72px}.contract-modal,.settlement-dialog{max-height:calc(100dvh - 96px)}@media(min-width:621px){.contract-overlay,.settlement-backdrop{top:40px}.contract-modal,.settlement-dialog{max-height:calc(100dvh - 72px)}}</style><div style="position:sticky;top:0;z-index:99999;background:#ffdf80;color:#142239;padding:8px;text-align:center;font:14px system-ui">HOMOLOGAÇÃO ISOLADA · DADOS FICTÍCIOS · PAGAMENTOS SIMULADOS · <a href="/__homolog">Instruções</a></div><script>document.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&new URL(a.href,location.href).origin!==location.origin){e.preventDefault();alert('Link externo bloqueado na homologação segura.');}},true);if('serviceWorker' in navigator)navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()));</script>`;
const html=body=>new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Homologação ACS</title><body style="font:17px/1.6 system-ui;max-width:850px;margin:40px auto;padding:20px">${body}</body></html>`,{headers:{'content-type':'text/html; charset=utf-8'}});
const server=createServer(async(req,res)=>{try{
  if(![`localhost:${port}`,`127.0.0.1:${port}`].includes(req.headers.host)){res.writeHead(403);res.end();return;}
  if(req.headers.origin && req.headers.origin!==origin){res.writeHead(403);res.end();return;}
  const url=new URL(req.url,origin);let response;
  if(url.pathname==='/__homolog')response=html(`<h1>Homologação isolada</h1><p>${maintenance?'Contratos, mensalidades e sessões fictícias persistem localmente entre reinícios.':'Dados apenas em memória. Reiniciar apaga os testes.'} Nenhuma credencial de produção carregada; chamadas externas bloqueadas.</p><p><a href="/">Portal</a> · <a href="/cliente">Cliente</a> · <a href="/admin/clientes">Escritório</a></p><p>Admin: PIN <b>654321</b>. Cliente Aurora: telefone <b>85900000001</b>, PIN <b>1234</b>. Cliente Boreal: telefone <b>85900000002</b>, PIN <b>5678</b>.</p><p>Use somente dados inventados. Há três mensalidades por cliente e estabelecimentos fictícios. Checkout abre uma página local para aprovar ou cancelar. E-mails e notificações não são enviados. Links externos são bloqueados neste ambiente.</p><p>Temas claro e escuro originais preservados.</p>`);
  else if(url.pathname==='/__homolog/system')response=html('<h1>Sistema contratado FICTÍCIO</h1><p>Acesso local de demonstração. Nenhum sistema real é aberto.</p><a href="/cliente">Voltar</a>');
  else if(url.pathname==='/__homolog/audit')response=Response.json(audit);
  else if(url.pathname==='/__homolog/payment'){
    const id=url.searchParams.get('id');if(!sessions.has(id))response=new Response('Sessão inexistente',{status:404});
    else if(req.method==='POST'){let body='';for await(const chunk of req)body+=chunk;response=await settle(id,new URLSearchParams(body).get('result')==='paid');}
    else response=html(`<h1>InfinitePay SIMULADA</h1><p>Nenhum dinheiro será movimentado.</p><form method="post"><button name="result" value="paid">Simular pagamento aprovado</button> <button name="result" value="cancelled">Cancelar e retornar</button></form>`);
  }
  else if(url.pathname==='/__homolog/fault'&&req.method==='POST'){
    if(req.headers.origin!==origin||(await invoke('/api/portal/admin','GET',undefined,{cookie:req.headers.cookie||''})).status!==200)response=new Response('Acesso negado',{status:403});
    else{let data='';for await(const chunk of req){data+=chunk;if(data.length>4096)throw Error('Corpo muito grande');}commercialStores.failNext(JSON.parse(data));response=Response.json({armed:true});}
  }
  else if(url.pathname.startsWith('/api/')){
    const chunks=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>2*1024*1024+4096){res.writeHead(413);res.end('Corpo muito grande');return;}chunks.push(chunk);}
    const headers=Object.fromEntries(Object.entries(req.headers).filter(([,v])=>typeof v==='string'));
    response=await dispatch(new Request(url,{method:req.method,headers,body:length?Buffer.concat(chunks):undefined}));
  }
  else if(url.pathname==='/sw.js')response=new Response('',{status:404});
  else {const isAsset=url.pathname.startsWith('/assets/')||url.pathname.startsWith('/acs-site/')||/^\/[\w-]+\.(svg|png|webp|ico)$/.test(url.pathname);const file=resolve(frontendRoot,isAsset?'.'+decodeURIComponent(url.pathname):'index.html');if(!file.startsWith(resolve(frontendRoot)+'/')&&!file.startsWith(resolve(frontendRoot)+'\\'))throw Error('Caminho recusado');let content=await readFile(file);const mime={'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.html':'text/html; charset=utf-8'}[extname(file)]||'application/octet-stream';if(extname(file)==='.html')content=Buffer.from(content.toString().replace('<body>','<body>'+banner));response=new Response(content,{headers:{'content-type':mime}});}
  res.writeHead(response.status,{...Object.fromEntries(response.headers),'cache-control':'no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; form-action 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'"});res.end(Buffer.from(await response.arrayBuffer()));
 }catch(error){console.error(error.message);res.writeHead(500,{'content-type':'application/json'});res.end(JSON.stringify({error:'Falha local de homologação; nenhuma operação externa executada.'}));}});
server.listen(port,'127.0.0.1',()=>console.log(`Homologação segura: ${origin}/__homolog`));
