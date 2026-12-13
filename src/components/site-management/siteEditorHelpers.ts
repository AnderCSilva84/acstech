import { sectionIds, type SiteContent, type SiteBanner, type SiteProduct } from '../../types/siteContent';
export function productPublicationState(item:SiteProduct,published?:SiteProduct,now=Date.now()){
 if(!published)return 'Rascunho';
 const normalize=(value:unknown):unknown=>Array.isArray(value)?value.map(normalize):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,normalize(v)])):value;
 const draft={...item,name:item.name||published.name,description:item.description||published.description};
 if(JSON.stringify(normalize(draft))!==JSON.stringify(normalize(published)))return 'Alterações pendentes';
 if(!published.enabled)return 'Desativado';
 if(published.endsAt&&Date.parse(published.endsAt)<=now)return 'Expirado';
 if(published.startsAt&&Date.parse(published.startsAt)>now)return 'Agendado';
 return 'Publicado';
}
export function publicationState(banner:SiteBanner,published?:SiteBanner,now=Date.now()){
 if(!published)return 'Rascunho';
 const equal=[...new Set([...Object.keys(banner),...Object.keys(published)])].every(key=>banner[key as keyof SiteBanner]===published[key as keyof SiteBanner]);
 if(!equal)return 'Rascunho';
 if(!published.enabled)return 'Desativada';
 if(published.endsAt&&Date.parse(published.endsAt)<=now)return 'Expirada';
 if(published.startsAt&&Date.parse(published.startsAt)>now)return 'Agendada';
 return 'Publicada';
}
export const sectionNames:Record<typeof sectionIds[number],string>={institutional:'Apresentação institucional',solutions:'Nossas soluções',featured:'Produtos em destaque',portfolio:'Portfólio e cases',downloads:'Central de aplicativos e downloads',methodology:'Tecnologia e metodologia',about:'Sobre a ACS Tecnologia',faq:'Perguntas frequentes',contact:'Contato'};
export const platformNames={windows:'Windows',android:'Android / APK','google-play':'Google Play',web:'Web'};
export const draftMediaIds=(content:SiteContent)=>[...content.banners.flatMap(b=>[b.desktopMediaId,b.mobileMediaId,b.posterMediaId]),...content.products.flatMap(p=>[p.logoMediaId,p.promoMediaId])].filter((id):id is string=>!!id);
export function moveItem<T extends {id:string;order:number}>(items:T[],id:string,target:number,fixedEnds=false):T[]{
  const ordered=[...items].sort((a,b)=>a.order-b.order),index=ordered.findIndex(item=>item.id===id);
  if(index<0||target<0||target>=ordered.length||(fixedEnds&&(index===0||index===ordered.length-1||target===0||target===ordered.length-1)))return items;
  const [item]=ordered.splice(index,1);ordered.splice(target,0,item);return ordered.map((entry,order)=>({...entry,order}));
}
export function campaignState(item:{enabled:boolean;startsAt?:string;endsAt?:string},now=Date.now()){
 if(!item.enabled)return 'Desativada';if(item.startsAt&&Date.parse(item.startsAt)>now)return 'Agendada';if(item.endsAt&&Date.parse(item.endsAt)<=now)return 'Encerrada';return 'Ativa no período';
}
export const displayDate=(value:string)=>new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Fortaleza'}).format(new Date(value));
export function toFortaleza(value?:string){
 if(!value)return '';
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));
 const p=(type:string)=>parts.find(part=>part.type===type)?.value;
 return `${p('year')}-${p('month')}-${p('day')}T${p('hour')}:${p('minute')}`;
}
export const fromFortaleza=(value:string)=>value?new Date(`${value}:00-03:00`).toISOString():undefined;
export const defaultSections=()=>sectionIds.map((id,order)=>({id,order,visible:true}));
