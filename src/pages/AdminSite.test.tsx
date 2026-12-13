import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import AdminSite from './AdminSite';
import Admin from './Admin';
import { Home } from './Home';
import { projects } from '../data/projects';
import { sectionIds, type SiteBanner, type SiteContent } from '../types/siteContent';
import type { SiteAdminState } from '../data/siteAdminApi';
import { fromFortaleza, toFortaleza } from '../components/site-management/siteEditorHelpers';

vi.mock('../data/projectStore',()=>({useProjects:()=>projects,getProjects:()=>projects,saveProjects:vi.fn()}));
let state:SiteAdminState,revision:number,unauthorized:boolean,forceConflict:boolean,mediaCounter:number;
let fetchMock:ReturnType<typeof vi.fn>;
const initialContent=():SiteContent=>({schemaVersion:1,banners:[],products:[],sections:sectionIds.map((id,order)=>({id,order,visible:true})),settings:{defaultDurationMs:6500,defaultTransition:'fade'}});
const banner=(id:string,title:string,order:number):SiteBanner=>({id,title,order,enabled:true,kind:'structured',alt:title,durationMs:6500,transition:'fade',alignment:'left',fit:'cover'});
function setup(){return render(<MemoryRouter initialEntries={['/admin/site']}><Routes><Route path="/admin/site" element={<AdminSite/>}/><Route path="/admin" element={<p>Painel existente</p>}/><Route path="/admin/clientes" element={<p>Escritório existente</p>}/></Routes></MemoryRouter>);}
async function module(name:string){await userEvent.click(within(screen.getByRole('navigation',{name:'Módulos do gerenciamento'})).getByRole('button',{name}));}
beforeEach(()=>{
 sessionStorage.clear();revision=1;unauthorized=false;forceConflict=false;mediaCounter=0;
 state={draft:initialContent(),draftRevision:'draft-1',media:[],releases:[],active:null,hasDraftChanges:true};
 vi.stubGlobal('confirm',vi.fn(()=>true));
 fetchMock=vi.fn(async(input:string,init:RequestInit={})=>{
  const url=new URL(input,'http://localhost'),path=url.pathname,method=init.method||'GET';
  const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json',etag:`"v${revision}"`}});
  if(path==='/api/portal/admin')return json({},unauthorized?401:200);
  if(path==='/api/site-content')return json({content:{...initialContent(),banners:(state.publishedBanners||[]).filter(b=>b.enabled&&(!b.startsAt||Date.parse(b.startsAt)<=Date.now())&&(!b.endsAt||Date.parse(b.endsAt)>Date.now()))},assets:{}});
  if(path==='/api/site-admin/content'&&method==='GET')return json(state,unauthorized?401:200);
  if(unauthorized)return json({error:'Acesso negado'},401);
  const headers=Object.fromEntries(new Headers(init.headers));
  if(method!=='GET'&&(forceConflict||headers?.['if-match']!==`"v${revision}"`))return json({error:'Conteúdo alterado por outra operação. Recarregue.'},409);
  if(path==='/api/site-admin/content'&&method==='PUT'){state.draft=JSON.parse(init.body as string).content;state.draftRevision=`draft-${++revision}`;state.hasDraftChanges=true;return json({saved:true});}
  if(path==='/api/site-admin/media'&&method==='POST'){
   const media={id:`00000000-0000-4000-8000-${String(++mediaCounter).padStart(12,'0')}`,contentType:'image/png',bytes:70,width:1,height:1,sha256:'a'.repeat(64),createdAt:'2026-12-12T12:00:00Z',purpose:headers?.['x-media-purpose'] as 'logo'|'banner'};
   revision++;state.media.push(media);return json({media},201);
  }
  if(path==='/api/site-admin/preview')return json({content:state.draft});
  if(path==='/api/site-admin/campaign'){
   const {bannerId,action}=JSON.parse(init.body as string),selected=state.draft.banners.find(b=>b.id===bannerId)!;
   const changed={...selected,enabled:action!=='deactivate',...(action==='publish'?{startsAt:undefined}:{})};
   state.draft.banners=state.draft.banners.map(b=>b.id===bannerId?changed:b);
   state.publishedBanners=[...(state.publishedBanners||[]).filter(b=>b.id!==bannerId),structuredClone(changed)];
   const id=`release-${++revision}`;state.active=id;state.releases.push({id,createdAt:new Date().toISOString(),mediaIds:[]});return json({published:id},201);
  }
  if(path==='/api/site-admin/products'){const id=`release-${++revision}`;state.active=id;state.publishedProducts=structuredClone(state.draft.products);state.hasDraftChanges=false;state.releases.push({id,createdAt:new Date().toISOString(),mediaIds:state.draft.products.flatMap(p=>[p.logoMediaId,p.promoMediaId]).filter((id):id is string=>!!id)});return json({published:id},201);}
  if(path==='/api/site-admin/publish'){const id=`release-${++revision}`;state.active=id;state.hasDraftChanges=false;state.releases.push({id,createdAt:'2026-12-12T12:00:00Z',mediaIds:[]});return json({published:id},201);}
  if(path==='/api/site-admin/unpublish'){revision++;state.active=null;state.hasDraftChanges=true;return json({unpublished:true});}
  if(path==='/api/site-admin/rollback'){revision++;state.active=JSON.parse(init.body as string).releaseId;state.hasDraftChanges=true;return json({restored:state.active});}
  return json({error:'Endpoint não esperado no teste'},404);
 });vi.stubGlobal('fetch',fetchMock);
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();sessionStorage.clear();});
it('salva imagens de aplicativos, permite previa e publica downloads com estado claro apos recarregar',async()=>{
 const view=setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Produtos e aplicativos');await userEvent.click(screen.getByRole('button',{name:'Novo produto'}));
 fireEvent.change(screen.getByLabelText('Nome comercial do produto'),{target:{value:'PDV ACS'}});await userEvent.click(screen.getByLabelText('Ativação no conteúdo publicado'));
 await userEvent.upload(screen.getByLabelText('Enviar Logomarca do produto'),new File(['png'],'logo.png',{type:'image/png'}));await screen.findByText(/Imagem enviada/);
 await userEvent.upload(screen.getByLabelText('Enviar Imagem promocional'),new File(['png'],'promo.png',{type:'image/png'}));await waitFor(()=>expect(state.media).toHaveLength(2));
 expect(screen.getByRole('button',{name:'Publicar produtos e downloads'})).toBeDisabled();await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText(/Rascunho salvo com sucesso/);
 expect(state.draft.products[0]).toMatchObject({logoMediaId:state.media[0].id,promoMediaId:state.media[1].id,enabled:true});
 await userEvent.click(screen.getByRole('button',{name:'Pré-visualizar rascunho'}));const dialog=await screen.findByRole('dialog');expect(within(dialog).getByRole('img',{name:'Logomarca de PDV ACS'})).toHaveAttribute('src','/api/site-admin/media/'+state.media[0].id);await userEvent.click(screen.getByRole('button',{name:'Fechar prévia'}));
 await module('Central de downloads');expect(screen.getByLabelText('Enviar Logomarca do produto')).toBeInTheDocument();await userEvent.click(screen.getByRole('button',{name:'Publicar produtos e downloads'}));await screen.findByText(/Produtos e downloads publicados com sucesso/);
 expect(screen.getByText(/Publicado · 0 distribuições/)).toBeInTheDocument();expect(screen.getByRole('link',{name:'Ver no site'})).toHaveAttribute('href','/#downloads');
 view.unmount();setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Produtos e aplicativos');await userEvent.click(screen.getByRole('button',{name:'Editar produto PDV ACS'}));expect(screen.getByLabelText('Nome comercial do produto')).toHaveValue('PDV ACS');expect(screen.getByRole('img',{name:'Prévia: Logomarca do produto'})).toHaveAttribute('src','/api/site-admin/media/'+state.media[0].id);
});

