import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowRight,Building2,CalendarClock} from 'lucide-react';
import {businessDay,type BusinessClient} from '../data/businessMetrics';
import {contractPeriod,type Contract} from '../data/contractModel';
import '../styles/contract-renewals.css';
export function ContractRenewals({clients}:{clients:BusinessClient[]}){
 const [contracts,setContracts]=useState<Contract[]|null>(null);
 useEffect(()=>{const controller=new AbortController();void fetch('/api/portal/contracts',{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async r=>{if(r.ok){const result=await r.json();if(Array.isArray(result.contracts))setContracts(result.contracts);}}).catch(()=>{});return()=>controller.abort();},[]);
 if(!contracts)return null;
 const rows=contracts.filter(c=>c.status==='active').map(c=>({c,p:contractPeriod(c,businessDay())})).filter(({p})=>p.days!==null&&p.renewal!<=businessDay()).sort((a,b)=>a.p.days!-b.p.days!);
 return <section className="bm-panel contract-renewals" aria-labelledby="contract-renewals-title">
  <header className="renewals-heading"><span className="renewals-heading-icon"><CalendarClock size={23} aria-hidden="true"/></span><div><h2 id="contract-renewals-title">Renovações contratuais</h2><p>Acompanhe os próximos vencimentos.</p></div></header>
  <dl className="renewals-indicators">{[
   ['A renovar',rows.filter(r=>r.p.days!>=0).length,'blue'],
   ['Até 30 dias',rows.filter(r=>r.p.days!>=0&&r.p.days!<=30).length,'orange'],
   ['Encerrados',rows.filter(r=>r.p.days!<0).length,'red'],
  ].map(([label,count,tone])=><div data-tone={tone} key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
  <p className="renewals-count-note">Até 30 dias faz parte de A renovar; os indicadores não devem ser somados.</p>
  <div className="renewals-list">{rows.map(({c,p})=><article className="renewal-card" data-urgency={p.days!<0?'ended':p.days!<=15?'red':p.days!<=30?'orange':'blue'} key={c.id}>
   <span className="renewal-place-icon"><Building2 size={21} aria-hidden="true"/></span>
   <div className="renewal-identity"><h3>{clients.find(v=>v.id===c.clientId)?.name||'Cliente indisponível'}</h3><p>{c.system}</p><small>Encerramento: <time dateTime={p.end!}>{p.end?.split('-').reverse().join('/')}</time></small></div>
   <div className="renewal-days"><strong>{p.days!<0?-p.days!:p.days}</strong><span>{p.days!<0?'dias desde o encerramento':'dias restantes'}</span></div>
   <Link className="button button-small renewal-open" to={`/admin/contratos#${c.id}`}>Abrir contrato <ArrowRight size={16} aria-hidden="true"/></Link>
  </article>)}</div>
  {!rows.length&&<p>Nenhum contrato no período de aviso ou encerrado.</p>}
  <small className="renewals-disclaimer">Aviso interno, sem renovação automática ou mensagens externas.</small>
 </section>;
}
