import {useEffect,useState} from 'react';
import { Image } from 'lucide-react';
import { publicMediaUrl, type PublicAssets } from '../data/publicSiteContent';
export function PublicMedia({id,mobileId,posterId,alt,assets,staticOnly=false,priority=false,className='',fit='cover',privateRead=false}:{id?:string;mobileId?:string;posterId?:string;alt:string;assets:PublicAssets;staticOnly?:boolean;priority?:boolean;className?:string;fit?:'cover'|'contain';privateRead?:boolean}){
 const [mobile,setMobile]=useState(()=>window.matchMedia?.('(max-width:640px)').matches??false);
 useEffect(()=>{const query=window.matchMedia?.('(max-width:640px)');const update=()=>setMobile(!!query?.matches);query?.addEventListener?.('change',update);return()=>query?.removeEventListener?.('change',update);},[]);
 const url=(value:string)=>privateRead?`/api/site-admin/media/${encodeURIComponent(value)}`:publicMediaUrl(value);
 const animated=(value:string)=>assets[value]?.animated||assets[value]?.contentType==='image/gif'||assets[value]?.contentType.startsWith('video/');
 const allowed=(value?:string)=>value&&(!staticOnly||(assets[value]&&!animated(value)))?value:undefined;
 const desktop=allowed(id)||allowed(posterId),small=allowed(mobileId)||allowed(posterId);
 const mixedVideo=[id,mobileId].some(value=>value&&assets[value]?.contentType.startsWith('video/'));
 const selected=mixedVideo&&mobile?(small||desktop):desktop,meta=selected?assets[selected]:undefined;
 if(!selected)return <span className={`public-media-placeholder ${className}`} role="img" aria-label={alt}><Image aria-hidden="true"/><span>{staticOnly&&id?'Imagem animada pausada':'Imagem não disponível'}</span></span>;
 const unavailable=(event:React.SyntheticEvent<HTMLImageElement|HTMLVideoElement>)=>{event.currentTarget.hidden=true;event.currentTarget.parentElement?.setAttribute('data-image-unavailable','true');};
 if(meta?.contentType.startsWith('video/'))return <span className={`public-media ${className}`}><video key={selected} src={url(selected)} poster={posterId?url(posterId):undefined} aria-label={alt} width={meta.width} height={meta.height} autoPlay muted loop playsInline preload="metadata" style={{objectFit:fit}} onError={unavailable}/></span>;
 return <picture className={`public-media ${className}`}>{!mixedVideo&&small&&<source media="(max-width:640px)" srcSet={url(small)}/>}<img key={selected} src={url(selected)} alt={alt} width={meta?.width||960} height={meta?.height||320} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async" style={{objectFit:fit}} onError={unavailable}/></picture>;
}
