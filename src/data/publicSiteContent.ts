import { useEffect, useRef, useState } from 'react';
import { sectionIds, type SiteContent, type SiteDistribution } from '../types/siteContent';

export interface PublicAsset { contentType:'image/jpeg'|'image/png'|'image/webp'|'image/gif'|'video/mp4'|'video/webm'; width:number; height:number; animated?:boolean }
export type PublicAssets=Record<string,PublicAsset>;
export const publicCacheKey='acs-public-site-content-v1';
const grace=5*60*1000;
interface Snapshot {content:SiteContent;assets:PublicAssets;etag:string;validatedAt:number;serverOffset:number}
export const fallbackPublicContent=():SiteContent=>({schemaVersion:1,banners:[],products:[],sections:sectionIds.map((id,order)=>({id,visible:true,order})),settings:{defaultDurationMs:6500,defaultTransition:'fade'}});
export function publicHttps(value?:string):value is string{
 if(!value)return false;
 try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&(!url.port||url.port==='443')&&url.hostname.includes('.')&&!url.hostname.endsWith('.local')&&!url.hostname.endsWith('.localhost')&&!/^[\d.]+$/.test(url.hostname)&&!url.hostname.includes(':');}catch{return false;}
}
export function availableDistribution(value:SiteDistribution){
 if(!publicHttps(value.url)||!publicHttps(value.officialSource))return false;
 if(value.platform==='google-play'&&new URL(value.url).hostname!=='play.google.com')return false;
 return !(value.platform==='windows'||value.platform==='android')||!!value.version?.trim()&&/^[a-f0-9]{64}$/i.test(value.sha256||'');
}
export const publiclyEligible=(item:{enabled:boolean;startsAt?:string;endsAt?:string},now=Date.now())=>item.enabled&&(!item.startsAt||Date.parse(item.startsAt)<=now)&&(!item.endsAt||now<Date.parse(item.endsAt));
const mediaPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const publicMediaUrl=(id:string)=>`/api/site-media/${encodeURIComponent(id)}`;
export function decodePublicContent(raw:unknown):{content:SiteContent;assets:PublicAssets}|null{
 try{
  if(!raw||typeof raw!=='object'||Object.keys(raw).some(key=>!['content','assets'].includes(key)))return null;
  const {content,assets={}}=raw as {content:SiteContent;assets?:PublicAssets};
  if(Object.keys(content).some(key=>!['schemaVersion','banners','products','sections','settings'].includes(key))||content.schemaVersion!==1||!Array.isArray(content.banners)||content.banners.length>30||!Array.isArray(content.products)||content.products.length>100||!Array.isArray(content.sections)||!content.settings)return null;
  const text=(value:unknown,required=false,max=2048)=>value===undefined?!required:typeof value==='string'&&value.length<=max&&!/[<>]/.test(value)&&(!required||!!value.trim());
  const media=(value?:string)=>!value||mediaPattern.test(value);
  const schedule=(item:{enabled:boolean;order:number;startsAt?:string;endsAt?:string})=>typeof item.enabled==='boolean'&&Number.isInteger(item.order)&&[item.startsAt,item.endsAt].every(date=>date===undefined||typeof date==='string'&&Number.isFinite(Date.parse(date)));
  if(content.banners.some(b=>!text(b.id,true,80)||!text(b.title,true,100)||!text(b.alt,true,240)||!text(b.description,false,600)||!text(b.subtitle,false,160)||!text(b.buttonLabel,false,40)||!schedule(b)||!['art','structured'].includes(b.kind)||!['fade','slide','none'].includes(b.transition)||!['left','center','right'].includes(b.alignment)||!['cover','contain'].includes(b.fit)||!Number.isInteger(b.durationMs)||b.durationMs<3000||b.durationMs>30000||![b.desktopMediaId,b.mobileMediaId,b.posterMediaId].every(media)||(b.kind==='art'&&!b.desktopMediaId)||(b.destination&&!publicHttps(b.destination))))return null;
  if(content.products.some(p=>!text(p.id,true,80)||!text(p.name,true,100)||!text(p.description,false,600)||!text(p.buttonLabel,false,40)||!schedule(p)||![p.logoMediaId,p.promoMediaId].every(media)||(p.commercialUrl&&!publicHttps(p.commercialUrl))||!Array.isArray(p.distributions)||p.distributions.some(d=>!text(d.id,true,80)||!['windows','android','google-play','web'].includes(d.platform)||!availableDistribution(d))))return null;
  if(content.sections.some(s=>!sectionIds.includes(s.id)||typeof s.visible!=='boolean'||!Number.isInteger(s.order))||new Set(content.sections.map(s=>s.id)).size!==content.sections.length)return null;
  if(!['fade','slide','none'].includes(content.settings.defaultTransition)||!Number.isInteger(content.settings.defaultDurationMs)||content.settings.defaultDurationMs<3000||content.settings.defaultDurationMs>30000)return null;
  const ids=new Set([...content.banners.flatMap(b=>[b.desktopMediaId,b.mobileMediaId,b.posterMediaId]),...content.products.flatMap(p=>[p.logoMediaId,p.promoMediaId])].filter(Boolean));
  if(!assets||typeof assets!=='object'||Array.isArray(assets)||Object.entries(assets).some(([id,a])=>!ids.has(id)||!a||Object.keys(a).some(key=>!['contentType','width','height','animated'].includes(key))||!['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm'].includes(a.contentType)||(a.animated!==undefined&&typeof a.animated!=='boolean')||!Number.isInteger(a.width)||!Number.isInteger(a.height)||a.width<1||a.height<1||a.width>4096||a.height>4096))return null;
  return {content,assets};
 }catch{return null;}
}
function cached():Snapshot|null{
 try{const value=JSON.parse(sessionStorage.getItem(publicCacheKey)||'null') as Snapshot|null;
  if(!value||!Number.isFinite(value.validatedAt)||value.validatedAt>Date.now()||Date.now()-value.validatedAt>24*60*60*1000||!Number.isFinite(value.serverOffset)||typeof value.etag!=='string'||!decodePublicContent({content:value.content,assets:value.assets}))return null;
  return value;
 }catch{return null;}
}
export function usePublicSiteContent(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(cached),[now,setNow]=useState(Date.now),[unavailable,setUnavailable]=useState(false);
 const current=useRef(snapshot);
 useEffect(()=>{
  let stopped=false,inFlight=false;let controller:AbortController|undefined;
  const refresh=async()=>{
   setNow(Date.now());if(inFlight)return;inFlight=true;controller=new AbortController();const timeout=window.setTimeout(()=>controller?.abort(),6000);
   try{
    const response=await fetch('/api/site-content',{credentials:'omit',cache:'no-store',headers:current.current?.etag?{'if-none-match':current.current.etag}:{},signal:controller.signal});
    if(stopped)return;
    const serverTime=Date.parse(response.headers.get('x-site-server-time')||'');
    const serverOffset=Number.isFinite(serverTime)?serverTime-Date.now():current.current?.serverOffset||0;
    let next:Snapshot;
    if(response.status===304&&current.current)next={...current.current,validatedAt:Date.now(),serverOffset};
    else{
     if(!response.ok)throw Error('Public content unavailable');
     const decoded=decodePublicContent(await response.json());if(!decoded)throw Error('Invalid public configuration');
     next={...decoded,etag:response.headers.get('etag')||'',validatedAt:Date.now(),serverOffset};
    }
    if(stopped)return;
    current.current=next;setSnapshot(next);setNow(Date.now());setUnavailable(false);
    try{sessionStorage.setItem(publicCacheKey,JSON.stringify(next));}catch{/* A disabled browser cache never blocks public navigation. */}
   }catch{if(!stopped){setUnavailable(true);setNow(Date.now());}}
   finally{clearTimeout(timeout);inFlight=false;}
  };
  const visible=()=>{setNow(Date.now());if(!document.hidden)void refresh();};
  void refresh();const interval=window.setInterval(()=>{if(!document.hidden)void refresh();},30000);
  window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
  return()=>{stopped=true;controller?.abort();clearInterval(interval);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
 },[]);
 useEffect(()=>{
  if(!snapshot)return;
  const serverNow=Date.now()+snapshot.serverOffset;
  const changes=[...snapshot.content.banners,...snapshot.content.products].flatMap(item=>[item.startsAt,item.endsAt]).filter((date):date is string=>!!date).map(date=>Date.parse(date)-serverNow+1).filter(delay=>delay>0);
  const graceDelay=snapshot.validatedAt+grace-Date.now()+1;
  const delay=Math.max(1,Math.min(30000,...changes,graceDelay>0?graceDelay:30000));
  const timeout=window.setTimeout(()=>setNow(Date.now()),delay);return()=>clearTimeout(timeout);
 },[snapshot,now]);
 const base=snapshot?.content||fallbackPublicContent(),expired=!!snapshot&&Date.now()-snapshot.validatedAt>=grace,serverNow=Date.now()+(snapshot?.serverOffset||0);
 return {content:{...base,banners:expired?[]:base.banners.filter(b=>publiclyEligible(b,serverNow)).sort((a,b)=>a.order-b.order),products:expired?[]:base.products.filter(p=>publiclyEligible(p,serverNow)).sort((a,b)=>a.order-b.order)},assets:snapshot?.assets||{},unavailable};
}
