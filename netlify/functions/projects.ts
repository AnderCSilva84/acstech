import type { Config,Context } from '@netlify/functions';
import { adminAllowed, json, projectStore } from './_shared/core';
import { isPublicPortfolioItem, publicProject } from '../../src/data/publicPortfolio';
import { projects as bundledProjects } from '../../src/data/projects';
import type { Project } from '../../src/types/project';

export default async function projectsApi(req:Request,context:Context) {
  const store=projectStore(context);
  if(req.method==='GET') {
    const internal=new URL(req.url).searchParams.get('view')==='admin';
    if(internal&&!await adminAllowed(req))return json({error:'Acesso administrativo necessário.'},401);
    const projects=await store.get('projects/catalog',{type:'json'}) as Project[]|null;
    return json({projects:projects?(internal?projects:projects.filter(isPublicPortfolioItem).map(publicProject)):null});
  }
  if(req.method==='PUT') {
    if(!await adminAllowed(req))return json({error:'Acesso administrativo necessário.'},401);
    const body=await req.json() as {projects?:Project[]};
    if(!Array.isArray(body.projects))return json({error:'Catálogo inválido.'},400);
    const current=(await store.get('projects/catalog',{type:'json'}) as Project[]|null)||bundledProjects;
    const submitted=new Set(body.projects.map(p=>p.slug));
    const retained=current.filter(p=>!isPublicPortfolioItem(p)&&!submitted.has(p.slug));
    const projects=[...body.projects,...retained];
    await store.setJSON('projects/catalog',projects);
    return json({ok:true,projects});
  }
  return json({error:'Método não permitido.'},405);
}

export const config:Config={path:'/api/projects'};
