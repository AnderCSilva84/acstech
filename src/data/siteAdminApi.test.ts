import { afterEach, expect, it, vi } from 'vitest';
import { siteAdminApi } from './siteAdminApi';
import { emptyContent } from '../../netlify/functions/_shared/site-validation';
afterEach(()=>vi.unstubAllGlobals());
it('envia a mesma revisao explicita em todas as mutacoes comerciais',async()=>{
 const fetchMock=vi.fn().mockImplementation(()=>Promise.resolve(new Response('{}')));vi.stubGlobal('fetch',fetchMock);
 const revision='"control-1"';
 await siteAdminApi.save(emptyContent(),revision);
 await siteAdminApi.upload(new File(['image'],'test.png',{type:'image/png'}),'banner',revision);
 await siteAdminApi.removeMedia('media-id',revision);
 await siteAdminApi.publish(revision);
 await siteAdminApi.publishProducts(revision);
 await siteAdminApi.campaign('banner-id','publish',revision);
 await siteAdminApi.unpublish(revision);
 await siteAdminApi.rollback('release-id',revision);
 expect(fetchMock).toHaveBeenCalledTimes(8);
 for(const [,init] of fetchMock.mock.calls){const headers=new Headers(init.headers);expect(headers.get('if-match')).toBe(revision);expect(headers.get('x-site-if-match')).toBe(revision);expect(init.credentials).toBe('same-origin');}
});
it('mantém If-Match forte quando o CDN enfraquece ETag na resposta comprimida',async()=>{
 const fetchMock=vi.fn().mockResolvedValueOnce(new Response('{}',{headers:{etag:'W/"control-1"','x-site-etag':'"control-1"'}})).mockResolvedValueOnce(new Response('{}',{headers:{etag:'W/"control-2"','x-site-etag':'"control-2"'}}));vi.stubGlobal('fetch',fetchMock);
 const loaded=await siteAdminApi.load();expect(loaded.etag).toBe('"control-1"');const published=await siteAdminApi.publish(loaded.etag);const sent=new Headers(fetchMock.mock.calls[1][1].headers);expect(sent.get('if-match')).toBe('"control-1"');expect(sent.get('x-site-if-match')).toBe('"control-1"');expect(published.etag).toBe('"control-2"');
});
it('preserva compatibilidade com a resposta anterior quando ETag não foi transformado',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{}',{headers:{etag:'"original"'}})));expect((await siteAdminApi.load()).etag).toBe('"original"');
});
