import { useEffect, useRef } from 'react';
import { X, Package } from 'lucide-react';
import type { SiteContent } from '../../types/siteContent';
import { campaignState } from './siteEditorHelpers';
export function ContentPreview({content,onClose}:{content:SiteContent;onClose:()=>void}){
 const container=useRef<HTMLDivElement>(null);
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;const button=container.current?.querySelector<HTMLButtonElement>('button');button?.focus();return()=>previous?.focus();},[]);
 return <div className="site-preview-backdrop"><div className="site-preview" role="dialog" aria-modal="true" aria-labelledby="site-preview-title" ref={container} onKeyDown={event=>{
  if(event.key==='Escape')onClose();
  if(event.key==='Tab'){const controls=container.current?.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea');if(!controls?.length)return;const first=controls[0],last=controls[controls.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
 }}><header><div><span className="kicker">Acesso administrativo</span><h2 id="site-preview-title">Pré-visualização autenticada</h2></div><button className="icon-button" type="button" aria-label="Fechar prévia" onClick={onClose}><X/></button></header>
 <p className="site-help">Prévia do rascunho salvo, inclusive itens desativados ou agendados. Isso não os torna públicos. Para exibir na Home, publique ou agende a campanha. Mídias carregadas pela API privada.</p>
 <h3>Banners e campanhas</h3>{content.banners.length===0&&<p>Nenhuma campanha elegível neste período.</p>}
 {content.banners.map(banner=><article className="site-preview-banner" key={banner.id} style={{textAlign:banner.alignment}}>
  {banner.desktopMediaId&&<picture>{banner.mobileMediaId&&<source media="(max-width:620px)" srcSet={`/api/site-admin/media/${banner.mobileMediaId}`}/>}<img src={`/api/site-admin/media/${banner.desktopMediaId}`} alt={banner.alt} style={{objectFit:banner.fit}}/></picture>}
  <small>Rascunho · {campaignState(banner)}</small><h4>{banner.title}</h4>{banner.subtitle&&<p>{banner.subtitle}</p>}{banner.description&&<p>{banner.description}</p>}{banner.destination&&<a className="button" href={banner.destination} target="_blank" rel="noreferrer">{banner.buttonLabel||'Abrir destino da campanha'}</a>}
 </article>)}
 <h3>Produtos e aplicativos</h3>{content.products.map(product=><article className="site-preview-product" key={product.id}>{product.logoMediaId?<img src={`/api/site-admin/media/${product.logoMediaId}`} alt={`Logomarca de ${product.name||product.projectRef}`}/>:<span className="site-media-placeholder"><Package aria-hidden="true"/>Sem logomarca oficial</span>}<h4>{product.name||product.projectRef}</h4><p>{product.description}</p>{product.promoMediaId&&<img className="site-preview-promo" src={`/api/site-admin/media/${product.promoMediaId}`} alt={`Imagem promocional de ${product.name||product.projectRef}`}/>}</article>)}
 </div></div>;
}
