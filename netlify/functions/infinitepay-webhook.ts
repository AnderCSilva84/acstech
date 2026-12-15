import type {Config} from '@netlify/functions';
import {json} from './_shared/core';
import {financialHandler,financialRuntime,financialFetch} from './_shared/financial-runtime';
import {financialFailure} from './_shared/financial-repository';
export default financialHandler(async req=>{
 if(req.method!=='POST')return json({},405);const event=await req.json();if(typeof event.order_nsu!=='string'||typeof event.transaction_nsu!=='string'||!Number.isSafeInteger(event.amount)||event.amount<=0)return json({error:'Evento inválido.'},400);
 const repo=financialRuntime().repo,clients=await repo.legacy.list({prefix:'clients/id-'});let match:{id:string;key:string}|null=null;
 for(const client of clients.blobs){const id=client.key.slice('clients/id-'.length),state=(await repo.read(id)).state;for(const [key,q]of Object.entries(state.records).filter(([key])=>key.startsWith('charges/'))){if(q.checkoutOrder===event.order_nsu||q.id===event.order_nsu){if(match)financialFailure('Cobrança ambígua.',503);match={id,key};}}}
 if(!match)return json({error:'Cobrança desconhecida.'},400);
 const check=await financialFetch('https://api.checkout.infinitepay.io/payment_check',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({handle:'acs1984',order_nsu:event.order_nsu,transaction_nsu:event.transaction_nsu,slug:event.invoice_slug})}),verified=await check.json();if(!check.ok||!verified.paid||verified.amount!==event.amount)return json({error:'Pagamento não confirmado.'},400);
 const selected=match;return repo.transaction(selected.id,async state=>{const q=state.records[selected.key];if(!q||q.amount!==verified.amount||(q.checkoutAmount!==undefined&&q.checkoutAmount!==verified.amount))return json({error:'Valor divergente.'},400);if(q.status==='paid'){if(q.transactionNsu===event.transaction_nsu)return json({ok:true,duplicate:true});return json({error:'Pagamento distinto requer conferência.'},409);}q.status='paid';q.transactionNsu=event.transaction_nsu;q.receiptUrl=event.receipt_url;q.captureMethod=event.capture_method;return json({ok:true});});
});
export const config:Config={path:'/api/infinitepay/webhook'};
