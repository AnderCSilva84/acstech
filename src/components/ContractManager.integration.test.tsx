import {cleanup,render,screen,waitFor,within,fireEvent} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
import {afterEach,expect,it,vi} from 'vitest';
import Admin from '../pages/Admin';
import {planContract,type ContractCommand,type ContractLedger} from '../data/contractModel';
import {createContractLedger} from '../../scripts/contract-ledger.mjs';
vi.mock('../data/projectStore',()=>({useProjects:()=>[],getProjects:()=>[],saveProjects:vi.fn()}));
vi.mock('../data/businessMetrics',async importOriginal=>({...await importOriginal<object>(),businessDay:()=> '2026-12-14'}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
async function setup(){
 const client={id:'a',name:'Aurora R1 FICTICIA',phone:'85900000001',active:true,establishments:[{id:'e',name:'Loja R1',system:'PDV ACS',url:''}]};
 const create:ContractCommand={operationId:crypto.randomUUID(),action:'create',clientId:'a',establishmentId:'e',system:'Contrato R1',amount:9000,startsAt:'2026-12-14',firstDue:'2027-01-10',mode:'fixed',count:3,effective:'2026-12-14',includeCurrent:false,reason:'Contrato de teste R1'};
 let disk:ContractLedger=planContract({schema:1,revision:0,records:{'clients/id-a':client},contracts:[],completed:{}},create,'2026-12-14').after;
 let token='1',authorized=false,fail=false;
 const storage={read:async()=>({state:structuredClone(disk),token}),compareAndSwap:async(expected:string,next:ContractLedger)=>{if(fail)throw Error('Persistência indisponível');if(expected!==token)throw Object.assign(Error('Conflito'),{status:409});disk=structuredClone(next);token=String(Number(token)+1);return token;}};
 const ledger=await createContractLedger({storage,records:new Map(),planContract,today:()=> '2026-12-14'});
 const fetchMock=vi.fn(async(path:string,init:RequestInit={})=>{
  if(path==='/api/portal/admin-session'){authorized=init.method==='POST';return Response.json({ok:true});}
  if(!authorized)return Response.json({error:'Sessão expirada'},{status:401});
  if(path==='/api/portal/contracts'){
   if(init.method==='POST')try{const b=JSON.parse(String(init.body));return Response.json(await(b.preview?ledger.preview(b.command):ledger.commit(b.command,b.revision)));}catch(e){return Response.json({error:(e as Error).message},{status:409});}
   const s=await ledger.read();return Response.json({revision:s.revision,contracts:s.contracts,charges:Object.entries(s.records).filter(([k])=>k.startsWith('charges/')).map(([,q])=>q),payments:[]});
  }
  const s=await ledger.read();return Response.json({clients:[client],charges:Object.entries(s.records).filter(([k])=>k.startsWith('charges/')).map(([,q])=>q),payments:[],requests:[]});
 });vi.stubGlobal('fetch',fetchMock);
 const mount=()=>render(<MemoryRouter initialEntries={['/admin/contratos']}><Routes><Route path="/admin" element={<Admin/>}/><Route path="/admin/contratos" element={<Admin module="contracts"/>}/><Route path="/admin/carteira" element={<Admin module="clients"/>}/><Route path="/admin/financeiro" element={<Admin module="finance"/>}/><Route path="/admin/projetos" element={<Admin projectsOnly/>}/></Routes></MemoryRouter>);
 const view=mount(),user=userEvent.setup();await user.type(await screen.findByLabelText('PIN administrativo'),'654321');await user.click(screen.getByRole('button',{name:/Entrar/}));await screen.findByRole('button',{name:'Editar mensalidade'});
 return {user,view,mount,ledger,fetchMock,setFail:(value:boolean)=>{fail=value;},expire:()=>{authorized=false;}};
}
it('interface integrada: digita 149,90, amplia prazo, confere, confirma, atualiza card e persiste ao remontar',async()=>{
 const s=await setup();await s.user.click(screen.getByRole('button',{name:'Editar mensalidade'}));const input=screen.getByLabelText('Novo valor mensal (R$)');await s.user.clear(input);await s.user.type(input,'149,90');expect(input).toHaveValue('149,90');await s.user.click(screen.getByRole('button',{name:'6 meses'}));expect(screen.getByLabelText('Início da vigência')).toHaveValue('2026-12-14');await s.user.type(screen.getByLabelText('Motivo'),'Ampliação e reajuste R1');fireEvent.focus(window);await waitFor(()=>expect(screen.getByRole('dialog')).toBeInTheDocument());await s.user.click(screen.getByRole('button',{name:'Visualizar impacto'}));await screen.findByText('Confira antes de confirmar');expect(screen.getByText('Mensalidades novas')).toBeInTheDocument();expect(screen.queryByText('Alteração confirmada e persistida no ambiente isolado.')).toBeNull();await s.user.click(screen.getByRole('button',{name:'Confirmar alteração'}));await screen.findByRole('status');await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());let saved=await s.ledger.read();expect(saved.contracts[0].count).toBe(6);expect(saved.contracts[0].amount).toBe(14990);expect(Object.values(saved.records).filter(q=>q.contractId)).toHaveLength(6);s.view.unmount();s.mount();await screen.findByRole('button',{name:'Editar mensalidade'});expect(screen.queryByLabelText('PIN administrativo')).toBeNull();saved=await s.ledger.read();expect(saved.contracts[0].history.at(-1)?.reason).toBe('Ampliação e reajuste R1');
});
it('interface integrada: falha de persistencia nao confirma sucesso e conserva contrato',async()=>{
 const s=await setup();await s.user.click(screen.getByRole('button',{name:'Alterar duração'}));expect(screen.getByLabelText('Novo valor mensal (R$)')).toBeDisabled();await s.user.click(screen.getByRole('button',{name:'6 meses'}));await s.user.type(screen.getByLabelText('Motivo'),'Ampliação sem reajuste');await s.user.click(screen.getByRole('button',{name:'Visualizar impacto'}));await screen.findByText('Confira antes de confirmar');s.setFail(true);await s.user.click(screen.getByRole('button',{name:'Confirmar alteração'}));expect(await screen.findByRole('alert')).toHaveTextContent('Persistência indisponível');expect(screen.queryByText('Alteração confirmada e persistida no ambiente isolado.')).toBeNull();expect((await s.ledger.read()).contracts[0].count).toBe(3);
});
it('interface integrada: navega entre modulos com um login e exige nova autenticacao somente apos expiracao',async()=>{
 const s=await setup();for(const label of ['Visão geral','Clientes','Financeiro','Contratos e sistemas']){await s.user.click(within(screen.getByRole('navigation',{name:'Central administrativa'})).getByRole('link',{name:label}));await screen.findByText('Aurora R1 FICTICIA',{exact:true});expect(screen.queryByLabelText('PIN administrativo')).toBeNull();}
 expect(s.fetchMock.mock.calls.filter(([p,init])=>p==='/api/portal/admin-session'&&init?.method==='POST')).toHaveLength(1);s.expire();fireEvent.focus(window);await screen.findByLabelText('PIN administrativo');expect(screen.queryByRole('button',{name:'Editar mensalidade'})).toBeNull();
});