it('usa o acesso existente sem criar outro formulário de login',async()=>{
 unauthorized=true;setup();expect(await screen.findByRole('heading',{name:'Acesso administrativo necessário'})).toBeInTheDocument();
 expect(screen.queryByLabelText(/PIN/)).not.toBeInTheDocument();expect(screen.getByRole('link',{name:'Entrar pelo painel existente'})).toHaveAttribute('href','/admin?returnTo=%2Fadmin%2Fsite');
});
it('completa criar, salvar, visualizar, publicar, conferir na Home, editar e desativar',async()=>{
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Nova campanha'}));
 fireEvent.change(screen.getByLabelText('Título da campanha'),{target:{value:'Campanha ciclo completo'}});
 expect(screen.getByRole('button',{name:'Publicar agora'})).toBeDisabled();
 await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText(/Rascunho salvo com sucesso/);
 await userEvent.click(screen.getByRole('button',{name:'Visualizar prévia'}));const preview=await screen.findByRole('dialog');expect(within(preview).getByText('Campanha ciclo completo')).toBeInTheDocument();
 await userEvent.click(within(preview).getByRole('button',{name:'Fechar prévia'}));
 const home=render(<MemoryRouter><Home/></MemoryRouter>);await waitFor(()=>expect(fetchMock.mock.calls.some(([url])=>url==='/api/site-content')).toBe(true));expect(screen.queryByRole('heading',{name:'Campanha ciclo completo'})).not.toBeInTheDocument();
 await userEvent.click(screen.getByRole('button',{name:'Publicar agora'}));await screen.findByText(/Campanha publicada com sucesso/);fireEvent.focus(window);
 expect(await screen.findByRole('heading',{name:'Campanha ciclo completo'})).toBeInTheDocument();expect(screen.getByRole('link',{name:'Ver no site'})).toHaveAttribute('href',expect.stringContaining('campanha='));
 fireEvent.change(screen.getByLabelText('Título da campanha'),{target:{value:'Campanha revisada'}});
 await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText(/Rascunho salvo com sucesso/);expect(screen.getByRole('heading',{name:'Campanha ciclo completo'})).toBeInTheDocument();
 await userEvent.click(screen.getByRole('button',{name:'Publicar agora'}));await screen.findByText(/Campanha publicada com sucesso/);fireEvent.focus(window);expect(await screen.findByRole('heading',{name:'Campanha revisada'})).toBeInTheDocument();
 await userEvent.click(screen.getByRole('button',{name:'Desativar'}));await screen.findByText('Campanha desativada com sucesso.');fireEvent.focus(window);await waitFor(()=>expect(screen.queryByRole('heading',{name:'Campanha revisada'})).not.toBeInTheDocument());
 expect(screen.queryByRole('link',{name:'Ver no site'})).not.toBeInTheDocument();home.unmount();
},10000);
it('impede salvamento duplicado e não informa sucesso antes da persistência ou após falha',async()=>{
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Nova campanha'}));
 let finish!:(response:Response)=>void;fetchMock.mockImplementationOnce(()=>new Promise<Response>(resolve=>{finish=resolve;}));
 const form=document.getElementById('site-content-editor')!;fireEvent.submit(form);fireEvent.submit(form);
 expect(fetchMock.mock.calls.filter(([,init])=>init?.method==='PUT')).toHaveLength(1);expect(screen.getByRole('button',{name:'Salvar rascunho'})).toBeDisabled();expect(screen.queryByText(/Rascunho salvo com sucesso/)).not.toBeInTheDocument();
 finish(new Response(JSON.stringify({error:'Falha de persistência simulada.'}),{status:503}));expect(await screen.findByRole('alert')).toHaveTextContent('Falha de persistência simulada.');expect(screen.queryByText(/Rascunho salvo com sucesso/)).not.toBeInTheDocument();expect(screen.getByLabelText('Título da campanha')).toHaveValue('Nova campanha');
});
it('agenda no fuso de Fortaleza, distingue o estado agendado e permite antecipar a publicação',async()=>{
 state.draft.banners=[banner('future','Campanha futura',0)];setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Editar campanha Campanha futura'}));
 fireEvent.change(screen.getByLabelText('Início (Fortaleza, UTC−03:00)'),{target:{value:'2099-01-10T09:30'}});
 await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText(/Rascunho salvo com sucesso/);
 await userEvent.click(screen.getByRole('button',{name:'Agendar publicação'}));await screen.findByText(/Campanha agendada com sucesso/);expect(state.publishedBanners![0].startsAt).toBe('2099-01-10T12:30:00.000Z');expect(screen.getAllByText('Agendada').length).toBeGreaterThan(0);expect(screen.queryByRole('link',{name:'Ver no site'})).not.toBeInTheDocument();
 await userEvent.click(screen.getByRole('button',{name:'Publicar agora'}));await screen.findByText(/Campanha publicada com sucesso/);expect(state.publishedBanners![0].startsAt).toBeUndefined();expect(screen.getAllByText('Publicada').length).toBeGreaterThan(0);
});
it('integra o retorno seguro do painel existente para a nova central',async()=>{
 render(<MemoryRouter initialEntries={['/admin?returnTo=%2Fadmin%2Fsite']}><Routes><Route path="/admin" element={<Admin/>}/><Route path="/admin/site" element={<p>Central autenticada</p>}/></Routes></MemoryRouter>);
 expect(await screen.findByText('Central autenticada')).toBeInTheDocument();
});
it('cadastra campanha, agenda em Fortaleza, salva e persiste após recarregar',async()=>{
 const view=setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Nova campanha'}));
 await userEvent.clear(screen.getByLabelText('Título da campanha'));await userEvent.type(screen.getByLabelText('Título da campanha'),'Campanha de teste');
 fireEvent.change(screen.getByLabelText('Início (Fortaleza, UTC−03:00)'),{target:{value:'2027-01-10T09:30'}});
 expect(screen.getByRole('button',{name:'Pré-visualizar rascunho'})).toBeDisabled();
 await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText('Rascunho salvo com sucesso. Para exibir uma campanha na Home, use Publicar agora ou Agendar publicação.');
 expect(state.draft.banners[0].startsAt).toBe('2027-01-10T12:30:00.000Z');expect(state.active).toBeNull();
 view.unmount();setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Editar campanha Campanha de teste'}));
 expect(screen.getByLabelText('Título da campanha')).toHaveValue('Campanha de teste');expect(screen.getByLabelText('Início (Fortaleza, UTC−03:00)')).toHaveValue('2027-01-10T09:30');
});
it('envia e substitui imagens privadas sem usar o hash da imagem como ETag do catálogo',async()=>{
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Nova campanha'}));
 const file=new File([new Uint8Array([137,80,78,71])],'arte.png',{type:'image/png'});
 await userEvent.upload(screen.getByLabelText('Enviar Arte desktop'),file);await screen.findByText(/Imagem enviada à biblioteca privada/);
 expect(screen.getByAltText('Prévia: Arte desktop')).toHaveAttribute('src','/api/site-admin/media/00000000-0000-4000-8000-000000000001');
 await userEvent.upload(screen.getByLabelText('Enviar Arte desktop'),file);await waitFor(()=>expect(screen.getByAltText('Prévia: Arte desktop')).toHaveAttribute('src','/api/site-admin/media/00000000-0000-4000-8000-000000000002'));
 await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText('Rascunho salvo com sucesso. Para exibir uma campanha na Home, use Publicar agora ou Agendar publicação.');
 expect(state.draft.banners[0].desktopMediaId).toBe('00000000-0000-4000-8000-000000000002');
 const calls=fetchMock.mock.calls.filter(([url])=>url==='/api/site-admin/media');expect(calls).toHaveLength(2);expect(calls[0][1].body).toBe(file);expect(state.media).toHaveLength(2);
});
it('gerencia produtos, logomarca neutra e links sem duplicar o portfólio',async()=>{
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Produtos e aplicativos');await userEvent.click(screen.getByRole('button',{name:'Novo produto'}));
 expect(within(screen.getByLabelText('Prévia da identidade do produto')).getByText('Sem logomarca oficial')).toBeInTheDocument();
 await userEvent.clear(screen.getByLabelText('Nome comercial do produto'));await userEvent.type(screen.getByLabelText('Nome comercial do produto'),'Produto fictício');
 await userEvent.type(screen.getByLabelText('Texto do botão do produto'),'Conhecer');await userEvent.selectOptions(screen.getByLabelText('Referência ao portfólio'),'artran');
 const logo=new File([new Uint8Array([1,2,3])],'logo.png',{type:'image/png'});await userEvent.upload(screen.getByLabelText('Enviar Logomarca do produto'),logo);await screen.findByText(/Imagem enviada à biblioteca privada/);
 expect(within(screen.getByLabelText('Prévia da identidade do produto')).getByRole('img')).toHaveAttribute('src','/api/site-admin/media/00000000-0000-4000-8000-000000000001');
 await userEvent.click(screen.getByRole('button',{name:'Adicionar plataforma ou link'}));await userEvent.type(screen.getByLabelText('Endereço oficial de acesso ou download'),'https://example.invalid/app');await userEvent.type(screen.getByLabelText('Página de origem oficial'),'https://example.invalid/');
 await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText(/Rascunho salvo com sucesso/);
 expect(state.draft.products[0]).toMatchObject({name:'Produto fictício',projectRef:'artran',buttonLabel:'Conhecer',logoMediaId:'00000000-0000-4000-8000-000000000001'});
 await module('Central de downloads');expect(await screen.findByText(/Upload de executáveis\/APKs é pendência específica/)).toBeInTheDocument();expect(state.draft.products).toHaveLength(1);
});
it('ordena por botões e arrastar, duplica desativado e confirma exclusão',async()=>{
 state.draft.banners=[banner('first','Primeira',0),banner('second','Segunda',1)];setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');
 await userEvent.click(screen.getByRole('button',{name:'Mover Primeira para baixo'}));await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));await screen.findByText('Rascunho salvo com sucesso. Para exibir uma campanha na Home, use Publicar agora ou Agendar publicação.');expect(state.draft.banners.find(b=>b.id==='first')!.order).toBe(1);
 const target=screen.getByRole('button',{name:'Editar campanha Primeira'}).closest('article')!;fireEvent.drop(target,{dataTransfer:{getData:()=> 'banners:second'}});
 const firstRow=screen.getByRole('button',{name:'Editar campanha Primeira'}).closest('article')!;await userEvent.click(within(firstRow).getByRole('button',{name:'Duplicar'}));
 expect(screen.getByLabelText('Título da campanha')).toHaveValue('Primeira (cópia)');expect(screen.getByRole('region',{name:'Publicação da campanha'})).toHaveTextContent('Rascunho');
 await userEvent.click(screen.getByRole('button',{name:'Excluir campanha Primeira (cópia)'}));expect(window.confirm).toHaveBeenCalled();expect(screen.queryByRole('button',{name:'Editar campanha Primeira (cópia)'})).not.toBeInTheDocument();
});
it('mantém seções obrigatórias e restaura o padrão sem alterar a Home',async()=>{
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Seções do site');
 expect(screen.getByRole('checkbox',{name:/Apresentação institucional/})).toBeDisabled();expect(screen.getByRole('checkbox',{name:/Contato/})).toBeDisabled();
 await userEvent.click(screen.getByRole('checkbox',{name:'Nossas soluções'}));await userEvent.click(screen.getByRole('button',{name:'Restaurar configuração padrão'}));expect(screen.getByRole('checkbox',{name:'Nossas soluções'})).toBeChecked();
});
it('preserva o formulário em conflito e recupera alterações não salvas',async()=>{
 const view=setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Nova campanha'}));
 forceConflict=true;await userEvent.click(screen.getByRole('button',{name:'Salvar rascunho'}));expect(await screen.findByRole('heading',{name:'Conflito de versão'})).toBeInTheDocument();expect(screen.getByLabelText('Título da campanha')).toHaveValue('Nova campanha');
 expect(screen.getByRole('button',{name:'Salvar rascunho'})).toBeDisabled();view.unmount();forceConflict=false;setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});expect(await screen.findByText('Há uma recuperação local de alterações não salvas nesta sessão.')).toBeInTheDocument();
 await userEvent.click(screen.getByRole('button',{name:'Restaurar alterações locais'}));await module('Banners e campanhas');expect(screen.getByRole('button',{name:'Editar campanha Nova campanha'})).toBeInTheDocument();
});
it('distingue prévia autenticada, publicação, despublicação e rollback',async()=>{
 state.draft.banners=[banner('first','Campanha salva',0)];state.releases=[{id:'old-release',createdAt:'2026-11-01T12:00:00Z',mediaIds:[]}];state.active='old-release';
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await userEvent.click(screen.getByRole('button',{name:'Pré-visualizar rascunho'}));
 const dialog=await screen.findByRole('dialog',{name:'Pré-visualização autenticada'});expect(within(dialog).getByText('Campanha salva')).toBeInTheDocument();expect(fetchMock).toHaveBeenCalledWith('/api/site-admin/preview?includeInactive=true',expect.objectContaining({credentials:'same-origin'}));
 await userEvent.click(within(dialog).getByRole('button',{name:'Fechar prévia'}));await module('Publicação e histórico');await userEvent.click(screen.getByRole('button',{name:'Publicar rascunho salvo'}));await screen.findByText('Conteúdo publicado com sucesso. As alterações já podem ser conferidas na Home.');expect(state.active).not.toBe('old-release');
 await userEvent.click(within(screen.getByText('old-release').closest('li')!).getByRole('button',{name:'Restaurar versão'}));await screen.findByText('Versão restaurada na publicação. Rascunho preservado.');expect(state.active).toBe('old-release');
 await userEvent.click(screen.getByRole('button',{name:'Despublicar conteúdo'}));await screen.findByText('Conteúdo despublicado. Histórico preservado.');expect(state.active).toBeNull();expect(state.draft.banners).toHaveLength(1);
});
it('converte agendamento de Fortaleza sem depender do fuso do navegador',()=>{
 expect(fromFortaleza('2027-02-10T08:15')).toBe('2027-02-10T11:15:00.000Z');expect(toFortaleza('2027-02-10T11:15:00.000Z')).toBe('2027-02-10T08:15');
});
it('pede confirmação ao sair e mantém recuperação das alterações locais',async()=>{
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Banners e campanhas');await userEvent.click(screen.getByRole('button',{name:'Nova campanha'}));
 vi.mocked(window.confirm).mockReturnValue(false);await userEvent.click(screen.getByRole('link',{name:'Painel de projetos'}));expect(window.confirm).toHaveBeenCalled();expect(screen.getByRole('heading',{name:'Gerenciamento do Site'})).toBeInTheDocument();
 const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);expect(event.defaultPrevented).toBe(true);expect(sessionStorage.getItem('acs-site-admin-unsaved-v1')).toContain('Nova campanha');
});
it('aplica o limite de logomarca e exibe falhas de upload sem simular sucesso',async()=>{
 setup();await screen.findByRole('heading',{name:'Gerenciamento do Site'});await module('Produtos e aplicativos');await userEvent.click(screen.getByRole('button',{name:'Novo produto'}));
 const oversized=new File([new Uint8Array(256*1024+1)],'grande.png',{type:'image/png'});await userEvent.upload(screen.getByLabelText('Enviar Logomarca do produto'),oversized);expect(await screen.findByRole('alert')).toHaveTextContent('256 KiB');expect(fetchMock.mock.calls.filter(([url])=>url==='/api/site-admin/media')).toHaveLength(0);
 fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({error:'WebP animado não habilitado.'}),{status:422}));await userEvent.upload(screen.getByLabelText('Enviar Logomarca do produto'),new File([new Uint8Array(20)],'animado.webp',{type:'image/webp'}));expect(await screen.findByRole('alert')).toHaveTextContent('WebP animado não habilitado.');expect(state.media).toHaveLength(0);
});
