// Initial public presentation approved by the owner; internal records remain stored.
type Identity={slug?:string;name?:string;id?:string;projectRef?:string};
const normalized=(value?:string)=>typeof value==='string'?value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,''):'';
export function isPublicPortfolioItem(item:Identity|null|undefined){
 return !!item&&![item.slug,item.name,item.id,item.projectRef].some(value=>['artran','femenina'].includes(normalized(value)));
}
export function publicProject<T extends {projectUrl?:string}>(item:T):T{
 let valid=false;try{const url=new URL(item.projectUrl||'');valid=url.protocol==='https:'&&!url.username&&!url.password;}catch{/* No confirmed external access. */}
 return {...item,projectUrl:valid?item.projectUrl:''};
}
