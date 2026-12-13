import assert from 'node:assert/strict';
export async function runChecks({invoke,settle,records,audit,origin}) {
 let cookie,tokenA,tokenB;
 const results=[];
 const check=async(name,fn)=>{await fn();results.push(name);console.log('PASS '+name);};
 await check('APIs administrativas e de cliente recusam acesso anonimo',async()=>{
  for(const path of ['/api/portal/admin','/api/portal/data','/api/portal/receipt','/api/portal/payment-reminders'])assert.equal((await invoke(path)).status,401);
  assert.equal((await invoke('/api/portal/admin','POST',{})).status,401);
 });
 await check('Autenticacao administrativa original',async()=>{
  assert.equal((await invoke('/api/portal/admin-session','POST',{pin:'000000'})).status,401);
  const r=await invoke('/api/portal/admin-session','POST',{pin:'654321'});assert.equal(r.status,200);
  assert.match(r.headers.get('set-cookie'),/HttpOnly/);cookie=r.headers.get('set-cookie').split(';')[0];
 });
 await check('Login e isolamento por cliente',async()=>{
  for(const [phone,pin,key] of [['85900000001','1234','a'],['85900000002','5678','b']]){const r=await invoke('/api/portal/login','POST',{phone,pin});assert.equal(r.status,200);const token=(await r.json()).token;if(key==='a')tokenA=token;else tokenB=token;}
  const data=await (await invoke('/api/portal/data','GET',undefined,{authorization:`Bearer ${tokenA}`})).json();
  assert.equal(data.client.id,'demo-a');assert.equal(data.charges.length,3);assert(data.charges.every(c=>c.clientId==='demo-a'));assert.equal(data.client.establishments[0].system,'PDV ACS');
  assert.equal((await invoke('/api/portal/checkout','POST',{chargeId:'demo-b-mensal-1'},{authorization:`Bearer ${tokenA}`})).status,404);
 });
 await check('Cadastro de cliente e estabelecimento com sistema',async()=>{
  const r=await invoke('/api/portal/admin','POST',{action:'client',name:'Cliente C FICTICIO',phone:'85900000003',email:'c@example.invalid',pin:'9012',personType:'pj',document:'00000000000000',establishments:[{name:'Loja C FICTICIA',system:'PDV ACS',url:origin+'/__homolog/system'}]},{cookie});assert.equal(r.status,201);
  const c=await r.json();assert.equal(c.establishments[0].system,'PDV ACS');
  const charge=await invoke('/api/portal/admin','POST',{action:'charge',clientId:c.id,description:'Mensalidade ficticia',amount:99,dueDate:'2027-02-10',category:'service'},{cookie});assert.equal(charge.status,201);assert.equal((await charge.json()).amount,9900);
 });
 await check('Checkout simulado, cancelamento e retorno aprovado',async()=>{
  const r=await invoke('/api/portal/checkout','POST',{chargeId:'demo-a-mensal-1'},{authorization:`Bearer ${tokenA}`});assert.equal(r.status,200);
  const url=new URL((await r.json()).url);assert.equal(url.origin,origin);const id=url.searchParams.get('id');
  assert.equal((await settle(id,false)).status,303);assert.equal(records.get('charges/demo-a/demo-a-mensal-1').status,'pending');
  assert.equal((await settle(id,true)).status,303);assert.equal(records.get('charges/demo-a/demo-a-mensal-1').status,'paid');
  assert.equal((await settle(id,true)).status,303);
 });
 await check('Recibo da cobranca paga e isolamento entre clientes',async()=>{
  const path='/api/portal/receipt?chargeId=demo-a-mensal-1';
  const r=await invoke(path,'GET',undefined,{authorization:`Bearer ${tokenA}`});assert.equal(r.status,200);assert.match(await r.text(),/Empresa Aurora/);
  assert.equal((await invoke(path+'&clientId=demo-a','GET',undefined,{authorization:`Bearer ${tokenB}`})).status,404);
 });
 await check('Baixa manual e ficha financeira da baseline',async()=>{
  const body={action:'payment',clientId:'demo-b',chargeId:'demo-b-mensal-1',paidAt:'2026-12-11',method:'PIX'};
  assert.equal((await invoke('/api/portal/admin','POST',body,{cookie})).status,201);
  assert.equal((await invoke('/api/portal/admin','POST',body,{cookie})).status,200);
  const d=await (await invoke('/api/portal/admin','GET',undefined,{cookie})).json();assert.equal(d.payments.filter(p=>p.clientId==='demo-b').length,1);assert(d.clients.every(c=>!('pinHash' in c)&&!('salt' in c)));
 });
 await check('Solicitacao sem notificacao externa e dados publicos sem clientes',async()=>{
  assert.equal((await invoke('/api/portal/data','POST',{title:'Teste ficticio',details:'Nao enviar notificacao'},{authorization:`Bearer ${tokenA}`})).status,201);
  const publicData=await (await invoke('/api/projects')).text();assert(!publicData.includes('Empresa Aurora'));assert(!publicData.includes('pinHash'));
 });
 await check('Saida real bloqueada e provedor nao configurado para notificacoes',async()=>{
  await assert.rejects(()=>fetch('https://api.resend.com/emails',{method:'POST'}),/bloqueada/);
  assert.equal(globalThis.Netlify.env.get('RESEND_API_KEY'),undefined);assert.equal(audit.realNetworkCalls,0);
 });
 console.log(JSON.stringify({checks:results.length,...audit}));
}
