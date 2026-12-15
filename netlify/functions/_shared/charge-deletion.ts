import type {ContractLedger,FinancialRecord} from '../../../src/data/contractModel';
import {financialFailure} from './financial-repository';
type Audit={operationId:string;action:'delete-charge'|'review-checkout';chargeId:string;at:string;actor:string;reason:string;record:FinancialRecord};
export type DeletionLedger=ContractLedger&{administrativeHistory?:Audit[]};
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
export function deletionAssessment(state:DeletionLedger,clientId:string,id:string){
 if(!validId(clientId)||!validId(id))financialFailure('Identificador inválido.',400);
 const q=state.records[`charges/${clientId}/${id}`];if(!q)financialFailure('Cobrança não encontrada.',404);
 const reasons:string[]=[];
 if(!['pending','overdue'].includes(String(q.status)))reasons.push('Somente mensalidades abertas ou vencidas podem ser excluídas.');
 if(Object.entries(state.records).some(([k,p])=>k.startsWith('payments/')&&p.clientId===clientId&&(!p.chargeId||p.chargeId===id)))reasons.push('Existe pagamento vinculado ou sem conciliação. Confira a ficha financeira; pagamentos devem ser preservados.');
 if(q.paidAt||q.transactionNsu||q.receiptUrl||q.paidAmount||q.amountPaid)reasons.push('Pagamento, transação ou comprovante existente.');
 const references=state.contracts.filter(c=>c.id===q.contractId||c.history.some(h=>[...h.created,...h.linked,...h.changed,...h.preserved.map(p=>p.id)].includes(id)));
 if(references.length>1||(q.contractId&&!references.some(c=>c.id===q.contractId))||(q.installment&&!references.length))reasons.push('Vínculo contratual ausente ou ambíguo. Confira o contrato antes de excluir.');
 if(typeof q.dueDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(q.dueDate))reasons.push('Vencimento inválido. Confira o cadastro da mensalidade.');
 const signals=!!(q.checkoutUrl||q.checkoutOrder||q.checkoutAmount||q.checkoutHistory&&(!Array.isArray(q.checkoutHistory)||q.checkoutHistory.length));
 const reviewable=reasons.length===0&&!signals&&!['issued','reserved'].includes(String(q.checkoutState))&&q.checkoutState!=='none';
 if(q.checkoutState!=='none'||signals)reasons.push(reviewable?'Checkout desconhecido. Registre uma conferência individual documentada no painel/suporte InfinitePay.':'Há sinais de checkout ou emissão pendente. Confira no provedor; não exclua enquanto houver link ativo, pendência ou pagamento.');
 return {eligible:reasons.length===0,reviewable,reasons,revision:state.revision,charge:q,contractId:references[0]?.id};
}
export function applyChargeAdministration(state:DeletionLedger,clientId:string,id:string,input:Record<string,unknown>){
 if(!validId(input.operationId)||!Number.isSafeInteger(input.revision)||input.confirmed!==true)financialFailure('Confirmação, operação e revisão obrigatórias.',400);
 const action=input.action==='review-checkout'?'review-checkout':'delete-charge',signature=JSON.stringify({action,clientId,id,reason:input.reason,evidence:input.evidence});
 const completed=state.completed['charge-admin:'+input.operationId];if(completed){if(completed!==signature)financialFailure('Operação já utilizada com outro conteúdo.');return {ok:true,duplicate:true};}
 const reason=String(input.reason||'').trim();if(reason.length<5||reason.length>600)financialFailure('Informe o motivo (5 a 600 caracteres).',400);
 const assessment=deletionAssessment(state,clientId,id),original=structuredClone(assessment.charge),key=`charges/${clientId}/${id}`,q=state.records[key];
 if(action==='review-checkout'){
  if(!assessment.reviewable||input.providerVerified!==true||typeof input.evidence!=='string'||input.evidence.trim().length<15||input.evidence.length>600)financialFailure('Regularização exige conferência individual documentada no provedor, sem pagamentos ou sinais de checkout.');
  q.checkoutState='none';q.checkoutClearance={at:new Date().toISOString(),evidence:String(input.evidence).trim(),actor:'Administrador autenticado'};
 }else{if(!assessment.eligible)financialFailure(assessment.reasons.join(' '));
  (state.excludedCharges??={})[id]={clientId,contractId:assessment.contractId,dueDate:String(q.dueDate),at:new Date().toISOString(),reason};
  delete state.records[key];}
 (state.administrativeHistory??=[]).push({operationId:String(input.operationId),action,chargeId:id,at:new Date().toISOString(),actor:'Administrador autenticado',reason:action==='review-checkout'?reason+' — '+input.evidence:reason,record:original});
 state.completed['charge-admin:'+input.operationId]=signature;return {ok:true,action};
}
