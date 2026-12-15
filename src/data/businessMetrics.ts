export interface BusinessClient {id:string;name:string;phone:string;active:boolean;establishments:{id:string;name:string;system:string;url:string}[]}
export interface BusinessCharge {id:string;clientId:string;description:string;amount:number;dueDate:string;status:string;paidAt?:string;contractId?:string}
export interface BusinessPayment {id:string;clientId:string;chargeId?:string;amount:number;paidAt?:string;description:string;method?:string;status?:string}
export interface BusinessRequest {id:string;clientId:string;title:string;details:string;status:string;createdAt:string}
export interface BusinessData {clients:BusinessClient[];charges:BusinessCharge[];payments:BusinessPayment[];requests:BusinessRequest[]}
export const businessMoney=(cents:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
export function businessDay(value=new Date().toISOString()):string{
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return validDay(value)?value:'';
 const date=new Date(value);if(!Number.isFinite(date.getTime()))return '';
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 return ['year','month','day'].map(type=>parts.find(p=>p.type===type)?.value).join('-');
}
function validDay(value:string){return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T12:00:00Z'))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;}
const unique=<T extends {id:string}>(items:T[],key:(item:T)=>string=item=>item.id)=>[...new Map(items.map(item=>[key(item),item])).values()];
const positive=(amount:number)=>Number.isSafeInteger(amount)&&amount>0;
export function decodeBusinessData(raw:unknown):BusinessData{
 const data=raw as BusinessData;
 if(!data||!['clients','charges','payments','requests'].every(key=>Array.isArray(data[key as keyof BusinessData])))throw Error('Não foi possível validar os dados do escritório. Atualize para tentar novamente.');
 if(data.clients.some(c=>!c||typeof c.id!=='string'||typeof c.name!=='string'||!Array.isArray(c.establishments))||data.charges.some(c=>!c||typeof c.id!=='string'||typeof c.clientId!=='string'||typeof c.status!=='string')||data.payments.some(p=>!p||typeof p.id!=='string'||typeof p.clientId!=='string')||data.requests.some(r=>!r||typeof r.id!=='string'||typeof r.clientId!=='string'))throw Error('Dados administrativos inválidos. Nenhum indicador foi estimado.');
 return data;
}
export function businessMetrics(data:BusinessData,month:string,today=businessDay()){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!validDay(today))throw Error('Selecione um período válido.');
 const clients=unique(data.clients),known=new Set(clients.map(c=>c.id));
 const allCharges=unique(data.charges,c=>c.clientId+':'+c.id);
 const charges=allCharges.filter(c=>known.has(c.clientId)&&['pending','overdue','paid'].includes(c.status)&&positive(c.amount)&&validDay(c.dueDate));
 // Receipts retained after client deletion remain actual cash receipts. They
 // belong in revenue, even when they can no longer appear in the client list.
 const payments=unique(data.payments,p=>p.clientId+':'+p.id).filter(p=>positive(p.amount)&&(p.status===undefined||['paid','confirmed'].includes(p.status)));
 const linked=(c:BusinessCharge)=>payments.filter(p=>p.clientId===c.clientId&&p.chargeId===c.id);
 const balance=(c:BusinessCharge)=>c.status==='paid'?0:Math.max(0,c.amount-linked(c).reduce((sum,p)=>sum+p.amount,0));
 // Existing receipts/manual payments are authoritative. A charge fallback is used
 // only for paid charges without a linked payment, preventing double counting.
 const receipts=[...payments,...charges.filter(c=>c.status==='paid'&&!linked(c).length).map(c=>({id:'charge:'+c.id,clientId:c.clientId,amount:c.amount,paidAt:c.paidAt}))];
 const received=(period:string)=>receipts.filter(p=>businessDay(p.paidAt||'').startsWith(period)).reduce((sum,p)=>sum+p.amount,0);
 const forecast=(period:string)=>charges.filter(c=>c.dueDate.startsWith(period)).reduce((sum,c)=>sum+c.amount,0);
 const open=charges.reduce((sum,c)=>sum+balance(c),0),overdue=charges.filter(c=>c.dueDate<today).reduce((sum,c)=>sum+balance(c),0);
 // The current schema has no recurrence field. Only explicit descriptions can
 // identify monthly fees; never infer a contract from an arbitrary charge.
 const monthly=(c:BusinessCharge)=>!!c.contractId||/\bmensalidades?\b|\bmensal\b/i.test(c.description||'');
 const monthlyOpen=charges.filter(c=>monthly(c)&&c.dueDate.startsWith(month)).reduce((sum,c)=>sum+balance(c),0);
 const futureMonthlyOpen=charges.filter(c=>monthly(c)&&c.dueDate.slice(0,7)>month).reduce((sum,c)=>sum+balance(c),0);
 const priorOpen=charges.filter(c=>c.dueDate.slice(0,7)<month).reduce((sum,c)=>sum+balance(c),0);
 const unclassifiedMonthly=charges.filter(c=>!monthly(c)&&c.dueDate.startsWith(month)&&balance(c)>0).length;
 const rows=clients.map(client=>{
  const own=charges.filter(c=>c.clientId===client.id),pending=own.filter(c=>balance(c)>0),late=pending.some(c=>c.dueDate<today);
  return {client,establishments:unique(client.establishments.filter(e=>e&&typeof e.id==='string')),open:pending.reduce((sum,c)=>sum+balance(c),0),overdue:late,forecast:own.filter(c=>c.dueDate.startsWith(month)).reduce((sum,c)=>sum+c.amount,0),nextDue:pending.map(c=>c.dueDate).sort()[0]||null};
 });
 const active=rows.filter(row=>row.client.active===true),delinquent=active.filter(row=>row.overdue).length;
 const [year,m]=month.split('-').map(Number);
 const chart=Array.from({length:6},(_,index)=>{const date=new Date(Date.UTC(year,m-1-5+index,1));const period=date.toISOString().slice(0,7);return {period,forecast:forecast(period),received:received(period)};});
 const undated=receipts.filter(p=>!businessDay(p.paidAt||'')).reduce((sum,p)=>sum+p.amount,0);
 return {rows,chart,forecast:forecast(month),received:received(month),open,monthlyOpen,futureMonthlyOpen,priorOpen,unclassifiedMonthly,overdue,active:active.length,adherent:active.length-delinquent,delinquent,delinquencyRate:active.length?delinquent/active.length:0,establishments:active.reduce((sum,row)=>sum+row.establishments.length,0),undated,unsupported:allCharges.filter(c=>!known.has(c.clientId)||!['pending','overdue','paid','cancelled','canceled','void'].includes(c.status)||!positive(c.amount)||!validDay(c.dueDate)).length,mrr:null,contracts:null};
}
