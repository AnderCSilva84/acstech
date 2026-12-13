import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Home } from './Home';
import { CommercialBanner } from '../components/CommercialBanner';
import { decodePublicContent, fallbackPublicContent, publicCacheKey, usePublicSiteContent, type PublicAssets } from '../data/publicSiteContent';
import { projects } from '../data/projects';
import type { SiteBanner, SiteContent } from '../types/siteContent';
vi.mock('../data/projectStore',()=>({useProjects:()=>projects}));
const image='11111111-1111-4111-8111-111111111111',mobile='22222222-2222-4222-8222-222222222222';
const assets:PublicAssets={[image]:{contentType:'image/png',width:1200,height:360},[mobile]:{contentType:'image/png',width:750,height:900}};
const banner=(id='campaign',extra={}):SiteBanner=>({id,kind:'structured',title:'Campanha PÚBLICA',alt:'Arte pública de teste',description:'Descrição pública',enabled:true,order:0,durationMs:4000,transition:'fade',alignment:'left',fit:'cover',...extra});
const published=():SiteContent=>({...fallbackPublicContent(),banners:[banner('campaign',{desktopMediaId:image,mobileMediaId:mobile,destination:'https://example.invalid/promocao',buttonLabel:'Conhecer'})],products:[{id:'public-product',name:'Produto PÚBLICO',description:'Descrição do produto',logoMediaId:image,promoMediaId:mobile,commercialUrl:'https://example.invalid/app',buttonLabel:'Acessar',enabled:true,order:0,distributions:[{id:'web',platform:'web',url:'https://example.invalid/app',officialSource:'https://example.invalid/'}]}]});
let content:SiteContent,unavailable:boolean,fetchMock:ReturnType<typeof vi.fn>;
beforeEach(()=>{sessionStorage.clear();content=published();unavailable=false;fetchMock=vi.fn(async()=>{const used=new Set([...content.banners.flatMap(b=>[b.desktopMediaId,b.mobileMediaId,b.posterMediaId]),...content.products.flatMap(p=>[p.logoMediaId,p.promoMediaId])]);return unavailable?new Response('{}',{status:503}):new Response(JSON.stringify({content,assets:Object.fromEntries(Object.entries(assets).filter(([id])=>used.has(id)))}),{headers:{etag:'"public"','x-site-server-time':new Date().toISOString()}});});vi.stubGlobal('fetch',fetchMock);});
afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals();sessionStorage.clear();});
it('exibe logo e imagem promocional publicados na Home e na central sem usar midias privadas',async()=>{
 content.products[0].promoMediaId=mobile;render(<MemoryRouter><Home/></MemoryRouter>);await screen.findByRole('heading',{name:'Campanha PÚBLICA'});
 const center=screen.getByRole('region',{name:/Soluções ACS/});expect(within(center).getByRole('img',{name:'Logomarca de Produto PÚBLICO'})).toHaveAttribute('src','/api/site-media/'+image);expect(within(center).getByRole('img',{name:'Imagem promocional de Produto PÚBLICO'})).toHaveAttribute('src','/api/site-media/'+mobile);
 expect(document.querySelector('[src*="/site-admin/"]')).toBeNull();
});
it('renderiza a sequência da Home, banner antes da apresentação, cases e identidade individual',async()=>{
 const view=render(<MemoryRouter><Home/></MemoryRouter>);await screen.findByRole('heading',{name:'Campanha PÚBLICA'});
 const actual=[...view.container.querySelectorAll('[data-home-section]')].map(node=>node.getAttribute('data-home-section'));expect(actual).toEqual(['institutional','solutions','featured','portfolio','downloads','methodology','about','faq','contact']);
 const commercial=screen.getByRole('region',{name:'Campanhas comerciais'});const hero=screen.getByRole('heading',{level:1});expect(commercial.compareDocumentPosition(hero)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(within(screen.getByRole('region',{name:'Soluções em destaque'})).getByRole('img',{name:'Logomarca de Produto PÚBLICO'})).toHaveAttribute('src','/api/site-media/'+image);
 expect(screen.getByRole('link',{name:/Família na Trip/})).toHaveAttribute('href','/projetos/familia-na-trip');expect(screen.getByRole('link',{name:/Dashboard Hospitalar/})).toHaveAttribute('href','/projetos/dashboard-hospitalar');
 expect(view.container.querySelector('img[src="/acs-informatica-logo.png"]')).toBeNull();expect(view.container.querySelector('[src*="/site-admin/"]')).toBeNull();
 expect(fetchMock).toHaveBeenCalledWith('/api/site-content',expect.objectContaining({credentials:'omit',cache:'no-store'}));
});
it('aplica visibilidade e ordenação sem remover apresentação e contato',async()=>{
 content.sections=content.sections.filter(section=>!['solutions','faq'].includes(section.id));content.sections.find(section=>section.id==='downloads')!.order=1;content.sections.find(section=>section.id==='featured')!.order=8;
 const view=render(<MemoryRouter><Home/></MemoryRouter>);await screen.findByRole('heading',{name:'Campanha PÚBLICA'});
 const actual=[...view.container.querySelectorAll('[data-home-section]')].map(node=>node.getAttribute('data-home-section'));expect(actual[0]).toBe('institutional');expect(actual.at(-1)).toBe('contact');expect(actual).not.toContain('solutions');expect(actual).not.toContain('faq');expect(actual.indexOf('downloads')).toBeLessThan(actual.indexOf('featured'));
});
it('oferece navegação utilizável sem campanhas/produtos e não usa o catálogo estático como publicação',async()=>{
 content=fallbackPublicContent();render(<MemoryRouter><Home/></MemoryRouter>);await waitFor(()=>expect(fetchMock).toHaveBeenCalled());expect(screen.getByRole('heading',{level:1})).toBeInTheDocument();expect(screen.queryByRole('region',{name:'Campanhas comerciais'})).toBeNull();expect(screen.getByText('Nenhuma distribuição oficial disponível no momento.')).toBeInTheDocument();expect(screen.queryByRole('link',{name:'Acessar PDV ACS'})).toBeNull();
});
it('exibe arte completa com fonte mobile, controles e pausa sem carregar banners ocultos',()=>{
 render(<CommercialBanner banners={[banner('art',{kind:'art',desktopMediaId:image,mobileMediaId:mobile,title:'Arte completa'}),banner('next',{title:'Próxima campanha'})]} assets={assets}/>);
 expect(screen.getByRole('img',{name:'Arte pública de teste'})).toHaveAttribute('src','/api/site-media/'+image);expect(document.querySelector('source')).toHaveAttribute('srcset','/api/site-media/'+mobile);
 expect(screen.queryByText('Próxima campanha')).toBeNull();fireEvent.click(screen.getByRole('button',{name:'Próximo banner'}));expect(screen.getByRole('heading',{name:'Próxima campanha'})).toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Pausar banners'}));expect(screen.getByRole('button',{name:'Reproduzir banners'})).toBeInTheDocument();
});
it('respeita a duração individual e movimento reduzido também para GIF',async()=>{
 vi.useFakeTimers();render(<CommercialBanner banners={[banner('one',{durationMs:3000}),banner('two',{durationMs:7000,title:'Segunda'})]} assets={{}}/>);act(()=>vi.advanceTimersByTime(3000));expect(screen.getByRole('heading',{name:'Segunda'})).toBeInTheDocument();act(()=>vi.advanceTimersByTime(6500));expect(screen.getByRole('heading',{name:'Segunda'})).toBeInTheDocument();cleanup();vi.useRealTimers();
 vi.stubGlobal('matchMedia',()=>({matches:true}));render(<CommercialBanner banners={[banner('gif',{desktopMediaId:image})]} assets={{[image]:{contentType:'image/gif',width:1,height:1}}}/>);expect(document.querySelector('img')).toBeNull();expect(screen.getByText('Imagem animada pausada')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Banners: movimento reduzido'})).toBeDisabled();
});
it('preserva última configuração pública em falha, mas remove campanhas expiradas sem rede',async()=>{
 vi.useFakeTimers();vi.setSystemTime('2027-01-01T12:00:00Z');content.banners[0].endsAt='2027-01-01T12:00:05Z';
 const view=renderHook(()=>usePublicSiteContent());await act(async()=>{await Promise.resolve();await Promise.resolve();});expect(view.result.current.content.banners).toHaveLength(1);
 unavailable=true;act(()=>window.dispatchEvent(new Event('focus')));await act(async()=>{await Promise.resolve();await Promise.resolve();});expect(view.result.current.unavailable).toBe(true);expect(view.result.current.content.products).toHaveLength(1);
 await act(async()=>{await vi.advanceTimersByTimeAsync(5001);});expect(view.result.current.content.banners).toHaveLength(0);expect(view.result.current.content.products).toHaveLength(1);
 await act(async()=>{await vi.advanceTimersByTimeAsync(5*60*1000);});expect(view.result.current.content.products).toHaveLength(0);
});
it('revalida ETag, limpa a publicação após despublicação e aceita uma versão restaurada',async()=>{
 const view=renderHook(()=>usePublicSiteContent());await waitFor(()=>expect(view.result.current.content.banners).toHaveLength(1));
 fetchMock.mockResolvedValueOnce(new Response(null,{status:304,headers:{etag:'"public"'}}));act(()=>window.dispatchEvent(new Event('focus')));await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(2));expect(fetchMock.mock.calls[1][1].headers).toEqual({'if-none-match':'"public"'});
 content=fallbackPublicContent();act(()=>window.dispatchEvent(new Event('focus')));await waitFor(()=>expect(view.result.current.content.banners).toHaveLength(0));
 content=published();content.banners[0].title='Versão RESTAURADA';act(()=>window.dispatchEvent(new Event('focus')));await waitFor(()=>expect(view.result.current.content.banners[0]?.title).toBe('Versão RESTAURADA'));
});
it('recusa DTO administrativo, mídias não referenciadas e URLs inseguras',()=>{
 expect(decodePublicContent({draft:published(),media:[]})).toBeNull();expect(decodePublicContent({content:published(),assets:{...assets,['33333333-3333-4333-8333-333333333333']:{contentType:'image/png',width:1,height:1}}})).toBeNull();
 const unsafe=published();unsafe.banners[0].destination='javascript:alert(1)';expect(decodePublicContent({content:unsafe,assets})).toBeNull();
});
it('recupera apenas cache público validado e mantém a página utilizável em erro inicial',async()=>{
 sessionStorage.setItem(publicCacheKey,JSON.stringify({content:published(),assets,etag:'"last"',validatedAt:Date.now(),serverOffset:0}));unavailable=true;
 const view=renderHook(()=>usePublicSiteContent());expect(view.result.current.content.products).toHaveLength(1);await waitFor(()=>expect(view.result.current.unavailable).toBe(true));view.unmount();sessionStorage.clear();
 const empty=renderHook(()=>usePublicSiteContent());await waitFor(()=>expect(empty.result.current.unavailable).toBe(true));expect(empty.result.current.content.banners).toHaveLength(0);expect(empty.result.current.content.sections).toHaveLength(9);
});
