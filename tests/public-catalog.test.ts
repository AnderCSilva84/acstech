import { beforeEach, expect, it, vi } from 'vitest';
import { isPublicPortfolioItem, publicProject } from '../src/data/publicPortfolio';
const state=vi.hoisted(()=>({allowed:false,projects:[] as {slug:string;name:string;projectUrl?:string}[],writes:[] as string[]}));
vi.mock('../netlify/functions/_shared/core',()=>({adminAllowed:async()=>state.allowed,json:(value:unknown,status=200)=>Response.json(value,{status}),store:{get:async(key:string)=>{expect(key).toBe('projects/catalog');return state.projects;},setJSON:async(key:string,value:typeof state.projects)=>{state.writes.push(key);state.projects=value;}}}));
import projectsApi from '../netlify/functions/projects';
beforeEach(()=>{state.allowed=false;state.writes=[];state.projects=[{slug:'artran',name:'ARTRAN',projectUrl:'https://example.invalid/artran'},{slug:'fe-menina',name:'fé.menina'},{slug:'navia',name:'NAVIA',projectUrl:'http://navia.acstech.dev.br/login'},{slug:'radar-acs',name:'Radar ACS'}];});
it('retira apenas a apresentação pública dos registros excluídos, preservando o cadastro e desativando o acesso não confirmado',async()=>{
 const r=await projectsApi(new Request('https://acstech.dev.br/api/projects'));const data=await r.json();expect(data.projects.map((p:{slug:string})=>p.slug)).toEqual(['navia','radar-acs']);expect(data.projects[0].projectUrl).toBe('');expect(state.projects).toHaveLength(4);expect(state.projects[0].name).toBe('ARTRAN');expect(state.projects[2].projectUrl).toBe('http://navia.acstech.dev.br/login');expect(state.writes).toHaveLength(0);
});
it('exige a autenticação já existente para consultar o catálogo administrativo completo',async()=>{
 const request=()=>new Request('https://acstech.dev.br/api/projects?view=admin');expect((await projectsApi(request())).status).toBe(401);state.allowed=true;expect((await (await projectsApi(request())).json()).projects).toHaveLength(4);
});
it('preserva os registros internos se um editor antigo enviar apenas a projeção pública',async()=>{
 state.allowed=true;const original=structuredClone(state.projects.slice(0,2));const r=await projectsApi(new Request('https://acstech.dev.br/api/projects',{method:'PUT',body:JSON.stringify({projects:state.projects.filter(isPublicPortfolioItem)})}));expect(r.status).toBe(200);expect(state.projects.filter(p=>!isPublicPortfolioItem(p))).toEqual(original);expect(state.writes).toEqual(['projects/catalog']);
});
it('reconhece as variantes de identidade e permite URL oficial cadastrada posteriormente sem deploy',()=>{
 for(const name of ['ARTRAN','fé.menina','fe-menina','FE.MENINA'])expect(isPublicPortfolioItem({name})).toBe(false);expect(publicProject({projectUrl:'https://example.invalid/official'}).projectUrl).toBe('https://example.invalid/official');expect(publicProject({projectUrl:'javascript:alert(1)'}).projectUrl).toBe('');
});
