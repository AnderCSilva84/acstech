import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { SiteBanner } from '../types/siteContent';
import type { PublicAssets } from '../data/publicSiteContent';
import { PublicMedia } from './PublicMedia';
import { usePublicCarousel } from './usePublicCarousel';
export function CommercialBanner({banners,assets}:{banners:SiteBanner[];assets:PublicAssets}){
 const carousel=usePublicCarousel(banners.map(b=>b.id),banners.map(b=>b.durationMs),new URLSearchParams(window.location.search).get('campanha')||undefined);
 const current=banners[carousel.index];
 // Individual durations follow the currently displayed banner, without loading hidden artwork.
 if(!current)return null;
 return <section className="commercial-banner" aria-label="Campanhas comerciais" aria-roledescription="carrossel" data-testid="commercial-banner" {...carousel.events}>
 <div className="commercial-banner-stage" key={current.id} data-transition={current.transition} data-kind={current.kind} style={{textAlign:current.alignment}}>
 {current.kind==='art'?<figure className="commercial-art">{current.destination?<a href={current.destination} aria-label={current.alt}><PublicMedia id={current.desktopMediaId} mobileId={current.mobileMediaId} posterId={current.posterMediaId} alt={current.alt} assets={assets} staticOnly={carousel.paused} priority fit={current.fit}/></a>:<PublicMedia id={current.desktopMediaId} mobileId={current.mobileMediaId} posterId={current.posterMediaId} alt={current.alt} assets={assets} staticOnly={carousel.paused} priority fit={current.fit}/>}<figcaption>{current.title}</figcaption></figure>
 :<div className={`commercial-structured ${current.desktopMediaId?'has-media':''}`}><div className="commercial-copy"><span className="landing-label">ACS Tecnologia · Em destaque</span><h2>{current.title}</h2>{current.subtitle&&<strong>{current.subtitle}</strong>}{current.description&&<p>{current.description}</p>}{current.destination&&<a className="button" href={current.destination}>{current.buttonLabel||'Saiba mais'}<ArrowUpRight size={17}/></a>}</div>{current.desktopMediaId&&<PublicMedia id={current.desktopMediaId} mobileId={current.mobileMediaId} posterId={current.posterMediaId} alt={current.alt} assets={assets} staticOnly={carousel.paused} priority fit={current.fit}/>}</div>}
 </div>
 <div className="commercial-controls" role="group" aria-label="Controles dos banners"><button type="button" className="icon-button" disabled={banners.length<2} aria-label="Banner anterior" onClick={()=>carousel.select(carousel.index-1)}><ChevronLeft/></button>{banners.map((banner,index)=><button type="button" key={banner.id} className="incremental-carousel-dot" aria-label={`Exibir banner ${banner.title}`} aria-pressed={index===carousel.index} onClick={()=>carousel.select(index)}/>)}<button type="button" className="icon-button" disabled={banners.length<2} aria-label="Próximo banner" onClick={()=>carousel.select(carousel.index+1)}><ChevronRight/></button><button type="button" className="button button-ghost" disabled={carousel.reduced} aria-label={carousel.reduced?'Banners: movimento reduzido':carousel.paused?'Reproduzir banners':'Pausar banners'} onClick={carousel.toggle}>{carousel.paused?<Play size={15}/>:<Pause size={15}/>} {carousel.reduced?'Movimento reduzido':carousel.paused?'Reproduzir':'Pausar'}</button></div>
 </section>;
}
