import { Image } from 'lucide-react';
import { publicMediaUrl, type PublicAssets } from '../data/publicSiteContent';
export function PublicMedia({id,mobileId,posterId,alt,assets,staticOnly=false,priority=false,className='',fit='cover'}:{id?:string;mobileId?:string;posterId?:string;alt:string;assets:PublicAssets;staticOnly?:boolean;priority?:boolean;className?:string;fit?:'cover'|'contain'}){
 const allowed=(value?:string)=>value&&(!staticOnly||(assets[value]&&assets[value].contentType!=='image/gif'))?value:undefined;
 const desktop=allowed(id)||allowed(posterId),mobile=allowed(mobileId)||allowed(posterId),meta=desktop?assets[desktop]:undefined;
 if(!desktop)return <span className={`public-media-placeholder ${className}`} role="img" aria-label={alt}><Image aria-hidden="true"/><span>{staticOnly&&id?'Imagem animada pausada':'Imagem não disponível'}</span></span>;
 return <picture className={`public-media ${className}`}>{mobile&&<source media="(max-width:640px)" srcSet={publicMediaUrl(mobile)}/>}<img key={desktop} src={publicMediaUrl(desktop)} alt={alt} width={meta?.width||960} height={meta?.height||320} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async" style={{objectFit:fit}} onError={event=>{event.currentTarget.hidden=true;event.currentTarget.parentElement?.setAttribute('data-image-unavailable','true');}}/></picture>;
}
