import { afterEach, expect, it, vi } from 'vitest';
import { siteAdminApi } from './siteAdminApi';
afterEach(()=>vi.unstubAllGlobals());
it('mantém If-Match forte quando o CDN enfraquece ETag na resposta comprimida',async()=>{
 const fetchMock=vi.fn().mockResolvedValueOnce(new Response('{}',{headers:{etag:'W/"control-1"','x-site-etag':'"control-1"'}})).mockResolvedValueOnce(new Response('{}',{headers:{etag:'W/"control-2"','x-site-etag':'"control-2"'}}));vi.stubGlobal('fetch',fetchMock);
 const loaded=await siteAdminApi.load();expect(loaded.etag).toBe('"control-1"');const published=await siteAdminApi.publish(loaded.etag);expect(fetchMock.mock.calls[1][1].headers['if-match']).toBe('"control-1"');expect(published.etag).toBe('"control-2"');
});
it('preserva compatibilidade com a resposta anterior quando ETag não foi transformado',async()=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{}',{headers:{etag:'"original"'}})));expect((await siteAdminApi.load()).etag).toBe('"original"');
});
