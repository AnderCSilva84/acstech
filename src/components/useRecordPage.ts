import {useState} from 'react';
export function useRecordPage<T>(items:T[],scope:string){
 const [position,setPosition]=useState({scope,page:1});
 const pages=Math.max(1,Math.ceil(items.length/10));
 const page=position.scope===scope?Math.min(position.page,pages):1;
 return {page,pages,total:items.length,items:items.slice((page-1)*10,page*10),onChange:(next:number)=>setPosition({scope,page:Math.max(1,Math.min(next,pages))})};
}
