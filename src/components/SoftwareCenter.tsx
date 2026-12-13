import { useState } from 'react';
import { ExternalLink, Package, ShieldCheck } from 'lucide-react';
import type { SiteProduct } from '../types/siteContent';
import { availableDistribution, type PublicAssets } from '../data/publicSiteContent';
import { platforms, type Platform } from '../data/softwareCatalog';
import { PublicMedia } from './PublicMedia';
import { useReducedMotion } from './usePublicCarousel';
export function SoftwareCenter({products=[],assets={}}:{products?:SiteProduct[];assets?:PublicAssets}) {
 const [platform,setPlatform]=useState<Platform|'all'>('all');const reduced=useReducedMotion();
 const entries=products.flatMap(product=>product.distributions.filter(d=>(platform==='all'||d.platform===platform)&&availableDistribution(d)).map(distribution=>({product,distribution})));
 return <section id="downloads" className="landing-section incremental-downloads" aria-labelledby="software-center-title">
 <div className="landing-section-heading"><div><span className="landing-label">PROGRAMAS E APLICATIVOS</span><h2 id="software-center-title">Soluções ACS.<br/><em>Na sua plataforma.</em></h2></div><p>Acesse os sistemas web e encontre as distribuições oficiais disponíveis.</p></div>
 <div className="incremental-platforms" role="group" aria-label="Filtrar programas por plataforma"><button className={`button ${platform==='all'?'':'button-ghost'}`} type="button" aria-controls="software-catalog" aria-pressed={platform==='all'} onClick={()=>setPlatform('all')}>Todos</button>{platforms.map(item=><button key={item.id} className={`button ${platform===item.id?'':'button-ghost'}`} type="button" aria-controls="software-catalog" aria-pressed={platform===item.id} onClick={()=>setPlatform(item.id)}>{item.label}</button>)}</div>
 <div className="incremental-software-list" id="software-catalog" aria-live="polite">{entries.map(({product,distribution})=>{
  const binary=distribution.platform==='windows'||distribution.platform==='android';
  return <article className="incremental-software" key={`${product.id}-${distribution.id}`}><div className="incremental-software-summary"><span className="incremental-software-icon">{product.logoMediaId?<PublicMedia id={product.logoMediaId} alt={`Logomarca de ${product.name}`} assets={assets} staticOnly={reduced}/>:<Package aria-label="Sem logomarca oficial"/>}</span><div><h3>{product.name}</h3><p>{product.description}</p><div className="tags"><span>{platforms.find(item=>item.id===distribution.platform)?.label}</span>{distribution.version&&<span>Versão {distribution.version}</span>}</div></div></div>{product.promoMediaId&&<PublicMedia className="incremental-software-promo" id={product.promoMediaId} alt={`Imagem promocional de ${product.name}`} assets={assets} staticOnly={reduced} fit="contain"/>}<a className="button" href={distribution.url} aria-label={`${binary?'Baixar':'Acessar'} ${product.name}`}>{binary?'Baixar':product.buttonLabel||'Acessar'} <ExternalLink size={16}/></a>{binary&&<div className="incremental-release"><p>SHA-256: <code>{distribution.sha256}</code></p><a className="text-link" href={distribution.officialSource}>Origem oficial <ExternalLink size={14}/></a></div>}</article>;
 })}{!entries.length&&<p className="incremental-unavailable" role="status">{platforms.find(item=>item.id===platform)?.empty||'Nenhuma distribuição oficial disponível no momento.'}</p>}</div>
 <p className="incremental-distribution-note"><ShieldCheck size={17} aria-hidden="true"/>Confira a versão, a origem e o SHA-256 dos instaladores oficiais.</p>
 </section>;
}
