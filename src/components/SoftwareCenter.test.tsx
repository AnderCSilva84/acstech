import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {afterEach,expect,it} from 'vitest';
import {SoftwareCenter} from './SoftwareCenter';
import type {SiteProduct} from '../types/siteContent';
const product:SiteProduct={id:'ponto',name:'Tá no Ponto',description:'Jornada',enabled:true,order:0,distributions:[{id:'web',platform:'web',url:'https://ponto.acstech.dev.br/',officialSource:'https://acstech.dev.br/'},{id:'play',platform:'google-play',url:'https://play.google.com/store/apps/details?id=br.dev.acstech.ap1303',officialSource:'https://play.google.com/'}]};
afterEach(()=>{cleanup();delete document.documentElement.dataset.theme;});
it('agrupa multiplas plataformas por id e preserva os destinos independentes',()=>{
 const view=render(<SoftwareCenter products={[product,product,{...product,id:'different',distributions:[product.distributions[0]]}]}/>);
 expect(view.container.querySelectorAll('article')).toHaveLength(2);const card=view.container.querySelector('[data-product-id="ponto"]') as HTMLElement;expect(within(card).getAllByRole('heading')).toHaveLength(1);
 expect(within(card).getByRole('link',{name:'Acessar Web — Tá no Ponto'})).toHaveAttribute('href',product.distributions[0].url);expect(within(card).getByRole('link',{name:'Google Play — Tá no Ponto'})).toHaveAttribute('href',product.distributions[1].url);
 fireEvent.click(screen.getByRole('button',{name:'Google Play'}));expect(view.container.querySelectorAll('article')).toHaveLength(1);expect(screen.getAllByRole('link')).toHaveLength(2);
 fireEvent.click(screen.getByRole('button',{name:'Windows'}));expect(view.container.querySelectorAll('article')).toHaveLength(0);fireEvent.click(screen.getByRole('button',{name:'Todos'}));expect(view.container.querySelectorAll('article')).toHaveLength(2);
});
it('mostra binarios apenas com origem versao e integridade e preserva temas',()=>{
 const binary={...product,distributions:[{id:'win',platform:'windows' as const,url:'https://acstech.dev.br/app.exe',officialSource:'https://acstech.dev.br/',version:'1.0',sha256:'a'.repeat(64)},{id:'apk',platform:'android' as const,url:'https://acstech.dev.br/app.apk',officialSource:'https://acstech.dev.br/',version:'1.0',sha256:'b'.repeat(64)}]};
 const view=render(<SoftwareCenter products={[binary]}/>);for(const theme of ['light','dark']){document.documentElement.dataset.theme=theme;expect(screen.getByRole('link',{name:'Baixar para Windows — Tá no Ponto'})).toHaveAttribute('href',binary.distributions[0].url);expect(screen.getByRole('link',{name:'Baixar APK — Tá no Ponto'})).toHaveAttribute('href',binary.distributions[1].url);expect(view.container.querySelectorAll('article')).toHaveLength(1);}
 fireEvent.click(screen.getByRole('button',{name:'Android / APK'}));expect(view.container.querySelectorAll('article')).toHaveLength(1);
});
