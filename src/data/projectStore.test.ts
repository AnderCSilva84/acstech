import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getProjects, saveProjects, syncProjects, useProjects } from './projectStore';
const internal=[{slug:'artran',name:'ARTRAN',category:[],projectUrl:'https://example.invalid/internal'},{slug:'navia',name:'NAVIA',category:[],projectUrl:'http://navia.acstech.dev.br/login'}];
let fetchMock:ReturnType<typeof vi.fn>;
beforeEach(()=>{localStorage.clear();fetchMock=vi.fn(async(path:string,init:RequestInit={})=>Response.json({projects:init.method==='PUT'?JSON.parse(init.body as string).projects:path.includes('view=admin')?internal:internal.slice(1)}));vi.stubGlobal('fetch',fetchMock);});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('carrega os registros internos apenas pela API autenticada e nunca os copia para cache público',async()=>{
 await syncProjects('admin');expect(getProjects()).toEqual(internal);expect(fetchMock).toHaveBeenCalledWith('/api/projects?view=admin',expect.objectContaining({credentials:'same-origin'}));expect(localStorage.getItem('acs-projects')).not.toContain('ARTRAN');await saveProjects(getProjects());expect(JSON.parse(fetchMock.mock.calls.find(([,init])=>init.method==='PUT')![1].body as string).projects).toHaveLength(2);
});
it('remove ARTRAN de cache antigo na leitura pública e suprime acesso não confirmado',async()=>{
 localStorage.setItem('acs-projects',JSON.stringify(internal));const {result}=renderHook(()=>useProjects());expect(result.current.map(p=>p.slug)).toEqual(['navia']);expect(result.current[0].projectUrl).toBe('');await waitFor(()=>expect(fetchMock).toHaveBeenCalled());
});
