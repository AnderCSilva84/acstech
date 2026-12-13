import { fromFortaleza, toFortaleza } from './siteEditorHelpers';
export function ScheduleFields({value,onChange,showActivation=true}:{value:{enabled:boolean;order:number;startsAt?:string;endsAt?:string};onChange:(change:Partial<typeof value>)=>void;showActivation?:boolean}){
 return <fieldset className="site-schedule"><legend>Visibilidade e agendamento</legend><div className="site-field-grid">
  {showActivation&&<label className="site-check"><input type="checkbox" checked={value.enabled} onChange={event=>onChange({enabled:event.target.checked})}/>Ativação no conteúdo publicado</label>}
  <label>Ordem<input type="number" min={0} max={10000} value={value.order} onChange={event=>onChange({order:Number(event.target.value)})}/></label>
  <label>Início (Fortaleza, UTC−03:00)<input type="datetime-local" value={toFortaleza(value.startsAt)} onChange={event=>onChange({startsAt:fromFortaleza(event.target.value)})}/></label>
  <label>Término (Fortaleza, UTC−03:00)<input type="datetime-local" value={toFortaleza(value.endsAt)} onChange={event=>onChange({endsAt:fromFortaleza(event.target.value)})}/></label>
 </div><p className="site-help">Datas vazias não limitam o período. Alterações só entram em vigor após publicar.</p></fieldset>;
}
