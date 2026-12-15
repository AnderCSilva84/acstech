import {cleanup,render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {afterEach,expect,it,vi} from 'vitest';
import {PaymentSettlementDialog} from './PaymentSettlementDialog';
const charge={id:'q',clientId:'c',description:'Mensalidade fictícia',amount:14990};
afterEach(cleanup);
it('mantem escolha explicita, modalidades originais, data e valor; cancelar e fechar nao submetem',async()=>{
 const submit=vi.fn(e=>e.preventDefault()),close=vi.fn(),user=userEvent.setup();render(<PaymentSettlementDialog charge={charge} clientName="Cliente fictício" saving={false} error="" onSubmit={submit} onClose={close}/>);
 const dialog=screen.getByRole('dialog',{name:'Dar baixa na cobrança'}),radios=within(dialog).getAllByRole('radio');expect(radios.map(r=>r.getAttribute('value'))).toEqual(['PIX','Dinheiro','Transferência','Cartão','Outro']);expect(radios.every(r=>!(r as HTMLInputElement).checked)).toBe(true);expect((dialog as HTMLFormElement).checkValidity()).toBe(false);expect(screen.getByText('R$ 149,90')).toBeInTheDocument();expect(screen.getByLabelText('Data do pagamento')).toHaveAttribute('name','paidAt');
 await user.click(screen.getByRole('radio',{name:'PIX'}));await user.click(screen.getByRole('radio',{name:'Dinheiro'}));expect(screen.getByRole('radio',{name:'PIX'})).not.toBeChecked();expect(screen.getByRole('radio',{name:'Dinheiro'})).toBeChecked();await user.click(screen.getByRole('button',{name:'Cancelar'}));await user.click(screen.getByRole('button',{name:'Fechar'}));expect(close).toHaveBeenCalledTimes(2);expect(submit).not.toHaveBeenCalled();
});
it('preserva FormData e exige confirmacao explicita com modalidade selecionada',async()=>{
 const bodies:Record<string,FormDataEntryValue>[]=[];render(<PaymentSettlementDialog charge={charge} clientName="Cliente fictício" saving={false} error="" onClose={vi.fn()} onSubmit={e=>{e.preventDefault();bodies.push(Object.fromEntries(new FormData(e.currentTarget)));}}/>);const user=userEvent.setup();await user.clear(screen.getByLabelText('Data do pagamento'));await user.type(screen.getByLabelText('Data do pagamento'),'2026-12-14');await user.click(screen.getByRole('radio',{name:'Transferência'}));await user.click(screen.getByRole('button',{name:'Confirmar baixa'}));expect(bodies).toEqual([{paidAt:'2026-12-14',method:'Transferência'}]);
});
it('apresenta falha do handler existente e preserva bloqueio dos botoes durante processamento',()=>{
 render(<PaymentSettlementDialog charge={charge} clientName="Cliente fictício" saving error="Falha simulada" onClose={vi.fn()} onSubmit={vi.fn()}/>);expect(screen.getByRole('alert')).toHaveTextContent('Falha simulada');expect(screen.getByRole('button',{name:'Registrando…'})).toBeDisabled();expect(screen.getByRole('button',{name:'Cancelar'})).toBeDisabled();expect(screen.getByRole('button',{name:'Fechar'})).toBeDisabled();
});
