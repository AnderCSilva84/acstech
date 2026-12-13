import {expect,it} from 'vitest';
import {productPublicationState} from './siteEditorHelpers';
import type {SiteProduct} from '../../types/siteContent';
it('compara publicacao estruturalmente e distingue alteracoes, desativacao e agendamento',()=>{
 const draft:SiteProduct={id:'pdv',name:'PDV ACS',enabled:true,order:0,distributions:[{id:'web',platform:'web',url:'https://pdvacs.acstech.dev.br/',officialSource:'https://pdvacs.acstech.dev.br/'}]};
 const published={distributions:[{officialSource:draft.distributions[0].officialSource,url:draft.distributions[0].url,platform:'web' as const,id:'web'}],order:0,enabled:true,name:'PDV ACS',id:'pdv'};
 expect(productPublicationState(draft,published)).toBe('Publicado');expect(productPublicationState({...draft,name:'Alterado'},published)).toBe('Alterações pendentes');expect(productPublicationState(draft)).toBe('Rascunho');
 const off={...draft,enabled:false};expect(productPublicationState(off,off)).toBe('Desativado');const next={...draft,startsAt:'2099-01-01T12:00:00Z'};expect(productPublicationState(next,next)).toBe('Agendado');
});
