import type {CommercialMedia} from '../../types/siteContent';
export function PrivateMedia({id,media,alt}:{id:string;media:CommercialMedia[];alt:string}){
 const video=media.find(item=>item.id===id)?.contentType.startsWith('video/');
 return video?<video src={`/api/site-admin/media/${id}`} aria-label={alt} controls muted playsInline preload="none"/>:<img src={`/api/site-admin/media/${id}`} alt={alt} loading="lazy"/>;
}
