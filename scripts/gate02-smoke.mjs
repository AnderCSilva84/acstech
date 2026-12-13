import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
const origin='http://localhost:5182';
for(const path of ['/','/api/site-content'])assert.equal((await fetch(origin+path)).status,200);
assert.equal((await fetch(origin+'/api/site-admin/content')).status,401);
const login=await fetch(origin+'/api/portal/admin-session',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({pin:'654321'})});assert.equal(login.status,200);
const cookie=login.headers.get('set-cookie').split(';')[0];
const admin=await fetch(origin+'/api/site-admin/content',{headers:{cookie}});assert.equal(admin.status,200);assert(admin.headers.get('etag'));
assert.equal(admin.headers.get('cache-control'),'no-store');
const state=await admin.json();assert.equal(state.draft.schemaVersion,1);
// Deliberately do not publish fixtures into the persistent manual catalogue.
const cross=await fetch(origin+'/api/site-admin/publish',{method:'POST',headers:{cookie,origin:'https://invalid.example','if-match':admin.headers.get('etag')}});assert.equal(cross.status,403);
const protectedPaths=['netlify/functions/_shared/core.ts','netlify/functions/portal-admin.ts','netlify/functions/portal-data.ts','netlify/functions/portal-login.ts','netlify/functions/portal-checkout.ts','netlify/functions/infinitepay-webhook.ts','src/pages/AdminClients.tsx','src/pages/ClientPortal.tsx'];
assert.equal(execFileSync('git',['diff','--name-only','HEAD','--',...protectedPaths],{encoding:'utf8'}).trim(),'');
for(const file of await readdir('dist/assets'))if(file.endsWith('.js')){const bytes=await readFile('dist/assets/'+file,'utf8');assert(!bytes.includes('acs-site-content'));assert(!bytes.includes('__acsHomologStore'));}
const audit=await (await fetch(origin+'/__homolog/audit')).json();assert.equal(audit.realNetworkCalls,0);
console.log('PASS HTTP Gate 02: leitura publica, autenticacao, ETag, no-store, CSRF, preservacao financeira e ausencia do backend/simulador no bundle');
console.log(JSON.stringify(audit));
