import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {RecordPagination} from './RecordPagination';
import {useRecordPage} from './useRecordPage';
import {ClientFinancialProfile} from './ClientFinancialProfile';
function Demo({count,scope='a'}:{count:number;scope?:string}){const p=useRecordPage(Array.from({length:count},(_,i)=>i+1),scope);return <><RecordPagination {...p}/><ul>{p.items.map(n=><li key={n}>{n}</li>)}</ul></>;}
afterEach(cleanup);
it.each([0,1,10,11,24,65])('limita a dez e informa intervalo/total para %i registros',count=>{
 render(<Demo count={count}/>);expect(screen.queryAllByRole('listitem')).toHaveLength(Math.min(count,10));expect(screen.getByRole('status')).toHaveTextContent(`Exibindo ${count?1:0}–${Math.min(10,count)} de ${count} registros`);expect(screen.getByRole('button',{name:'Anterior'})).toBeDisabled();expect((screen.getByRole('button',{name:'Próxima'}) as HTMLButtonElement).disabled).toBe(count<=10);
});
it('navega em ambas as direcoes e reinicia ao mudar filtro/cliente',()=>{
 const view=render(<Demo count={24}/>);fireEvent.click(screen.getByRole('button',{name:'Próxima'}));expect(screen.getByRole('status')).toHaveTextContent('11–20 de 24');fireEvent.click(screen.getByRole('button',{name:'Página 3'}));expect(screen.getAllByRole('listitem')).toHaveLength(4);fireEvent.click(screen.getByRole('button',{name:'Anterior'}));expect(screen.getByRole('status')).toHaveTextContent('11–20');view.rerender(<Demo count={24} scope="filtered"/>);expect(screen.getByRole('status')).toHaveTextContent('1–10');
});
it('preserva totais integrais, filtros, cronologia e acoes da ficha',()=>{
 const settle=vi.fn(),client={id:'c',name:'Cliente ficticio',phone:'85900000001',document:'',establishments:[]};const charges=Array.from({length:24},(_,i)=>({id:String(i),clientId:'c',description:`Mensalidade ${i+1}`,amount:1000,dueDate:`2027-${String(Math.floor(i/28)+1).padStart(2,'0')}-${String(i%28+1).padStart(2,'0')}`,status:i===0?'paid':'pending'}));
 render(<ClientFinancialProfile client={client} charges={charges} payments={[]} requests={[]} onBack={()=>{}} onEdit={()=>{}} onCharge={()=>{}} onRemove={()=>{}} onSettle={settle}/>);
 expect(screen.getByText('R$ 230,00')).toBeInTheDocument();const section=screen.getByRole('region',{name:'Financeiro'});expect(within(section).getAllByRole('button',{name:'Dar baixa'})).toHaveLength(10);fireEvent.click(screen.getByRole('button',{name:'Página 3'}));expect(within(section).getAllByRole('button',{name:'Dar baixa'})).toHaveLength(3);fireEvent.click(within(section).getAllByRole('button',{name:'Dar baixa'})[0]);expect(settle).toHaveBeenCalledWith(charges[3]);fireEvent.change(screen.getByLabelText('Status'),{target:{value:'paid'}});expect(screen.getByRole('status')).toHaveTextContent('1–1 de 1');expect(screen.getByText('R$ 230,00')).toBeInTheDocument();
});
