import type {FormEvent} from 'react';
import {Banknote,CalendarDays,CheckCircle2,CreditCard,Ellipsis,Landmark,QrCode,ReceiptText,UserRound,X} from 'lucide-react';
import '../styles/payment-settlement.css';
const methods=[['PIX',QrCode],['Dinheiro',Banknote],['Transferência',Landmark],['Cartão',CreditCard],['Outro',Ellipsis]] as const;
type Charge={id:string;clientId:string;description:string;amount:number};
export function PaymentSettlementDialog({charge,clientName,saving,error,onClose,onSubmit}:{charge:Charge;clientName:string;saving:boolean;error:string;onClose:()=>void;onSubmit:(event:FormEvent<HTMLFormElement>)=>void}){
 const amount=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(charge.amount/100);
 return <div className="editor-backdrop settlement-backdrop"><form className="settlement-dialog" role="dialog" aria-modal="true" aria-label="Dar baixa na cobrança" onSubmit={onSubmit}>
  <header className="settlement-heading"><span className="settlement-icon"><CheckCircle2 aria-hidden="true"/></span><div><h2>Dar baixa na cobrança</h2><p>Registre o pagamento desta mensalidade.</p></div><button type="button" className="icon-button" aria-label="Fechar" disabled={saving} onClick={onClose}><X aria-hidden="true"/></button></header>
  <div className="settlement-body"><section className="settlement-identification" aria-label="Identificação da cobrança"><div><UserRound size={18} aria-hidden="true"/><span><small>Cliente</small><strong>{clientName}</strong></span></div><div><ReceiptText size={18} aria-hidden="true"/><span><small>Mensalidade / cobrança</small><strong>{charge.description}</strong></span></div><div className="settlement-amount"><small>Valor da cobrança</small><strong>{amount}</strong></div></section>
  <label className="settlement-date"><span><CalendarDays size={17} aria-hidden="true"/>Data do pagamento</span><input name="paidAt" type="date" required defaultValue={new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)}/></label>
  <fieldset className="settlement-methods"><legend>Forma de pagamento</legend><p>Selecione a modalidade utilizada.</p><div>{methods.map(([method,Icon])=><label className="settlement-method" key={method}><input type="radio" name="method" value={method} required/><Icon size={21} aria-hidden="true"/><span>{method}</span><CheckCircle2 size={16} className="settlement-selected" aria-hidden="true"/></label>)}</div></fieldset>
  {error&&<p role="alert" className="form-error">{error}</p>}</div>
  <footer><button type="button" className="button button-ghost" disabled={saving} onClick={onClose}>Cancelar</button><button className="button" disabled={saving}><CheckCircle2 size={18} aria-hidden="true"/>{saving?'Registrando…':'Confirmar baixa'}</button></footer>
 </form></div>;
}
