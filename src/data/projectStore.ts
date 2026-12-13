import { useEffect, useState } from 'react';
import { projects as initialProjects } from './projects';
import type { Project } from '../types/project';
import { isPublicPortfolioItem, publicProject } from './publicPortfolio';

const STORAGE_KEY='acs-projects';
const CHANGE_EVENT='acs-projects-change';
let administrativeProjects:Project[]|null=null;

export function getProjects():Project[] {
  if(!administrativeProjects)throw Error('Aguarde o catálogo administrativo carregar antes de salvar.');
  return administrativeProjects;
}
function publicProjects():Project[]{
 try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');return (Array.isArray(saved)?saved:initialProjects).filter(isPublicPortfolioItem).map(publicProject);}catch{return initialProjects.filter(isPublicPortfolioItem).map(publicProject);}
}

function updateLocal(projects:Project[]) {
  try { localStorage.setItem(STORAGE_KEY,JSON.stringify(projects.filter(isPublicPortfolioItem).map(publicProject))); } catch { /* Cache público opcional. */ }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export async function syncProjects(audience:'public'|'admin'='public') {
  try {
    const response=await fetch(audience==='admin'?'/api/projects?view=admin':'/api/projects',{credentials:'same-origin',cache:'no-store'});
    if(!response.ok){if(audience==='admin'){administrativeProjects=null;throw Error('Não foi possível carregar o catálogo administrativo.');}return;}
    const result=await response.json() as {projects:Project[]|null};
    if(result.projects!==null&&!Array.isArray(result.projects))throw Error('Catálogo indisponível.');
    const projects=result.projects||initialProjects;
    if(audience==='admin')administrativeProjects=[...projects];
    updateLocal(projects);
  } catch(error) { if(audience==='admin')throw error; }
}

export async function saveProjects(projects:Project[]) {
  if(!administrativeProjects)throw Error('Recarregue o catálogo administrativo antes de salvar.');
  const response=await fetch('/api/projects',{method:'PUT',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({projects})});
  const result=await response.json().catch(()=>({error:'Resposta inválida do servidor.'}));
  if(!response.ok)throw new Error(result.error||'Não foi possível publicar os projetos.');
  administrativeProjects=Array.isArray(result.projects)?result.projects:projects;
  updateLocal(administrativeProjects!);
}

export function useProjects(audience:'public'|'admin'='public',enabled=true) {
  const [projects,setProjects]=useState<Project[]>(()=>audience==='admin'?[]:publicProjects());
  useEffect(()=>{
    const refresh=()=>setProjects(audience==='admin'?(enabled?administrativeProjects||[]:[]):publicProjects());
    if(enabled)void syncProjects(audience).catch(()=>refresh());
    refresh();
    window.addEventListener('storage',refresh); window.addEventListener(CHANGE_EVENT,refresh);
    return()=>{window.removeEventListener('storage',refresh);window.removeEventListener(CHANGE_EVENT,refresh)};
  },[audience,enabled]);
  return projects;
}
