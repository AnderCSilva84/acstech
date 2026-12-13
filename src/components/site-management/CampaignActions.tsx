import type { SiteBanner } from '../../types/siteContent';
import { publicationState } from './siteEditorHelpers';
export function CampaignActions({banner,published,dirty,busy,onAction,onPreview,now=Date.now()}:{banner:SiteBanner;published?:SiteBanner;dirty:boolean;busy:boolean;onAction:(action:'publish'|'schedule'|'deactivate')=>void;onPreview:()=>void;now?:number}){
 const state=publicationState(banner,published,now);
 const future=!!banner.startsAt&&Date.parse(banner.startsAt)>now,expired=!!banner.endsAt&&Date.parse(banner.endsAt)<=now;
 const live=published?.enabled&&(!published.startsAt||Date.parse(published.startsAt)<=now)&&(!published.endsAt||Date.parse(published.endsAt)>now);
 return <section className="site-campaign-workflow" aria-label="Publicação da campanha">
 <strong className="site-campaign-badge" data-state={state}>{state}</strong>
 <p>{dirty?'Há alterações não salvas. Salve o rascunho antes de visualizar ou publicar.':state==='Rascunho'?'Rascunho salvo. Ele só aparece na Home após publicar ou agendar.':state==='Agendada'?`Publicação agendada. Início: ${new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Fortaleza'}).format(new Date(banner.startsAt!))} (Fortaleza).`:state==='Publicada'?'Esta versão está publicada e vigente na Home.':state==='Expirada'?'O período terminou. Ajuste as datas para publicar novamente.':'Campanha desativada. Não aparece na Home.'}</p>
 {published&&state==='Rascunho'&&<p>A versão anterior {live?'continua no site':'permanece com seu estado publicado'}. Salvar não a substitui.</p>}
 <div className="site-publication-actions">
 <button className="button button-ghost" type="button" disabled={dirty||busy} onClick={onPreview}>Visualizar prévia</button>
 {!expired&&state!=='Publicada'&&<button className="button" type="button" disabled={dirty||busy} onClick={()=>onAction('publish')}>Publicar agora</button>}
 {!expired&&future&&state!=='Agendada'&&<button className="button" type="button" disabled={dirty||busy} onClick={()=>onAction('schedule')}>Agendar publicação</button>}
 {!future&&!expired&&state!=='Publicada'&&<p className="site-help">Para agendar, informe um início futuro no horário de Fortaleza.</p>}
 {published?.enabled&&<button className="button button-ghost" type="button" disabled={dirty||busy} onClick={()=>onAction('deactivate')}>Desativar</button>}
 {live&&<a className="button button-ghost" href={`/?campanha=${encodeURIComponent(banner.id)}`} target="_blank" rel="noreferrer">Ver no site</a>}
 </div><p className="site-help">Publicar agora inicia imediatamente e mantém o término configurado. Publicar ou desativar aqui altera somente esta campanha.</p>
 </section>;
}
