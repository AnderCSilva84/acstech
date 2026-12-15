import type {Config} from '@netlify/functions';
import {authenticate,json,store,type Client} from './_shared/core';
import {financialHandler,financialRuntime,financialFetch,assertFinancialProvider} from './_shared/financial-runtime';
import {financialFailure} from './_shared/financial-repository';
export default financialHandler(async req=>{
 if(req.method!=='POST')return json({error:'Método não permitido.'},405);
 const user=await authenticate(req);if(!user)return json({error:'Sessão inválida.'},401);
 const {chargeId}=await req.json();if(typeof chargeId!=='string'||/[\\/]/.test(chargeId))return json({error:'Cobrança inválida.'},400);
 assertFinancialProvider();
 const repo=financialRuntime().repo,key=`charges/${user.sub}/${chargeId}`,order='acs-'+crypto.randomUUID();
 const reserved=await repo.transaction(user.sub,async state=>{const q=state.records[key];if(!q||q.status==='paid')financialFailure('Cobrança indisponível.',404);if(q.checkoutState==='issued'&&q.checkoutUrl&&q.checkoutAmount===q.amount)return {existing:String(q.checkoutUrl),charge:q};if(q.checkoutState==='reserved'||q.checkoutState==='issued')financialFailure('Checkout requer conferência; não reemitir.');if(!Number.isSafeInteger(q.amount)||Number(q.amount)<=0)financialFailure('Valor inválido.',400);q.checkoutState='reserved';q.checkoutAmount=q.amount;q.checkoutOrder=order;q.checkoutHistory=[...(Array.isArray(q.checkoutHistory)?q.checkoutHistory:[]),{order,amount:q.amount,at:new Date().toISOString(),status:'reserved'}];return {existing:null,charge:structuredClone(q)};});
 if(reserved.existing)return json({url:reserved.existing});
 const client=await store.get(`clients/id-${user.sub}`,{type:'json'}) as Client|null,origin=new URL(req.url).origin,q=reserved.charge;
 // No CAS retry can repeat this external side effect. Failure leaves a durable reservation.
 const response=await financialFetch('https://api.checkout.infinitepay.io/links',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({handle:'acs1984',order_nsu:order,redirect_url:`${origin}/cliente?pagamento=retorno`,webhook_url:`${origin}/api/infinitepay/webhook`,items:[{quantity:1,price:q.amount,description:q.description}],customer:client?{name:client.name,phone_number:`+55${client.phone}`}:undefined})});
 if(!response.ok)return json({error:'Emissão não confirmada. Reserva mantida para conferência.'},502);
 const result=await response.json();if(typeof result.url!=='string'||!/^https:\/\//.test(result.url)&&!(financialRuntime().context.deploy.context==='dev'&&result.url.startsWith(origin+'/__homolog/payment')))financialFailure('Resposta de checkout inválida; conferir reserva.',502);
 await repo.transaction(user.sub,async state=>{const current=state.records[key];if(current.checkoutOrder!==order||current.amount!==q.amount||current.status==='paid')financialFailure('Checkout requer reconciliação; reserva preservada.');current.checkoutState='issued';current.checkoutUrl=result.url;const history=current.checkoutHistory as {status:string;url?:string}[];history.at(-1)!.status='issued';history.at(-1)!.url=result.url;});
 return json({url:result.url});
});
export const config:Config={path:'/api/portal/checkout'};
