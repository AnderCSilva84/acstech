import { ImagePlus, Package } from 'lucide-react';
import type { CommercialMedia } from '../../types/siteContent';
export function MediaField({label,value,purpose,media,onChange,onUpload}:{label:string;value?:string;purpose:'logo'|'banner';media:CommercialMedia[];onChange:(id?:string)=>void;onUpload:(file:File,onDone:(id:string)=>void,purpose:'logo'|'banner')=>void}){
 const options=media.filter(item=>purpose!=='logo'||item.bytes<=256*1024);
 return <fieldset className="site-media-field"><legend>{label}</legend>
  {value?<img src={`/api/site-admin/media/${value}`} alt={`Prévia: ${label}`} loading="lazy"/>:<div className="site-media-placeholder"><Package aria-hidden="true"/><span>{purpose==='logo'?'Sem logomarca oficial':'Nenhuma imagem selecionada'}</span></div>}
  <label>Selecionar imagem existente<select value={value||''} onChange={event=>onChange(event.target.value||undefined)}><option value="">Sem imagem</option>{options.map(item=><option key={item.id} value={item.id}>{item.contentType.replace('image/','').toUpperCase()} · {item.width}×{item.height} · {item.id.slice(0,8)}</option>)}</select></label>
  <p className="site-help">{purpose==='logo'?'Logomarca: até 256 KiB.':'JPEG, PNG e WebP estático: até 2 MiB. GIF: até 1 MiB.'} MP4, WebM e WebP animado não habilitados.</p>
  <label className="site-upload-label"><ImagePlus size={17} aria-hidden="true"/> Enviar ou substituir imagem<input aria-label={`Enviar ${label}`} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event=>{const file=event.currentTarget.files?.[0];if(file)onUpload(file,id=>onChange(id),purpose);event.currentTarget.value='';}}/></label>
  {value&&<button className="button button-ghost button-small" type="button" onClick={()=>onChange(undefined)}>Remover referência de {label.toLowerCase()}</button>}
 </fieldset>;
}
