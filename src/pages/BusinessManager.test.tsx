import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import BusinessManager from './BusinessManager';
import Admin from './Admin';
import type { BusinessData } from '../data/businessMetrics';
vi.mock('../data/projectStore',()=>({useProjects:()=>[],getProjects:()=>[],saveProjects:vi.fn()}));
let data:BusinessData,allowed:boolean,broken:boolean,fetchMock:ReturnType<typeof vi.fn>;
beforeEach(()=>{
 allowed=true;broken=false;data={clients:[{id:'a',name:'Aurora FICTÍCIA',phone:'85900000001',active:true,establishments:[{id:'e',name:'Loja Aurora',system:'PDV ACS',url:''}]},{id:'b',name:'Boreal FICTÍCIA',phone:'85900000002',active:true,establishments:[]}],charges:[{id:'q',clientId:'a',amount:10000,dueDate:'2026-01-01',description:'Mensalidade',status:'pending'}],payments:[],requests:[]};
 fetchMock=vi.fn(async(path:string,init:RequestInit={})=>{
  if(path==='/api/portal/contracts')return Response.json({revision:0,contracts:[],charges:[]});
  if(path==='/api/portal/admin-session'){allowed=init.method==='POST';return new Response('{}');}
  return new Response(JSON.stringify(allowed?data:{error:'Acesso negado'}),{status:broken?503:allowed?200:401});
 });vi.stubGlobal('fetch',fetchMock);
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('agrupa sistemas por cliente e permite buscar e recolher sem gravar registros',async()=>{
 data.clients[0].establishments.push({id:'e2',name:'Filial Centro',system:'No Bolso',url:''});
 render(<MemoryRouter><BusinessManager module="contracts"/></MemoryRouter>);await screen.findByText('Aurora FICTÍCIA');
 expect(document.querySelectorAll('.bm-contract-client')).toHaveLength(2);const card=document.querySelector('.bm-contract-client')!;
 expect(within(card as HTMLElement).getByText('2 vínculo(s) · 2 sistema(s) distinto(s) · 2 estabelecimento(s)')).toBeInTheDocument();expect(card).toHaveAttribute('open');
 await userEvent.click(within(card as HTMLElement).getByText('Aurora FICTÍCIA'));expect(card).not.toHaveAttribute('open');await userEvent.click(within(card as HTMLElement).getByText('Aurora FICTÍCIA'));expect(card).toHaveAttribute('open');
 expect(within(card as HTMLElement).getByRole('link',{name:'Gerenciar cliente e sistemas'})).toHaveAttribute('href','/admin/clientes?cliente=a');
 const search=screen.getByLabelText('Buscar cliente, estabelecimento ou sistema');for(const term of ['Aurora','Filial Centro','No Bolso']){await userEvent.clear(search);await userEvent.type(search,term);expect(document.querySelectorAll('.bm-contract-client')).toHaveLength(1);expect(screen.queryByText('Boreal FICTÍCIA')).not.toBeInTheDocument();}
 expect(fetchMock.mock.calls.every(([,init])=>!init.method)).toBe(true);
});
it('abre o dashboard após autenticação e mantém projetos como módulo interno',async()=>{
 allowed=false;render(<MemoryRouter><Admin/></MemoryRouter>);await userEvent.type(await screen.findByLabelText('PIN administrativo'),'654321');await userEvent.click(screen.getByRole('button',{name:/Entrar/}));
 expect(await screen.findByRole('heading',{name:'Visão geral'})).toBeInTheDocument();await screen.findByText('Aurora FICTÍCIA');expect(screen.queryByRole('heading',{name:'Projetos'})).not.toBeInTheDocument();expect(within(screen.getByRole('navigation',{name:'Central administrativa'})).getByRole('link',{name:'Projetos'})).toHaveAttribute('href','/admin/projetos');
 await userEvent.click(screen.getByRole('button',{name:'Sair do escritório'}));expect(await screen.findByLabelText('PIN administrativo')).toBeInTheDocument();expect(screen.queryByText('Aurora FICTÍCIA')).not.toBeInTheDocument();
});
it('preserva o editor de projetos na rota interna e exige a mesma autenticação',async()=>{
 const view=render(<MemoryRouter><Admin projectsOnly/></MemoryRouter>);expect(await screen.findByRole('heading',{name:'Projetos'})).toBeInTheDocument();view.unmount();allowed=false;render(<MemoryRouter><Admin projectsOnly/></MemoryRouter>);expect(await screen.findByLabelText('PIN administrativo')).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Novo projeto'})).not.toBeInTheDocument();
});
it('filtra carteira e período e abre a ficha existente sem duplicar cadastro',async()=>{
 render(<MemoryRouter><BusinessManager module="clients"/></MemoryRouter>);await screen.findByText('Aurora FICTÍCIA');
 fireEvent.change(screen.getByLabelText('Período financeiro'),{target:{value:'2026-01'}});expect(screen.getByText('R$ 100,00')).toBeInTheDocument();
 await userEvent.selectOptions(screen.getByLabelText('Situação'),'late');expect(screen.queryByText('Boreal FICTÍCIA')).not.toBeInTheDocument();expect(screen.getByRole('link',{name:'Ver detalhes'})).toHaveAttribute('href','/admin/clientes?cliente=a');
 await userEvent.type(screen.getByLabelText('Buscar cliente'),'inexistente');expect(screen.getByText('Nenhum cliente encontrado.')).toBeInTheDocument();expect(fetchMock.mock.calls.every(([,init])=>!init.method)).toBe(true);
});
it('navega entre módulos e declara lacunas sem simular funcionalidades',async()=>{
 render(<MemoryRouter><Routes><Route path="/" element={<BusinessManager/>}/><Route path="/admin/contratos" element={<BusinessManager module="contracts"/>}/><Route path="/admin/configuracoes" element={<BusinessManager module="settings"/>}/></Routes></MemoryRouter>);await screen.findByText('Aurora FICTÍCIA');await userEvent.click(screen.getByRole('link',{name:'Contratos e sistemas'}));expect(await screen.findByRole('heading',{name:'Sistemas vinculados'})).toBeInTheDocument();expect(screen.getByText(/Novos contratos são cadastrados explicitamente/)).toBeInTheDocument();await userEvent.click(screen.getByRole('link',{name:'Configurações'}));expect(await screen.findByRole('heading',{name:'Configurações e acesso'})).toBeInTheDocument();
});
it('trata carregamento, falha, retry e carteira vazia sem exibir indicadores inventados',async()=>{
 broken=true;const view=render(<MemoryRouter><BusinessManager/></MemoryRouter>);expect(screen.getByRole('status')).toHaveTextContent('Carregando escritório');expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar');expect(screen.queryByText('Receita prevista')).not.toBeInTheDocument();broken=false;data={clients:[],charges:[],payments:[],requests:[]};await userEvent.click(screen.getByRole('button',{name:'Tentar novamente'}));expect(await screen.findByText('Nenhum cliente encontrado.')).toBeInTheDocument();expect(screen.getByText('Não disponível')).toBeInTheDocument();view.unmount();
});
it('remove informações ao perder autorização durante atualização',async()=>{
 render(<MemoryRouter><Admin/></MemoryRouter>);await screen.findByText('Aurora FICTÍCIA');allowed=false;fireEvent.focus(window);await screen.findByLabelText('PIN administrativo');expect(screen.queryByText('Aurora FICTÍCIA')).not.toBeInTheDocument();await waitFor(()=>expect(fetchMock).toHaveBeenCalledWith('/api/portal/admin',expect.objectContaining({credentials:'same-origin',cache:'no-store'})));
});
it('expõe os oito módulos, preserva o gerenciamento homologado e não grava dados financeiros',async()=>{
 render(<MemoryRouter><BusinessManager/></MemoryRouter>);await screen.findByText('Aurora FICTÍCIA');const nav=screen.getByRole('navigation',{name:'Central administrativa'});
 expect(within(nav).getAllByRole('link')).toHaveLength(8);
 for(const [label,path] of [['Visão geral','/admin'],['Clientes','/admin/carteira'],['Contratos e sistemas','/admin/contratos'],['Financeiro','/admin/financeiro'],['Atendimento','/admin/atendimento'],['Projetos','/admin/projetos'],['Gerenciamento do site','/admin/site'],['Configurações','/admin/configuracoes']])expect(within(nav).getByRole('link',{name:label})).toHaveAttribute('href',path);
 expect(fetchMock.mock.calls.every(([path,init])=>['/api/portal/admin','/api/portal/contracts'].includes(path)&&!init.method)).toBe(true);expect(localStorage.getItem('business-finance')).toBeNull();
});
it('informa falha na verificação inicial e falha de conexão no login sem liberar indicadores',async()=>{
 broken=true;render(<MemoryRouter><Admin/></MemoryRouter>);expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível verificar a sessão');expect(screen.queryByText('Receita prevista')).not.toBeInTheDocument();
 expect(screen.queryByLabelText('PIN administrativo')).toBeNull();broken=false;allowed=false;await userEvent.click(screen.getByRole('button',{name:'Verificar sessão novamente'}));await userEvent.type(await screen.findByLabelText('PIN administrativo'),'654321');fetchMock.mockRejectedValueOnce(Error('Offline'));await userEvent.click(screen.getByRole('button',{name:/Entrar/}));expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conectar ao escritório');expect(screen.queryByText('Aurora FICTÍCIA')).not.toBeInTheDocument();
});
