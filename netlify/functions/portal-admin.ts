import {deletionAssessment,applyChargeAdministration,type DeletionLedger} from './_shared/charge-deletion';
import {financialHandler,financialRuntime} from './_shared/financial-runtime';
import {financialFailure} from './_shared/financial-repository';
import {validEmail} from './_shared/notices';
import type { Config } from '@netlify/functions';
import { adminAllowed,hashPin,json,listJSON,normalizePhone,store,type Charge,type Client } from './_shared/core';

const handleAdmin=async (req:Request)=>{
  if(!await adminAllowed(req)) return json({error:'Acesso negado.'},401);
  if(req.method==='GET') {
    const records=await listJSON<Client>('clients/id-');
    const charges=await listJSON<Charge>('charges/');
    const payments=await listJSON('payments/');
    const requests=await listJSON<{id:string;clientId:string;title:string;details:string;status:string;createdAt:string}>('requests/');
    return json({clients:records.map(client=>({id:client.id,name:client.name,email:client.email||'',phone:client.phone,personType:client.personType,document:client.document,establishments:client.establishments||[],active:client.active})),charges,payments,requests});
  }
  if(req.method==='DELETE') {
    const body=await req.json();
    if(body.type==='client') {
      const client=await store.get(`clients/id-${body.id}`,{type:'json'}) as Client|null;
      if(!client)return json({error:'Cliente não encontrado.'},404);
      const chargeKeys=(await store.list({prefix:`charges/${client.id}/`})).blobs.map(item=>item.key);
      const requestKeys=(await store.list({prefix:`requests/${client.id}/`})).blobs.map(item=>item.key);
      await Promise.all([store.delete(`clients/id-${client.id}`),store.delete(`clients/phone-${client.phone}`),...chargeKeys.map(key=>store.delete(key)),...chargeKeys.map(key=>store.delete(`charge-index/${key.split('/').pop()}`)),...requestKeys.map(key=>store.delete(key))]);
      return json({ok:true});
    }
    if(body.type==='charge'&&body.clientId){await Promise.all([store.delete(`charges/${body.clientId}/${body.id}`),store.delete(`charge-index/${body.id}`)]);return json({ok:true})}
    if(body.type==='request'&&body.clientId){await store.delete(`requests/${body.clientId}/${body.id}`);return json({ok:true})}
    return json({error:'Item inválido.'},400);
  }
  if(req.method!=='POST') return json({error:'Método não permitido'},405);
  const body=await req.json();
  if(body.action==='charge-category') {
    if(typeof body.clientId!=='string'||typeof body.chargeId!=='string'||!body.clientId||!body.chargeId||/[\\/]/.test(body.clientId+body.chargeId)||!['','product','service'].includes(body.category))return json({error:'Classificação inválida.'},400);
    const key=`charges/${body.clientId}/${body.chargeId}`;
    const charge=await store.get(key,{type:'json'}) as Charge|null;
    if(!charge||charge.clientId!==body.clientId)return json({error:'Cobrança não encontrada.'},404);
    await store.setJSON(key,{...charge,category:body.category||undefined});
    return json({ok:true});
  }
  if(body.action==='payment') {
    const {clientId,chargeId}=body;
    if(typeof clientId!=='string'||typeof chargeId!=='string'||!clientId||!chargeId||/[\\/]/.test(clientId+chargeId)) return json({error:'Selecione uma cobrança válida.'},400);
    const client=await store.get(`clients/id-${clientId}`,{type:'json'}) as Client|null;
    const charge=await store.get(`charges/${clientId}/${chargeId}`,{type:'json'}) as Charge|null;
    if(!client||!charge||charge.clientId!==clientId)return json({error:'Cliente ou cobrança não encontrado.'},404);
    const key=`payments/${clientId}/manual-${chargeId}`;
    const previous=await store.get(key,{type:'json'}) as {paidAt:string;method:string}|null;
    if(previous){await store.setJSON(`charges/${clientId}/${chargeId}`,{...charge,status:'paid',paidAt:previous.paidAt,captureMethod:previous.method});return json({ok:true});}
    if(charge.status==='paid')return json({error:'Esta cobrança já está paga.'},409);
    const paidAt=String(body.paidAt||'');
    const date=new Date(`${paidAt}T12:00:00Z`);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(paidAt)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==paidAt)return json({error:'Informe uma data de pagamento válida.'},400);
    if(!['PIX','Dinheiro','Transferência','Cartão','Outro'].includes(body.method))return json({error:'Informe a forma de pagamento.'},400);
    if(!Number.isSafeInteger(charge.amount)||charge.amount<=0)return json({error:'O valor da cobrança é inválido.'},400);
    const payment={id:`manual-${chargeId}`,clientId,chargeId,description:charge.description,amount:charge.amount,paidAt,method:body.method,createdAt:new Date().toISOString()};
    await store.setJSON(key,payment);
    await store.setJSON(`charges/${clientId}/${chargeId}`,{...charge,status:'paid',paidAt,captureMethod:body.method});
    return json(payment,201);
  }
  if(body.action==='client') {
    const phone=normalizePhone(body.phone||'');
    const document=normalizePhone(body.document||''); const personType=body.personType==='pj'?'pj':'pf';
    const existing=body.id?await store.get(`clients/id-${body.id}`,{type:'json'}) as Client|null:null;
    if(!body.name?.trim()) return json({error:'Informe o nome do cliente ou responsável.'},400);
    if(!/^\d{10,11}$/.test(phone)) return json({error:'Informe um telefone válido com DDD.'},400);
    if(!existing&&!/^\d{4}$/.test(body.pin||'')) return json({error:'O PIN do cliente deve ter exatamente 4 dígitos.'},400);
    if(existing&&body.pin&&!/^\d{4}$/.test(body.pin)) return json({error:'O novo PIN deve ter exatamente 4 dígitos.'},400);
    if((personType==='pf'&&document.length!==11)||(personType==='pj'&&document.length!==14)) return json({error:`Informe um ${personType==='pf'?'CPF':'CNPJ'} válido.`},400);
    const establishments=personType==='pj'&&Array.isArray(body.establishments)?body.establishments.filter((item:{name?:string})=>item.name?.trim()).map((item:{id?:string;name:string;system?:string;url?:string})=>({id:item.id&&existing?.establishments.some(p=>p.id===item.id)?item.id:crypto.randomUUID(),name:item.name.trim(),system:String(item.system||'').trim(),url:String(item.url||'').trim()})):[];
    const contracts=existing?(await financialRuntime().repo.read(existing.id)).state.contracts:[];
    if(contracts.some(c=>!establishments.some((e:{id:string})=>e.id===c.establishmentId)))financialFailure('Estabelecimento vinculado a contrato deve ser preservado.');
    if(new Set(establishments.map((e:{id:string})=>e.id)).size!==establishments.length)financialFailure('Identificadores de estabelecimentos duplicados.',400);
    if(personType==='pj'&&!establishments.length) return json({error:'Cadastre pelo menos um estabelecimento da empresa.'},400);
    const id=body.id||crypto.randomUUID(); const salt=body.pin||!existing?crypto.randomUUID():existing.salt;
    const pinHash=body.pin||!existing?await hashPin(body.pin,salt):existing.pinHash;
    const email=String(body.email??existing?.email??'').trim();
    if(email&&!validEmail(email))return json({error:'Informe um e-mail válido.'},400);
    const client:Client={id,email,name:String(body.name).trim(),phone,personType,document,establishments,pinHash,salt,active:true};
    if(!existing)await financialRuntime().repo.adopt(id,{schema:1,revision:0,records:{},contracts:[],completed:{},establishments});
    if(existing&&existing.phone!==phone)await store.delete(`clients/phone-${existing.phone}`);
    await Promise.all([store.setJSON(`clients/phone-${phone}`,client),store.setJSON(`clients/id-${id}`,client)]);
    return json({id,name:client.name,phone,personType,document,establishments},201);
  }
  if(body.action==='charge') {
    if(!body.clientId||!body.description||Number(body.amount)<=0||!body.dueDate) return json({error:'Preencha todos os dados da cobrança.'},400);
    if(!Number.isSafeInteger(Math.round(Number(body.amount)*100))||Number(body.amount)<1||Number(body.amount)>1000000)return json({error:'Valor monetario invalido.'},400);
    const charge:Charge={id:crypto.randomUUID(),clientId:body.clientId,description:String(body.description),amount:Math.round(Number(body.amount)*100),dueDate:body.dueDate,...(['product','service'].includes(body.category)?{category:body.category}:{}),status:'pending',createdAt:new Date().toISOString(),checkoutState:'none'};
    await Promise.all([store.setJSON(`charges/${charge.clientId}/${charge.id}`,charge),store.setJSON(`charge-index/${charge.id}`,{clientId:charge.clientId})]);
    return json(charge,201);
  }
  return json({error:'Ação inválida.'},400);
};
export default financialHandler(async(req:Request)=>{
 if(!await adminAllowed(req))return json({error:'Acesso negado.'},401);
 if(!['GET','HEAD'].includes(req.method)&&req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Origem recusada.'},403);
 const body=['POST','DELETE'].includes(req.method)?await req.clone().json():null;
 if(req.method==='GET'&&new URL(req.url).searchParams.has('chargeId')){const url=new URL(req.url),clientId=url.searchParams.get('clientId')||'',id=url.searchParams.get('chargeId')||'',entry=await financialRuntime().repo.read(clientId);if(!entry.adopted)return json({error:'Cliente ainda n?o adotado.'},503);const state=entry.state as DeletionLedger;return json({...deletionAssessment(state,clientId,id),history:(state.administrativeHistory||[]).filter(h=>h.chargeId===id)});}
 if((req.method==='DELETE'&&body?.type==='charge')||(req.method==='POST'&&body?.action==='review-checkout')){if(typeof body.clientId!=='string'||typeof body.id!=='string'||!Number.isSafeInteger(body.revision))return json({error:'Cliente, cobran?a e revis?o obrigat?rios.'},400);return financialRuntime().repo.transaction(body.clientId,async state=>json(applyChargeAdministration(state as DeletionLedger,body.clientId,body.id,body)),body.revision);}
 if(req.method==='DELETE'&&['client'].includes(body?.type))return json({error:'Exclusao financeira bloqueada para preservar registros e contratos.'},409);
 if(req.method==='POST'&&['payment','charge-category','charge'].includes(body?.action))return financialRuntime().repo.transaction(body.clientId,()=>handleAdmin(req));
 if(req.method==='POST'&&body?.action==='client'&&body.id&&(await store.get(`clients/id-${body.id}`,{type:'json'})))return financialRuntime().repo.transaction(body.id,async state=>{const response=await handleAdmin(req);if(response.ok)state.establishments=(await response.clone().json()).establishments;return response;});
 return handleAdmin(req);
});
export const config:Config={path:'/api/portal/admin'};
