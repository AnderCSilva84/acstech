import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import ProjectDetail from './ProjectDetail';
vi.mock('../data/projectStore',()=>({useProjects:()=>[{slug:'radar-acs',name:'Radar ACS',eyebrow:'Portfólio',category:['Portfólio'],summary:'Portfólio ACS Tecnologia.',problem:'',idea:'',solution:'',features:[],technologies:[],result:'',status:'Portfólio',featured:false,tone:'#1965bd',projectUrl:''}]}));
afterEach(cleanup);
it('apresenta Radar ACS sem inventar funcionalidades, tecnologias ou um link de acesso',()=>{
 render(<MemoryRouter initialEntries={['/projetos/radar-acs']}><Routes><Route path="/projetos/:slug" element={<ProjectDetail/>}/></Routes></MemoryRouter>);expect(screen.getByRole('heading',{name:'Radar ACS'})).toBeInTheDocument();expect(screen.queryByRole('link',{name:/Abrir projeto/})).not.toBeInTheDocument();expect(screen.queryByRole('heading',{name:'O que compõe a solução.'})).not.toBeInTheDocument();
});
