import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
const origin='http://localhost:5182';
const html=await (await fetch(origin+'/admin')).text();
const main=html.match(/src="([^" ]+\.js)"/)[1];
assert((await (await fetch(origin+main)).text()).includes('/admin/projetos'));
for(const path of ['/admin','/admin/carteira','/admin/clientes','/admin/contratos','/admin/financeiro','/admin/atendimento','/admin/projetos','/admin/site','/admin/configuracoes','/cliente','/'])assert.equal((await fetch(origin+path)).status,200,path);
const adminChunk=(await readdir('.gate051-dist/assets')).find(file=>/^Admin-[\w-]+\.js$/.test(file));const admin=await (await fetch(origin+'/assets/'+adminChunk)).text();assert(admin.includes('Business Manager'));assert(admin.includes('Não disponível'));assert(admin.includes('/api/portal/admin'));
for(const path of ['/api/portal/admin','/api/site-admin/content','/api/site-admin/preview'])assert.equal((await fetch(origin+path)).status,401);
const login=await fetch(origin+'/api/portal/admin-session',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({pin:'654321'})});assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/HttpOnly/);const cookie=login.headers.get('set-cookie').split(';')[0];
const response=await fetch(origin+'/api/portal/admin',{headers:{cookie}});assert.equal(response.status,200);const data=await response.json();assert(Array.isArray(data.clients)&&Array.isArray(data.charges)&&Array.isArray(data.payments)&&Array.isArray(data.requests));assert(data.clients.every(c=>!('pinHash' in c)&&!('salt' in c)));
const clientLogin=await fetch(origin+'/api/portal/login',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({phone:'85900000001',pin:'1234'})});assert.equal(clientLogin.status,200);const token=(await clientLogin.json()).token;
assert.equal((await fetch(origin+'/api/portal/admin',{headers:{authorization:`Bearer ${token}`}})).status,401);
const client=await (await fetch(origin+'/api/portal/data',{headers:{authorization:`Bearer ${token}`}})).json();assert.equal(client.client.id,'demo-a');assert(client.charges.every(c=>c.clientId==='demo-a'));
const publicText=await (await fetch(origin+'/api/site-content')).text();for(const marker of ['pinHash','draftRevision','Empresa Aurora','85900000001','clientId','payments'])assert(!publicText.includes(marker));
const original=JSON.parse(await readFile('../.local-recovery/gate05-validation-manifest.json','utf8'));
for(const file of original.files){const bytes=await readFile('.gate04-dist/'+file.file);assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256);}
for(const name of await readdir('.gate051-dist/assets'))if(name.endsWith('.js')){const bytes=await readFile('.gate051-dist/assets/'+name,'utf8');for(const marker of ['__acsHomologStore','homologacao-ficticia','85900000001','85900000002','ADMIN_API_SECRET'])assert(!bytes.includes(marker));}
const protectedFiles=['netlify/functions/_shared/core.ts','netlify/functions/portal-admin.ts','netlify/functions/portal-data.ts','netlify/functions/portal-checkout.ts','netlify/functions/infinitepay-webhook.ts','src/pages/ClientPortal.tsx'];assert.equal(execFileSync('git',['diff','--name-only','HEAD','--',...protectedFiles],{encoding:'utf8'}).trim(),'');
const guard=spawnSync(process.execPath,['scripts/homologacao.mjs','--check','--gate051'],{encoding:'utf8',env:{...process.env,NODE_ENV:'production'}});assert.notEqual(guard.status,0);assert.match(guard.stderr,/recusada/);
assert((await (await fetch('http://localhost:5181/')).text()).includes('/assets/index-Cgyqo62I.js'));
const audit=await (await fetch(origin+'/__homolog/audit')).json();assert.equal(audit.realNetworkCalls,0);
console.log('PASS Gate 05.1 HTTP: central/modulos, APIs autorizadas, cliente sem privilegio administrativo, privacidade publica e build sem fixtures/segredos.');
console.log('PASS candidata Gate 04 e referencia 5181 preservadas; backend financeiro intacto; simulador recusado em producao.');console.log(JSON.stringify(audit));
