import {cleanup,render,screen,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {MemoryRouter} from 'react-router-dom';
import {afterEach,expect,it,vi} from 'vitest';
import {Layout} from './Layout';
import {InstitutionalLogo} from './InstitutionalLogo';
afterEach(()=>{cleanup();localStorage.removeItem('acs-theme');delete document.documentElement.dataset.theme;vi.unstubAllGlobals();});
it('mantem imagem oficial no tema claro e alterna tema nos pontos institucionais sem trocar geometria',async()=>{
 vi.stubGlobal('scrollTo',vi.fn());localStorage.setItem('acs-theme','light');render(<MemoryRouter><Layout><InstitutionalLogo/></Layout></MemoryRouter>);const logos=screen.getAllByAltText('ACS Tecnologia');expect(logos).toHaveLength(3);for(const logo of logos)expect(logo).toHaveAttribute('src','/acs-informatica-logo.png');const ids=[...document.querySelectorAll('filter')].map(f=>f.id);expect(new Set(ids).size).toBe(3);expect(document.querySelectorAll('feFuncA[type="identity"]')).toHaveLength(3);await waitFor(()=>expect(document.documentElement).toHaveAttribute('data-theme','light'));await userEvent.click(screen.getByRole('button',{name:'Ativar tema escuro'}));expect(document.documentElement).toHaveAttribute('data-theme','dark');expect(screen.getAllByAltText('ACS Tecnologia')).toEqual(logos);await userEvent.click(screen.getByRole('button',{name:'Ativar tema claro'}));expect(document.documentElement).toHaveAttribute('data-theme','light');
});
