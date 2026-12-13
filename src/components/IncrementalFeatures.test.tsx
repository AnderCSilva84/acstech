import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SoftwareCenter } from './SoftwareCenter';
import { PromotionCarousel } from './PromotionCarousel';
import { isDistributionAvailable, softwareCatalog, type Distribution } from '../data/softwareCatalog';
import type { SiteProduct } from '../types/siteContent';
const products:SiteProduct[]=softwareCatalog.map(item=>({id:item.id,name:item.name,description:item.description,enabled:true,order:0,distributions:item.distributions.map((d,index)=>({...d,id:`link-${index}`}))}));

afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals();});
it('preserva links confirmados e filtros de quatro plataformas sem arquivos inventados',()=>{
 render(<SoftwareCenter products={products}/>);const catalog=document.querySelector('#software-catalog') as HTMLElement;
 expect(within(catalog).getByRole('link',{name:'Acessar PDV ACS'})).toHaveAttribute('href','https://pdvacs.acstech.dev.br/');
 expect(within(catalog).getAllByRole('link')).toHaveLength(3);
 for(const name of ['Windows','Android / APK','Google Play']){fireEvent.click(screen.getByRole('button',{name}));expect(within(catalog).queryAllByRole('link')).toHaveLength(0);expect(within(catalog).getByRole('status')).toHaveTextContent(/oficial/);}
 fireEvent.click(screen.getByRole('button',{name:'Web'}));expect(within(catalog).getAllByRole('link')).toHaveLength(3);
 fireEvent.click(screen.getByRole('button',{name:'Todos'}));expect(within(catalog).getAllByRole('link')).toHaveLength(3);
});
it('bloqueia binarios sem versao, hash valido e origem oficial identificada',()=>{
 const binary={platform:'windows',url:'https://example.invalid/setup.exe',version:'1.0.0',sha256:'a'.repeat(64),officialSource:'https://example.invalid/releases'} as Distribution;
 expect(isDistributionAvailable(binary)).toBe(true);
 for(const changed of [{version:''},{sha256:'invalido'},{officialSource:''},{url:'javascript:alert(1)'}])expect(isDistributionAvailable({...binary,...changed} as Distribution)).toBe(false);
 expect(isDistributionAvailable({platform:'google-play',url:'https://example.invalid/app',officialSource:'https://example.invalid/'})).toBe(false);
});
it('reaproveita avanco, pausa, foco e controles manuais do carrossel',()=>{
 vi.useFakeTimers();render(<PromotionCarousel products={products}/>);
 expect(screen.getByRole('button',{name:'Exibir PDV ACS'})).toHaveAttribute('aria-pressed','true');
 act(()=>vi.advanceTimersByTime(6500));expect(screen.getByRole('button',{name:'Exibir Tá no Ponto'})).toHaveAttribute('aria-pressed','true');
 fireEvent.click(screen.getByRole('button',{name:'Pausar produtos'}));act(()=>vi.advanceTimersByTime(13000));expect(screen.getByRole('button',{name:'Exibir Tá no Ponto'})).toHaveAttribute('aria-pressed','true');
 fireEvent.click(screen.getByRole('button',{name:'Destaque anterior'}));expect(screen.getByRole('button',{name:'Exibir PDV ACS'})).toHaveAttribute('aria-pressed','true');
 fireEvent.click(screen.getByRole('button',{name:'Reproduzir produtos'}));const next=screen.getByRole('button',{name:'Próximo destaque'});fireEvent.focus(next);act(()=>vi.advanceTimersByTime(6500));expect(screen.getByRole('button',{name:'Exibir PDV ACS'})).toHaveAttribute('aria-pressed','true');
 fireEvent.blur(next,{relatedTarget:null});fireEvent.click(next);expect(screen.getByRole('button',{name:'Exibir Tá no Ponto'})).toHaveAttribute('aria-pressed','true');
});
it('inicia pausado com movimento reduzido',()=>{
 vi.stubGlobal('matchMedia',()=>({matches:true}));render(<PromotionCarousel products={products}/>);expect(screen.getByRole('button',{name:'Produtos: movimento reduzido'})).toBeDisabled();
});
