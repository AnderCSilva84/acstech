import { ExternalLink, Package, Plus, Trash2 } from 'lucide-react';
import type { CommercialMedia, SiteDistribution, SiteProduct } from '../../types/siteContent';
import type { Project } from '../../types/project';
import { MediaField } from './MediaField';
import { ScheduleFields } from './ScheduleFields';
import { platformNames } from './siteEditorHelpers';
export function ProductEditor({value,media,projects,downloadsOnly,onChange,onUpload}:{value:SiteProduct;media:CommercialMedia[];projects:Project[];downloadsOnly:boolean;onChange:(change:Partial<SiteProduct>)=>void;onUpload:(file:File,onDone:(id:string)=>void,purpose:'logo'|'banner')=>void}){
 const project=projects.find(item=>item.slug===value.projectRef);
 const name=value.name||project?.name||'Produto sem nome';
 function updateDistribution(id:string,change:Partial<SiteDistribution>){onChange({distributions:value.distributions.map(item=>item.id===id?{...item,...change}:item)});}
 return <div className="site-editor"><h2>{downloadsOnly?'Links e distribuições':'Editar produto'}</h2>
 {!downloadsOnly&&<><div className="site-field-grid">
 <label>Referência ao portfólio<select value={value.projectRef||''} onChange={event=>onChange({projectRef:event.target.value||undefined})}><option value="">Produto independente</option>{projects.map(item=><option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
 <label>Nome comercial do produto<input required={!value.projectRef} maxLength={100} value={value.name||''} placeholder={project?.name||'Nome do produto'} onChange={event=>onChange({name:event.target.value||undefined})}/></label>
 <label className="site-wide">Descrição comercial<textarea maxLength={600} rows={3} value={value.description||''} placeholder={project?.summary||'Descrição do produto'} onChange={event=>onChange({description:event.target.value||undefined})}/></label>
 <label>Texto do botão do produto<input maxLength={40} value={value.buttonLabel||''} placeholder="Acessar" onChange={event=>onChange({buttonLabel:event.target.value||undefined})}/></label>
 <label>Link comercial<input type="url" maxLength={2048} placeholder="https://" value={value.commercialUrl||''} onChange={event=>onChange({commercialUrl:event.target.value||undefined})}/></label>
 </div><p className="site-help">Ao vincular um projeto, nome e descrição vazios são herdados do portfólio na publicação. Não há outro cadastro de portfólio aqui.</p>
 <div className="site-media-grid"><MediaField label="Logomarca do produto" value={value.logoMediaId} media={media} purpose="logo" onChange={id=>onChange({logoMediaId:id})} onUpload={onUpload}/><MediaField label="Imagem promocional" value={value.promoMediaId} media={media} purpose="banner" onChange={id=>onChange({promoMediaId:id})} onUpload={onUpload}/></div>
 <aside className="site-product-identity" aria-label="Prévia da identidade do produto">{value.logoMediaId?<img src={`/api/site-admin/media/${value.logoMediaId}`} alt={`Logomarca de ${name}`}/>:<span className="site-media-placeholder"><Package aria-hidden="true"/>Sem logomarca oficial</span>}<div><strong>{name}</strong><p>{value.description||project?.summary||'Descrição ainda não informada.'}</p><span>{value.buttonLabel||'Acessar'} <ExternalLink size={14} aria-hidden="true"/></span></div></aside>
 <ScheduleFields value={value} onChange={onChange}/></>}
 <section className="site-distributions"><h3>Plataformas e links de {name}</h3><p className="site-help">Gerenciamento de metadados e URLs oficiais. O upload de instaladores Windows e APKs não está implementado. Nenhum arquivo executável é enviado por este formulário.</p>
 {value.distributions.map(distribution=><fieldset key={distribution.id} className="site-distribution"><legend>Distribuição</legend><div className="site-field-grid">
 <label>Plataforma<select value={distribution.platform} onChange={event=>updateDistribution(distribution.id,{platform:event.target.value as SiteDistribution['platform']})}>{Object.entries(platformNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
 <label>Endereço oficial de acesso ou download<input type="url" required maxLength={2048} value={distribution.url} placeholder="https://" onChange={event=>updateDistribution(distribution.id,{url:event.target.value})}/></label>
 <label>Página de origem oficial<input type="url" required maxLength={2048} value={distribution.officialSource} placeholder="https://" onChange={event=>updateDistribution(distribution.id,{officialSource:event.target.value})}/></label>
 <label>Versão da distribuição<input required={distribution.platform==='windows'||distribution.platform==='android'} maxLength={60} value={distribution.version||''} onChange={event=>updateDistribution(distribution.id,{version:event.target.value||undefined})}/></label>
 {(distribution.platform==='windows'||distribution.platform==='android')&&<label className="site-wide">SHA-256 do arquivo oficial<input required pattern="[a-fA-F0-9]{64}" minLength={64} maxLength={64} value={distribution.sha256||''} onChange={event=>updateDistribution(distribution.id,{sha256:event.target.value||undefined})}/></label>}
 </div><button type="button" className="button button-ghost" onClick={()=>{if(window.confirm('Remover este link do rascunho? O arquivo externo não será excluído.'))onChange({distributions:value.distributions.filter(item=>item.id!==distribution.id)});}}><Trash2 size={16}/> Remover distribuição</button></fieldset>)}
 <button type="button" className="button button-ghost" disabled={value.distributions.length>=12} onClick={()=>onChange({distributions:[...value.distributions,{id:crypto.randomUUID(),platform:'web',url:'',officialSource:''}]})}><Plus size={16}/> Adicionar plataforma ou link</button></section>
 </div>;
}
