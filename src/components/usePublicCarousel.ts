import { useEffect, useState } from 'react';
export function useReducedMotion(){
 const [reduced,setReduced]=useState(()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false);
 useEffect(()=>{const query=window.matchMedia?.('(prefers-reduced-motion: reduce)');const update=()=>setReduced(!!query?.matches);query?.addEventListener?.('change',update);return()=>query?.removeEventListener?.('change',update);},[]);
 return reduced;
}
export function usePublicCarousel(ids:string[],durationMs:number|number[],preferredId?:string){
 const reduced=useReducedMotion(),[active,setActive]=useState(0),[paused,setPaused]=useState(false),[hovered,setHovered]=useState(false),[focused,setFocused]=useState(false),[visible,setVisible]=useState(!document.hidden);
 const count=ids.length,index=count?(active+Math.max(0,ids.indexOf(preferredId||'')))%count:0,identity=ids.join('|');
 const period=Array.isArray(durationMs)?durationMs[index]||6500:durationMs;
 useEffect(()=>{const update=()=>setVisible(!document.hidden);document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 useEffect(()=>{if(count<2||paused||hovered||focused||!visible||reduced)return;const timer=window.setTimeout(()=>setActive(value=>(value+1)%count),period);return()=>clearTimeout(timer);},[count,paused,hovered,focused,visible,reduced,period,index,identity]);
 return {index,paused:paused||reduced,reduced,toggle:()=>setPaused(value=>!value),select:(value:number)=>{if(count)setActive((value+count)%count);},events:{onMouseEnter:()=>setHovered(true),onMouseLeave:()=>setHovered(false),onFocusCapture:()=>setFocused(true),onBlurCapture:(event:React.FocusEvent<HTMLElement>)=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false);}}};
}
