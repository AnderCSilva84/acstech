import { describe, expect, it } from 'vitest';
import { businessDay, businessMetrics, decodeBusinessData, type BusinessData } from '../src/data/businessMetrics';
const empty=():BusinessData=>({clients:[],charges:[],payments:[],requests:[]});
const client=(id:string,active=true)=>({id,name:id,phone:'85900000001',active,establishments:[{id:'same-id',name:'Loja',system:'PDV',url:''}]});
const charge=(id:string,clientId:string,amount:number,dueDate:string,status='pending',extra={})=>({id,clientId,amount,dueDate,status,description:id,...extra});
describe('Indicadores ACS Business Manager',()=>{
 it('limita Valor a receber ao mes e deduz apenas pagamentos confirmados, sem meses vizinhos ou cancelamentos',()=>{
  const data=empty();data.clients=[client('a')];
  data.charges=[charge('prior','a',8000,'2026-11-10'),charge('current','a',10000,'2026-12-10'),charge('future','a',12000,'2027-01-10'),charge('cancel','a',20000,'2026-12-10','cancelled'),charge('other','a',5000,'2026-12-10'),charge('paid','a',7000,'2026-12-10','paid')].map(c=>({...c,description:c.id==='other'?'Servico avulso':'Mensalidade PDV'}));
  data.payments=[{id:'p',clientId:'a',chargeId:'current',amount:2500,description:'Confirmado'},{id:'p',clientId:'a',chargeId:'current',amount:2500,description:'Confirmado'},{id:'pending',clientId:'a',chargeId:'current',amount:1000,description:'Pendente',status:'pending'},{id:'cancelled',clientId:'a',chargeId:'current',amount:1000,description:'Cancelado',status:'cancelled'}];
  const before=structuredClone(data);expect(businessMetrics(data,'2026-12','2026-12-13')).toMatchObject({monthlyOpen:7500,priorOpen:8000,unclassifiedMonthly:1});
  expect(businessMetrics(data,'2027-01','2026-12-13')).toMatchObject({monthlyOpen:12000,priorOpen:20500});expect(data).toEqual(before);
 });
 it('nao estima mensalidades sem identificacao nem saldo negativo com pagamento maior',()=>{
  const data=empty();data.clients=[client('a')];data.charges=[charge('unknown','a',5000,'2026-12-01'),{...charge('month','a',1000,'2026-12-01'),description:'Mensalidade'}];data.payments=[{id:'p',clientId:'a',chargeId:'month',amount:2000,description:'Confirmado',status:'confirmed'}];
  expect(businessMetrics(data,'2026-12','2026-12-13')).toMatchObject({monthlyOpen:0,unclassifiedMonthly:1});
 });
 it('calcula carteira, competência por vencimento, pagamentos parciais e inadimplência sem duplicidade',()=>{
  const data=empty();data.clients=[client('a'),client('a'),client('b'),client('c',false)];data.clients[0].establishments.push({...data.clients[0].establishments[0]});
  data.charges=[charge('a1','a',10000,'2026-12-01'),charge('b1','b',15000,'2026-12-10','paid'),charge('b1','b',15000,'2026-12-10','paid'),charge('b2','b',5000,'2026-12-20'),charge('c1','c',7000,'2026-11-01'),charge('x','a',9000,'2026-12-01','cancelled')];
  data.payments=[{id:'p1',clientId:'a',chargeId:'a1',amount:2000,paidAt:'2026-12-02',description:''},{id:'p2',clientId:'b',chargeId:'b1',amount:15000,paidAt:'2026-12-10',description:''},{id:'p2',clientId:'b',chargeId:'b1',amount:15000,paidAt:'2026-12-10',description:''}];
  const m=businessMetrics(data,'2026-12','2026-12-12');expect(m).toMatchObject({forecast:30000,received:17000,open:20000,overdue:15000,active:2,adherent:1,delinquent:1,delinquencyRate:.5,establishments:2,mrr:null,contracts:null});expect(m.rows).toHaveLength(3);expect(m.rows.find(r=>r.client.id==='a')!.nextDue).toBe('2026-12-01');
 });
 it('não estima data de webhook, MRR ou contratos e não soma pagamento e cobrança paga novamente',()=>{
  const data=empty();data.clients=[client('a')];data.charges=[charge('q','a',10000,'2026-12-01','paid'),charge('unknown','a',2000,'2026-12-01','paid')];data.payments=[{id:'p',clientId:'a',chargeId:'q',amount:10000,paidAt:'2026-12-02',description:''}];
  expect(businessMetrics(data,'2026-12','2026-12-12')).toMatchObject({forecast:12000,received:10000,undated:2000,open:0,mrr:null,contracts:null});
 });
 it('usa pagamento datado da cobrança somente quando não há recibo vinculado',()=>{
  const data=empty();data.clients=[client('a')];data.charges=[charge('q','a',12000,'2026-11-01','paid',{paidAt:'2026-12-03'})];
  expect(businessMetrics(data,'2026-12','2026-12-12')).toMatchObject({forecast:0,received:12000,undated:0});
 });
 it('aplica fuso Fortaleza em timestamps e preserva datas civis',()=>{
  expect(businessDay('2027-01-01T01:00:00Z')).toBe('2026-12-31');expect(businessDay('2027-01-01')).toBe('2027-01-01');expect(businessDay('2026-02-30')).toBe('');
  const data=empty();data.clients=[client('a')];data.payments=[{id:'p',clientId:'a',amount:100,description:'',paidAt:'2027-01-01T01:00:00Z'}];expect(businessMetrics(data,'2026-12','2026-12-31').received).toBe(100);expect(businessMetrics(data,'2027-01','2026-12-31').received).toBe(0);
 });
 it('não vence uma cobrança no próprio dia e mantém posição da carteira ao trocar período',()=>{
  const data=empty();data.clients=[client('a')];data.charges=[charge('q','a',1000,'2026-12-12')];
  const december=businessMetrics(data,'2026-12','2026-12-12'),january=businessMetrics(data,'2027-01','2026-12-12');expect(december).toMatchObject({overdue:0,open:1000,forecast:1000});expect(january).toMatchObject({overdue:0,open:1000,forecast:0});expect(businessMetrics(data,'2026-12','2026-12-13').delinquent).toBe(1);
 });
 it('sinaliza cobranças órfãs/inválidas e preserva recebimentos confirmados de clientes removidos',()=>{
  const data=empty();data.clients=[client('a')];data.charges=[charge('bad','a',100,'invalid'),charge('refund','a',100,'2026-12-01','refunded'),charge('orphan','missing',100,'2026-12-01')];
  data.payments=[{id:'retained',clientId:'removed',amount:50,description:'Recibo retido',paidAt:'2026-12-05'}];
  expect(businessMetrics(data,'2026-12','2026-12-12')).toMatchObject({unsupported:3,forecast:0,open:0,received:50});expect(()=>businessMetrics(data,'2026-13','2026-12-12')).toThrow();expect(()=>decodeBusinessData({clients:[]})).toThrow();
 });
 it('trata carteira vazia sem divisões inválidas e gera seis meses inclusive virada de ano',()=>{
  const m=businessMetrics(empty(),'2027-02','2026-12-12');expect(m).toMatchObject({received:0,forecast:0,delinquencyRate:0,active:0,establishments:0});expect(m.chart.map(r=>r.period)).toEqual(['2026-09','2026-10','2026-11','2026-12','2027-01','2027-02']);
 });
});
