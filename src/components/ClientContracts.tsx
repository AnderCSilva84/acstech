import {ContractManager} from './ContractManager';
import { Link } from 'react-router-dom';
import type { businessMetrics } from '../data/businessMetrics';
type Row=ReturnType<typeof businessMetrics>['rows'][number];
export function ClientContracts({rows,search,onSearch,onChanged}:{rows:Row[];search:string;onSearch:(value:string)=>void;onChanged:()=>void}){
 return <section className="bm-contracts" aria-label="Sistemas por cliente">
  <h2>Sistemas vinculados</h2>
  <p className="bm-help">Vínculos existentes por estabelecimento. Novos contratos são cadastrados explicitamente; vínculos legados e valores ausentes não são presumidos.</p>
  <div className="bm-filters"><label>Buscar cliente, estabelecimento ou sistema<input type="search" value={search} onChange={event=>onSearch(event.target.value)} placeholder="Nome do cliente, loja ou sistema"/></label></div>
  {rows.map(({client,establishments})=>{
   const systems=establishments.filter(e=>e.system?.trim());
   const distinct=new Set(systems.map(e=>e.system.trim().toLocaleLowerCase('pt-BR'))).size;
   return <details className="bm-contract-client" key={client.id} open>
    <summary><span className="bm-client-avatar" aria-hidden="true">{client.name.split(/\s+/).filter(Boolean).slice(0,2).map(word=>word[0]).join('')}</span><span><strong>{client.name}</strong><small>{systems.length} vínculo(s) · {distinct} sistema(s) distinto(s) · {establishments.length} estabelecimento(s)</small></span><span className="bm-badge" data-tone={client.active===true?'positive':'pending'}>{client.active===true?'Ativo':client.active===false?'Inativo':'Situação não informada'}</span><span className="bm-contract-toggle" aria-hidden="true">⌄</span></summary>
    <div className="bm-contract-body"><div className="bm-contract-grid">{establishments.map(place=><article className="bm-contract-system" key={place.id}><h3>{place.system||'Sistema não informado'}</h3><p>{place.name}</p><small>Mensalidade do sistema: não disponível</small></article>)}</div>{!establishments.length&&<p>Nenhum estabelecimento ou sistema vinculado.</p>}<ContractManager client={client} onChanged={onChanged}/><footer><p>Consulte os valores e o histórico nos contratos cadastrados acima.</p><Link className="button button-ghost" to={`/admin/clientes?cliente=${encodeURIComponent(client.id)}`}>Gerenciar cliente e sistemas</Link></footer></div>
   </details>;
  })}{!rows.length&&<p>Nenhum cliente encontrado.</p>}
 </section>;
}
