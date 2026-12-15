import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {MemoryRouter} from 'react-router-dom';
import ClientPortal from './ClientPortal';
afterEach(()=>{cleanup();sessionStorage.clear();vi.unstubAllGlobals();});
it('pagina somente as cobrancas autorizadas sem alterar os totais ou disparar checkout',async()=>{
 sessionStorage.setItem('acs-client-token','fictitious');
 const charges=Array.from({length:24},(_,i)=>({id:String(i),description:`Mensalidade ficticia ${i+1}`,amount:1000,dueDate:'2027-01-10',status:'pending'}));
 const fetchMock=vi.fn(async()=>new Response(JSON.stringify({client:{name:'Cliente ficticio',personType:'pf',establishments:[]},charges,payments:[],requests:[]})));vi.stubGlobal('fetch',fetchMock);
 render(<MemoryRouter><ClientPortal/></MemoryRouter>);await screen.findByText('Mensalidade ficticia 1');expect(screen.queryByText('Mensalidade ficticia 11')).toBeNull();expect(screen.getAllByRole('button',{name:/Pagar agora/})).toHaveLength(10);
 fireEvent.click(screen.getByRole('button',{name:'Página 3'}));expect(screen.getByText('Mensalidade ficticia 24')).toBeInTheDocument();expect(screen.queryByText('Mensalidade ficticia 1')).toBeNull();expect(screen.getAllByRole('button',{name:/Pagar agora/})).toHaveLength(4);expect(screen.getByRole('status')).toHaveTextContent('21–24 de 24');expect(fetchMock.mock.calls).toHaveLength(1);
});
