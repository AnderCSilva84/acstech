import { ImagePlus, Package } from 'lucide-react';
import type { CommercialMedia } from '../../types/siteContent';
import {PrivateMedia} from './PrivateMedia';
export function MediaField({label,value,purpose,media,onChange,onUpload,allowVideo=false,staticOnly=false}:{label:string;value?:string;purpose:'logo'|'banner';media:CommercialMedia[];onChange:(id?:string)=>void;onUpload:(file:File,onDone:(id:string)=>void,purpose:'logo'|'banner')=>void;allowVideo?:boolean;staticOnly?:boolean}){
 const options=media.filter(item=>(purpose!=='logo'||item.bytes<=256*1024)&&(!item.contentType.startsWith('video/')||allowVideo)&&(!staticOnly||!item.animated&&item.contentType!=='image/gif'&&!item.contentType.startsWith('video/')));
 return <fieldset className="site-media-field"><legend>{label}</legend>
  {value?<PrivateMedia id={value} media={media} alt={`Prévia: ${label}`}/>:<div className="site-media-placeholder"><Package aria-hidden="true"/><span>{purpose==='logo'?'Sem logomarca oficial':'Nenhuma imagem selecionada'}</span></div>}
  <label>Selecionar imagem existente<select value={value||''} onChange={event=>onChange(event.target.value||undefined)}><option value="">Sem imagem</option>{options.map(item=><option key={item.id} value={item.id}>{item.contentType.replace('image/','').toUpperCase()} · {item.width}×{item.height} · {item.id.slice(0,8)}</option>)}</select></label>
  <p className="site-help">{purpose==='logo'?'Logomarca: até 256 KiB.':staticOnly?'Imagem estática de pausa: JPEG, PNG ou WebP estático, até 2 MiB.':'JPEG, PNG e WebP: até 2 MiB. GIF: até 1 MiB. Animações: até 150 quadros e 15 segundos.'}{allowVideo&&' MP4 H.264 (faststart) ou WebM VP8/VP9: até 2 MiB e 30 segundos. Reprodução sem som. Recomenda-se imagem estática de pausa.'}</p>
  <label className="site-upload-label"><ImagePlus size={17} aria-hidden="true"/> Enviar ou substituir mídia<input aria-label={`Enviar ${label}`} type="file" accept={`image/jpeg,image/png,image/webp${staticOnly?'':',image/gif'}${allowVideo?',video/mp4,video/webm':''}`} onChange={event=>{const file=event.currentTarget.files?.[0];if(file)onUpload(file,id=>onChange(id),purpose);event.currentTarget.value='';}}/></label>
  {value&&<button className="button button-ghost button-small" type="button" onClick={()=>onChange(undefined)}>Remover referência de {label.toLowerCase()}</button>}
 </fieldset>;
}
