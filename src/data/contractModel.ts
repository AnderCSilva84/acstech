export type FinancialRecord=Record<string,unknown>;
export interface Contract {id:string;clientId:string;establishmentId:string;system:string;plan?:string;amount:number;startsAt:string;firstDue:string;mode:'fixed'|'recurring';count:number|null;status:'active'|'inactive';rates:{effective:string;amount:number}[];history:ContractHistory[]}
export interface ContractHistory {operationId:string;at:string;actor:string;reason:string;effective:string;oldAmount:number|null;newAmount:number;difference:number;oldCount:number|null;newCount:number|null;changed:string[];created:string[];linked:string[];preserved:{id:string;reason:string}[];details?:{id:string;description:string;dueDate:string;previousAmount:number|null;nextAmount:number;outcome:string}[]}
export interface ContractLedger {schema:1;revision:number;records:Record<string,FinancialRecord>;contracts:Contract[];completed:Record<string,string>;excludedCharges?:Record<string,{clientId:string;contractId?:string;dueDate:string;at:string;reason:string}>;establishments?:{id:string;name:string;system:string;url:string}[]}
export interface ContractCommand {operationId:string;action:'create'|'edit'|'link'|'generate';contractId?:string;clientId:string;establishmentId:string;system:string;plan?:string;amount:number;startsAt:string;firstDue:string;mode:'fixed'|'recurring';count:number|null;effective:string;includeCurrent:boolean;changeAmount?:boolean;legacy?:boolean;reason:string;linkIds?:string[];horizon?:number}
export class ContractError extends Error {constructor(public status:number,message:string){super(message);}}
const reject=(message:string,status=400):never=>{throw new ContractError(status,message);};
const day=(v:string)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)])):value;
export function contractDue(first:string,index:number){const [year,month,date]=first.split('-').map(Number),base=new Date(Date.UTC(year,month-1+index,1)),last=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth()+1,0)).getUTCDate();return `${base.toISOString().slice(0,7)}-${String(Math.min(date,last)).padStart(2,'0')}`;}
export const contractRate=(c:Contract,date:string)=>[...c.rates].sort((a,b)=>a.effective.localeCompare(b.effective)).filter(r=>r.effective<=date).at(-1)?.amount??c.amount;
export function contractPeriod(c:Pick<Contract,'startsAt'|'firstDue'|'mode'|'count'>,today:string){
 if(!day(c.startsAt)||!day(c.firstDue)||!day(today)||(c.mode==='fixed'&&(!Number.isInteger(c.count)||Number(c.count)<1||Number(c.count)>600)))return {end:null,renewal:null,lastDue:null,days:null,status:'Dados do período incompletos'};
 const end=c.mode==='fixed'&&c.count?contractDue(c.startsAt,c.count):null;
 const renewal=end?contractDue(end,-2):null;
 const days=end?Math.round((Date.parse(end+'T12:00:00Z')-Date.parse(today+'T12:00:00Z'))/86400000):null;
 return {end,renewal,lastDue:c.count?contractDue(c.firstDue,c.count-1):null,days,status:!end?'Prazo indeterminado':end<today?'Contrato encerrado':days!==null&&days<=30?'Encerramento iminente':renewal!<=today?'Renovação próxima':'Contrato ativo'};
}
export function contractSummary(state:ContractLedger,c:Contract,today:string){
 const charges=Object.entries(state.records).filter(([key,q])=>key.startsWith('charges/')&&q.contractId===c.id).map(([,q])=>q);
 let total:number|null=c.count===null?null:0,missingHistorical=0,ambiguous=0;
 if(c.count!==null)for(let i=0;i<c.count;i++){
  const due=contractDue(c.firstDue,i),existing=charges.filter(q=>String(q.dueDate).slice(0,7)===due.slice(0,7));
  if(existing.length>1){ambiguous++;total=null;continue;}
  if(!existing.length&&Object.values(state.excludedCharges||{}).some(q=>q.clientId===c.clientId&&q.contractId===c.id&&q.dueDate.slice(0,7)===due.slice(0,7)))continue;
  if(!existing.length&&due<today){missingHistorical++;total=null;continue;}
  const amount=existing.length?existing[0].amount:contractRate(c,due);
  if(!Number.isSafeInteger(amount)||Number(amount)<=0||(existing.length&&!['paid','pending','overdue'].includes(String(existing[0].status)))){total=null;continue;}
  if(total!==null)total+=Number(amount);
 }
 const lastDue=c.count===null?null:contractDue(c.firstDue,c.count-1);
 const outside=charges.filter(q=>String(q.dueDate)<c.firstDue||(lastDue&&String(q.dueDate)>lastDue));
 const payments=Object.entries(state.records).filter(([key])=>key.startsWith('payments/')).map(([,p])=>p);
 const inTerm=charges.filter(q=>!outside.includes(q));
 const received=inTerm.reduce((sum,q)=>sum+(q.status==='paid'?Number(q.amount):Math.min(Number(q.amount),payments.filter(p=>p.clientId===c.clientId&&p.chargeId===q.id&&Number.isSafeInteger(p.amount)&&Number(p.amount)>0).reduce((s,p)=>s+Number(p.amount),0))),0);
 return {total,received,remaining:total===null?null:Math.max(0,total-received),missingHistorical,ambiguous,lastDue,paid:charges.filter(q=>q.status==='paid').length,pending:charges.filter(q=>['pending','overdue'].includes(String(q.status))).length,outsideCount:outside.length,outsideAmount:outside.reduce((sum,q)=>sum+(Number.isSafeInteger(q.amount)?Number(q.amount):0),0)};
}
export function planContract(state:ContractLedger,cmd:ContractCommand,today:string,at=new Date().toISOString(),actor='Administrador (sessão existente)'){
 if(!/^[0-9a-f-]{36}$/i.test(cmd.operationId))reject('Identificador da operação inválido.');
 const signature=JSON.stringify(canonical(cmd));if(state.completed[cmd.operationId]){if(state.completed[cmd.operationId]!==signature)reject('Identificador já utilizado em outra operação.',409);return {after:state,history:null,duplicate:true,summary:null};}
 if(!day(today)||!day(cmd.effective)||cmd.effective<today)reject('Vigência retroativa recusada.');
 if(!Number.isSafeInteger(cmd.amount)||cmd.amount<100||cmd.amount>100_000_000)reject('Valor deve ser informado em centavos, entre R$ 1 e R$ 1.000.000.');
 if(!day(cmd.startsAt)||!day(cmd.firstDue)||cmd.firstDue<cmd.startsAt)reject('Datas contratuais inválidas.');
 if(!['create','edit','link','generate'].includes(cmd.action)||!['fixed','recurring'].includes(cmd.mode))reject('Operação ou modalidade inválida.');
 if(typeof cmd.includeCurrent!=='boolean'||(cmd.changeAmount!==undefined&&typeof cmd.changeAmount!=='boolean')||(cmd.legacy!==undefined&&typeof cmd.legacy!=='boolean'))reject('Opções de confirmação inválidas.');
 if(cmd.mode==='fixed'&&(!Number.isInteger(cmd.count)||Number(cmd.count)<1||Number(cmd.count)>600))reject('Informe de 1 a 600 mensalidades.');
 if(typeof cmd.reason!=='string'||cmd.reason.trim().length<5||cmd.reason.length>600)reject('Informe o motivo da alteração (5 a 600 caracteres).');
 const after=structuredClone(state),previous=after.contracts.find(c=>c.id===cmd.contractId);
 if(cmd.action!=='create'&&!previous)reject('Contrato não encontrado.',404);
 if(previous&&['link','generate'].includes(cmd.action)&&(cmd.amount!==previous.amount||cmd.mode!==previous.mode||(cmd.mode==='fixed'&&cmd.count!==previous.count)))reject('Vincular ou gerar parcelas não altera valor ou duração. Use Editar mensalidade.');
 const client=after.records[`clients/id-${cmd.clientId}`],places=client?.establishments as {id:string}[]|undefined;
 if(!client||!places?.some(e=>e.id===cmd.establishmentId)||!cmd.system?.trim()||cmd.system.length>100)reject('Cliente, estabelecimento ou sistema inválido.');
 if(previous&&(previous.clientId!==cmd.clientId||previous.establishmentId!==cmd.establishmentId||previous.system!==cmd.system||previous.startsAt!==cmd.startsAt||previous.firstDue!==cmd.firstDue))reject('Vínculo e datas originais do contrato não podem ser substituídos.');
 if(cmd.action==='create'&&!cmd.legacy&&(cmd.startsAt<today||cmd.firstDue<today))reject('Novo contrato não pode gerar cobranças retroativas.');
 if(previous&&cmd.action!=='link'&&cmd.effective<previous.startsAt)reject('Vigência anterior ao contrato.');
 const contract:Contract=previous||{id:'contract-'+cmd.operationId,clientId:cmd.clientId,establishmentId:cmd.establishmentId,system:cmd.system.trim(),plan:cmd.plan?.trim(),amount:cmd.amount,startsAt:cmd.startsAt,firstDue:cmd.firstDue,mode:cmd.mode,count:cmd.mode==='fixed'?cmd.count:null,status:'active',rates:[{effective:cmd.startsAt,amount:cmd.amount}],history:[]};
 const nextAmount=previous&&cmd.changeAmount===false?contract.amount:cmd.amount;
 const beforeSummary=previous?contractSummary(state,previous,today):null;
 const currentAmount=previous?contractRate(contract,today):0;
 const history:ContractHistory={operationId:cmd.operationId,at,actor,reason:cmd.reason.trim(),effective:cmd.effective,oldAmount:previous?currentAmount:null,newAmount:cmd.changeAmount===false?currentAmount:nextAmount,difference:cmd.changeAmount===false?0:nextAmount-currentAmount,oldCount:previous?contract.count:null,newCount:cmd.mode==='fixed'?cmd.count:null,changed:[],created:[],linked:[],preserved:[]};
 const records=after.records,charges=()=>Object.entries(records).filter(([key])=>key.startsWith('charges/'));
 const eligible=(q:FinancialRecord)=>{
  if(q.status==='paid')return 'Mensalidade já paga';
  if(q.status==='cancelled')return 'Cobrança cancelada';
  if(q.status==='overdue')return 'Cobrança vencida';
  if(q.status!=='pending')return 'Estado de cobrança não elegível';
  if(typeof q.dueDate!=='string'||!day(q.dueDate))return 'Vencimento inválido';
  if(q.dueDate<today)return 'Cobrança vencida';
  if(cmd.changeAmount!==false&&q.dueDate<cmd.effective)return 'Vencimento anterior à vigência do novo valor';
  if(!cmd.includeCurrent&&q.dueDate.slice(0,7)<=today.slice(0,7))return 'Mensalidade atual preservada';
  if(Object.entries(records).some(([key,p])=>key.startsWith('payments/')&&p.clientId===q.clientId&&p.chargeId===q.id&&Number(p.amount)>0))return 'Pagamento parcial ou confirmado';
  if(q.transactionNsu)return 'Transação financeira vinculada';
  if(q.receiptUrl)return 'Comprovante vinculado';
  if(q.checkoutState==='issued')return 'Checkout emitido: valor protegido';
  if(q.checkoutState==='reserved')return 'Emissão de checkout pendente de conferência';
  if(q.checkoutState!=='none')return 'Situação do checkout desconhecida';
  return '';
 };
 if(cmd.action==='link'){
  if(!Array.isArray(cmd.linkIds)||!cmd.linkIds.length||new Set(cmd.linkIds).size!==cmd.linkIds.length)reject('Selecione cobranças legadas distintas.');
  for(const id of cmd.linkIds||[]){const entry=charges().find(([,q])=>q.id===id&&q.clientId===contract.clientId);if(!entry)reject('Cobrança não pertence ao cliente.');const q=entry![1];if(q.contractId&&q.contractId!==contract.id)reject('Cobrança já vinculada a outro contrato.',409);if(!q.contractId){q.contractId=contract.id;history.linked.push(id);}}
 }else{
  if(previous&&cmd.action==='edit'&&cmd.changeAmount!==false){contract.rates=contract.rates.filter(r=>r.effective!==cmd.effective);contract.rates.push({effective:cmd.effective,amount:nextAmount});contract.rates.sort((a,b)=>a.effective.localeCompare(b.effective));}
  contract.amount=nextAmount;contract.mode=cmd.mode;contract.count=cmd.mode==='fixed'?cmd.count:null;
  const last=contract.count===null?null:contractDue(contract.firstDue,contract.count-1);
  for(const [,q] of charges().filter(([,q])=>q.contractId===contract.id)){
   const reason=last&&String(q.dueDate)>last?'Fora do novo prazo: cobrança existente mantida':eligible(q);
   if(reason){history.preserved.push({id:String(q.id),reason});continue;}
   const amount=contractRate(contract,String(q.dueDate));if(cmd.changeAmount!==false&&q.amount!==amount){q.amount=amount;history.changed.push(String(q.id));}
  }
  const limit=contract.count??cmd.horizon??12;if(!Number.isInteger(limit)||limit<1||limit>600)reject('Horizonte inválido.');
  const linked=charges().filter(([,q])=>q.contractId===contract.id),months=new Set(linked.map(([,q])=>String(q.dueDate).slice(0,7)));
  for(let index=0;index<(cmd.legacy&&cmd.action==='create'?0:limit);index++){
   const dueDate=contractDue(contract.firstDue,index);if(dueDate<today||months.has(dueDate.slice(0,7))||(previous&&!cmd.includeCurrent&&dueDate.slice(0,7)<=today.slice(0,7)))continue;
   const id=contract.id+'-'+dueDate.slice(0,7),key=`charges/${contract.clientId}/${id}`;
   if(state.excludedCharges?.[id]||Object.values(state.excludedCharges||{}).some(q=>q.clientId===contract.clientId&&q.contractId===contract.id&&q.dueDate.slice(0,7)===dueDate.slice(0,7)))continue;
   if(records[key])reject('Conflito de identidade de parcela.',409);
   records[key]={id,clientId:contract.clientId,contractId:contract.id,establishmentId:contract.establishmentId,installment:index+1,description:`Mensalidade ${contract.system} ${String(index+1).padStart(2,'0')}${contract.count?'/'+contract.count:''}`,amount:contractRate(contract,dueDate),dueDate,status:'pending',createdAt:at,checkoutState:'none',category:'product'};records['charge-index/'+id]={clientId:contract.clientId};history.created.push(id);months.add(dueDate.slice(0,7));
  }
 }
 history.details=[...new Set([...history.changed,...history.created,...history.linked,...history.preserved.map(p=>p.id)])].map(id=>{
  const original=Object.entries(state.records).find(([key,q])=>key.startsWith('charges/')&&q.id===id&&q.clientId===cmd.clientId)?.[1];
  const next=charges().find(([,q])=>q.id===id&&q.clientId===cmd.clientId)![1];
  return {id,description:String(next.description),dueDate:String(next.dueDate),previousAmount:original?Number(original.amount):null,nextAmount:Number(next.amount),outcome:history.changed.includes(id)?'Valor alterado':history.created.includes(id)?'Nova mensalidade':history.linked.includes(id)?'Vínculo confirmado sem alterar valores':history.preserved.find(p=>p.id===id)!.reason};
 });
 if(!previous)after.contracts.push(contract);contract.history.push(history);after.completed[cmd.operationId]=signature;after.revision++;
 return {after,history,duplicate:false,summary:contractSummary(after,contract,today),beforeSummary};
}
