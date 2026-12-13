import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
const origin='http://localhost:5181';
for(const path of ['/','/projetos','/cliente','/admin','/admin/clientes','/__homolog']) {
 const r=await fetch(origin+path);assert.equal(r.status,200,path);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);assert.match(r.headers.get('content-security-policy'),/form-action 'self'/);
}
const html=await (await fetch(origin)).text();assert.match(html,/HOMOLOGAÇÃO ISOLADA/);
const script=html.match(/src="([^" ]+\.js)"/)[1];const bundle=await (await fetch(origin+script)).text();
assert(bundle.includes('incremental-promotions'));assert(bundle.includes('incremental-downloads'));assert(!bundle.includes('acs-candidate'));assert(!bundle.includes('__acsHomologStore'));assert(!bundle.includes('Empresa Aurora'));
const css=html.match(/href="([^" ]+\.css)"/)[1];assert.equal((await fetch(origin+css)).status,200);
for(const path of ['/api/portal/admin','/api/portal/data','/api/portal/receipt'])assert.equal((await fetch(origin+path)).status,401);
const login=await fetch(origin+'/api/portal/admin-session',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({pin:'654321'})});assert.equal(login.status,200);
const cookie=login.headers.get('set-cookie').split(';')[0];const data=await (await fetch(origin+'/api/portal/admin',{headers:{cookie}})).json();
assert.equal(data.clients.length,2);assert.equal(data.charges.length,6);assert.equal(data.payments.length,0);
const protectedPaths=['netlify','src/App.tsx','src/components/Layout.tsx','src/styles/global.css','src/styles/portfolio.css','src/pages/Admin.tsx','src/pages/AdminClients.tsx','src/pages/ClientPortal.tsx'];
assert.equal(execFileSync('git',['diff','--name-only','HEAD','--',...protectedPaths],{encoding:'utf8'}).trim(),'');
const production=spawnSync(process.execPath,['scripts/homologacao.mjs','--check'],{encoding:'utf8',env:{...process.env,NODE_ENV:'production'}});assert.notEqual(production.status,0);assert.match(production.stderr,/recusada/);
for(const file of await readdir('dist/assets'))if(file.endsWith('.js')){const content=await readFile('dist/assets/'+file,'utf8');assert(!content.includes('__acsHomologStore'));assert(!content.includes('homologacao-ficticia'));}
console.log('PASS rotas, assets novos, base ficticia limpa, autenticacao HTTP, CSP, recusa em producao e ausencia do simulador no bundle');
console.log('PASS layout, menu, temas, CSS original, rotas, escritorio, portal do cliente e funcoes identicos a baseline publicada');
console.log(JSON.stringify(await (await fetch(origin+'/__homolog/audit')).json()));
