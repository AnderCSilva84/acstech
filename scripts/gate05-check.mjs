// Read-only checks against the approved local candidate. All mutating regression
// scenarios run separately with --check, in disposable stores and fake finance.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { execFileSync, spawnSync } from 'node:child_process';
import { resolve, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
const origin='http://localhost:5182';
const json=async(path,headers={})=>{const r=await fetch(origin+path,{headers});assert.equal(r.status,200,path);return r.json();};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function files(root){const found=[];for(const entry of await readdir(root,{withFileTypes:true})){const path=resolve(root,entry.name);if(entry.isDirectory())found.push(...await files(path));else found.push(path);}return found;}
const manifest=[];
const approved=resolve('.gate04-dist'),rebuilt=resolve('.gate05-dist');
const approvedFiles=(await files(approved)).map(path=>relative(approved,path)).sort();
assert.deepEqual((await files(rebuilt)).map(path=>relative(rebuilt,path)).sort(),approvedFiles);
for(const name of approvedFiles){
 const before=await readFile(resolve(approved,name)),after=await readFile(resolve(rebuilt,name));assert.equal(hash(after),hash(before),`Build changed: ${name}`);
 manifest.push({file:name,bytes:before.length,sha256:hash(before),...(name.endsWith('.js')||name.endsWith('.css')?{gzipBytes:gzipSync(before).length}:{})});
 if(name.endsWith('.js'))for(const forbidden of ['__acsHomologStore','homologacao-ficticia','85900000001','85900000002','PORTAL_SESSION_SECRET','ADMIN_API_SECRET'])assert(!before.toString().includes(forbidden),`Private/simulator marker in ${name}`);
}
console.log(`PASS build reproduzido: ${manifest.length} arquivos identicos a candidata homologada; nenhum segredo/fixture financeiro ou simulador no JavaScript.`);
for(const path of ['/','/solucoes','/projetos','/projetos/familia-na-trip','/projetos/dashboard-hospitalar','/sobre','/contato','/cliente','/admin','/admin/clientes','/admin/site']){
 const r=await fetch(origin+path);assert.equal(r.status,200,path);assert.match(r.headers.get('content-type'),/text\/html/);assert.match(r.headers.get('content-security-policy'),/connect-src 'self'/);assert.match(r.headers.get('content-security-policy'),/form-action 'self'/);assert.equal(r.headers.get('x-content-type-options'),'nosniff');
}
for(const path of ['/api/portal/admin','/api/portal/data','/api/portal/receipt','/api/portal/payment-reminders','/api/site-admin/content','/api/site-admin/preview?includeInactive=true'])assert.equal((await fetch(origin+path)).status,401,path);
assert.equal((await fetch(origin+'/api/site-admin/campaign',{method:'POST',headers:{origin,'content-type':'application/json'},body:'{"bannerId":"not-authorized","action":"publish"}'})).status,401);
assert.equal((await fetch(origin+'/api/site-admin/content',{headers:{origin:'https://foreign.invalid'}})).status,403);
const login=await fetch(origin+'/api/portal/admin-session',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({pin:'654321'})});assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/HttpOnly/);assert.match(login.headers.get('set-cookie'),/SameSite=Strict|SameSite=Lax/i);const cookie=login.headers.get('set-cookie').split(';')[0];
const adminBefore=await json('/api/site-admin/content',{cookie}),publicBefore=await json('/api/site-content');
assert(Array.isArray(adminBefore.publishedBanners));assert.deepEqual(Object.keys(publicBefore).sort(),['assets','content']);
const publicJson=JSON.stringify(publicBefore);for(const forbidden of ['pinHash','draftRevision','publishedBanners','releases','85900000001','85900000002','Empresa Aurora','Empresa Boreal'])assert(!publicJson.includes(forbidden),forbidden);
const now=Date.now();for(const item of [...publicBefore.content.banners,...publicBefore.content.products])assert(item.enabled&&(!item.startsAt||Date.parse(item.startsAt)<=now)&&(!item.endsAt||Date.parse(item.endsAt)>now));
for(const [id,asset] of Object.entries(publicBefore.assets)){
 assert.deepEqual(Object.keys(asset).sort(),['contentType','height','width']);const r=await fetch(origin+'/api/site-media/'+id);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),asset.contentType);assert.equal(hash(Buffer.from(await r.arrayBuffer())),adminBefore.media.find(m=>m.id===id).sha256);
}
let privateMedia=0;for(const media of adminBefore.media)if(!publicBefore.assets[media.id]){assert.equal((await fetch(origin+'/api/site-media/'+media.id)).status,404);privateMedia++;}
for(const path of ['/.env','/.git/config','/scripts/homologacao.mjs']){const r=await fetch(origin+path);assert.match(r.headers.get('content-type'),/text\/html/);assert.match(await r.text(),/<html/);}
for(const [key,value] of [['NODE_ENV','production'],['CONTEXT','production'],['NETLIFY','true'],['DEPLOY_ID','gate05-safety-check']]){
 const check=spawnSync(process.execPath,['scripts/homologacao.mjs','--check','--gate04'],{encoding:'utf8',env:{...process.env,[key]:value},timeout:10000});assert.notEqual(check.status,0);assert.match(check.stderr,/recusada/);
}
const protectedPaths=['src/pages/Home.tsx','src/pages/AdminClients.tsx','src/pages/ClientPortal.tsx','src/components/Layout.tsx','src/components/PromotionCarousel.tsx','src/components/SoftwareCenter.tsx','src/styles/public-home.css','src/styles/incremental.css','netlify/functions/_shared/core.ts','netlify/functions/portal-admin.ts','netlify/functions/portal-data.ts','netlify/functions/portal-checkout.ts','netlify/functions/infinitepay-webhook.ts'];
const baselineProtected=protectedPaths.filter(path=>!['src/pages/Home.tsx','src/components/PromotionCarousel.tsx','src/components/SoftwareCenter.tsx','src/styles/public-home.css','src/styles/incremental.css'].includes(path));
assert.equal(execFileSync('git',['diff','--name-only','HEAD','--',...baselineProtected],{encoding:'utf8'}).trim(),'');
assert.deepEqual(await json('/api/site-admin/content',{cookie}),adminBefore);
const audit=await json('/__homolog/audit');assert.equal(audit.realNetworkCalls,0);
await writeFile(resolve('../.local-recovery/gate05-validation-manifest.json'),JSON.stringify({schemaVersion:1,checkedAt:new Date().toISOString(),origin,buildMatchesApproved:true,privateMediaChecked:privateMedia,audit,files:manifest},null,2));
console.log('PASS HTTP: portal, cases, cliente, escritorio e gerenciamento; autenticacao, CSP, privacidade, integridade das imagens e stores preservados.');
console.log('PASS simulador recusa producao/deploy; funcoes financeiras e autenticacao preservadas; zero chamadas financeiras reais.');
console.log(JSON.stringify({publicCampaigns:publicBefore.content.banners.length,publicProducts:publicBefore.content.products.length,privateMediaChecked:privateMedia,...audit}));
