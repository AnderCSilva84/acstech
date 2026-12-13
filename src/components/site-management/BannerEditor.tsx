import type { CommercialMedia, SiteBanner } from '../../types/siteContent';
import { MediaField } from './MediaField';
import { ScheduleFields } from './ScheduleFields';
export function BannerEditor({value,media,onChange,onUpload}:{value:SiteBanner;media:CommercialMedia[];onChange:(change:Partial<SiteBanner>)=>void;onUpload:(file:File,onDone:(id:string)=>void,purpose:'logo'|'banner')=>void}){
 return <div className="site-editor"><h2>Editar campanha</h2><div className="site-field-grid">
 <label>Tipo do banner<select value={value.kind} onChange={event=>onChange({kind:event.target.value as SiteBanner['kind']})}><option value="structured">Banner estruturado</option><option value="art">Arte publicitária completa</option></select></label>
 <label>Título da campanha<input required maxLength={100} value={value.title} onChange={event=>onChange({title:event.target.value})}/></label>
 <label>Subtítulo<input maxLength={160} value={value.subtitle||''} onChange={event=>onChange({subtitle:event.target.value||undefined})}/></label>
 <label>Texto alternativo da arte<input required maxLength={240} value={value.alt} onChange={event=>onChange({alt:event.target.value})}/></label>
 <label className="site-wide">Descrição da campanha<textarea maxLength={600} rows={3} value={value.description||''} onChange={event=>onChange({description:event.target.value||undefined})}/></label>
 <label>Texto do botão<input maxLength={40} value={value.buttonLabel||''} onChange={event=>onChange({buttonLabel:event.target.value||undefined})}/></label>
 <label>Link de destino<input type="url" maxLength={2048} placeholder="https://" value={value.destination||''} onChange={event=>onChange({destination:event.target.value||undefined})}/></label>
 <label>Duração em segundos<input type="number" min={3} max={30} step={0.1} value={value.durationMs/1000} onChange={event=>onChange({durationMs:Math.round(Number(event.target.value)*1000)})}/></label>
 <label>Transição<select value={value.transition} onChange={event=>onChange({transition:event.target.value as SiteBanner['transition']})}><option value="fade">Suave (fade)</option><option value="slide">Deslizamento</option><option value="none">Sem animação</option></select></label>
 <label>Alinhamento<select value={value.alignment} onChange={event=>onChange({alignment:event.target.value as SiteBanner['alignment']})}><option value="left">Esquerda</option><option value="center">Centro</option><option value="right">Direita</option></select></label>
 <label>Enquadramento<select value={value.fit} onChange={event=>onChange({fit:event.target.value as SiteBanner['fit']})}><option value="cover">Preencher (cover)</option><option value="contain">Preservar arte inteira</option></select></label>
 </div>
 <p className="site-help">{value.kind==='art'?'Arte desktop obrigatória. A versão mobile é opcional.':'A mídia é opcional no banner estruturado.'} Recomendações: desktop 1920×640; mobile 750×900. As imagens permanecem privadas até publicar uma campanha vigente.</p>
 <div className="site-media-grid"><MediaField label="Arte desktop" value={value.desktopMediaId} media={media} purpose="banner" allowVideo onChange={id=>onChange({desktopMediaId:id})} onUpload={onUpload}/><MediaField label="Arte mobile" value={value.mobileMediaId} media={media} purpose="banner" allowVideo onChange={id=>onChange({mobileMediaId:id})} onUpload={onUpload}/><MediaField label="Imagem estática de pausa" value={value.posterMediaId} media={media} purpose="banner" staticOnly onChange={id=>onChange({posterMediaId:id})} onUpload={onUpload}/></div>
 <ScheduleFields value={value} onChange={onChange} showActivation={false}/>
 </div>;
}
