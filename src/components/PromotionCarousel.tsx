import { ArrowUpRight, ChevronLeft, ChevronRight, Package, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SiteProduct } from '../types/siteContent';
import { availableDistribution, publicHttps, type PublicAssets } from '../data/publicSiteContent';
import { PublicMedia } from './PublicMedia';
import { usePublicCarousel } from './usePublicCarousel';
export function PromotionCarousel({products=[],assets={},durationMs=6500}:{products?:SiteProduct[];assets?:PublicAssets;durationMs?:number}) {
 const carousel=usePublicCarousel(products.map(product=>product.id),durationMs),product=products[carousel.index];
 const destination=product?(publicHttps(product.commercialUrl)?product.commercialUrl:product.distributions.find(d=>(d.platform==='web'||d.platform==='google-play')&&availableDistribution(d))?.url):undefined;
 return <section className="landing-section incremental-promotions" id="destaques" aria-label="Soluções em destaque" aria-roledescription={product?'carrossel':undefined} {...carousel.events}>
 <div className="landing-section-heading"><div><span className="landing-label">PRODUTOS ACS</span><h2>Soluções para<br/><em>o seu dia a dia.</em></h2></div><p>Conheça os produtos e encontre a opção que acompanha sua operação.</p></div>
 {!product?<p className="incremental-unavailable">Conheça nossas soluções no <Link className="text-link" to="/projetos">portfólio de projetos</Link>.</p>:<div className="product-showcase">
 <article className="product-showcase-slide" key={product.id}>
  <div className="product-showcase-copy"><div className="product-identity">{product.logoMediaId?<PublicMedia className="product-logo" id={product.logoMediaId} alt={`Logomarca de ${product.name}`} assets={assets} staticOnly={carousel.paused}/>:<span className="product-logo-placeholder"><Package aria-hidden="true"/><small>Sem logomarca oficial</small></span>}<h3>{product.name}</h3></div>
   {product.description&&<p>{product.description}</p>}<div className="tags">{[...new Set(product.distributions.filter(availableDistribution).map(d=>d.platform))].map(platform=><span key={platform}>{({windows:'Windows',android:'Android / APK','google-play':'Google Play',web:'Web'})[platform]}</span>)}</div>
   <div className="incremental-banner-links">{destination?<a className="button" href={destination}>{product.buttonLabel||'Acessar'} <ArrowUpRight size={18}/></a>:<a className="button button-ghost" href="#downloads">Ver plataformas disponíveis</a>}</div>
  </div>{product.promoMediaId?<PublicMedia className="product-promo" id={product.promoMediaId} alt={`Imagem promocional de ${product.name}`} assets={assets} staticOnly={carousel.paused}/>:<div className="product-promo product-promo-placeholder" aria-hidden="true"><Package/></div>}
 </article>
 <div className="incremental-carousel-controls" role="group" aria-label="Controles dos destaques"><button className="icon-button" type="button" disabled={products.length<2} aria-label="Destaque anterior" onClick={()=>carousel.select(carousel.index-1)}><ChevronLeft/></button>{products.map((item,index)=><button className="incremental-carousel-dot" key={item.id} type="button" aria-label={`Exibir ${item.name}`} aria-pressed={index===carousel.index} onClick={()=>carousel.select(index)}/>)}<button className="icon-button" type="button" disabled={products.length<2} aria-label="Próximo destaque" onClick={()=>carousel.select(carousel.index+1)}><ChevronRight/></button><button className="button button-ghost" type="button" disabled={carousel.reduced} aria-label={carousel.reduced?'Produtos: movimento reduzido':carousel.paused?'Reproduzir produtos':'Pausar produtos'} onClick={carousel.toggle}>{carousel.paused?<Play size={16}/>:<Pause size={16}/>} {carousel.reduced?'Movimento reduzido':carousel.paused?'Reproduzir':'Pausar'}</button></div>
 </div>}
 </section>;
}
