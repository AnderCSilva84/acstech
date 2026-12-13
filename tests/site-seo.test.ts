import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
it('usa o domínio oficial no canonical e Open Graph sem mudar o conteúdo editorial',async()=>{
 const html=await readFile('index.html','utf8'),head=new DOMParser().parseFromString(html,'text/html');
 expect(head.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://acstech.dev.br/');
 expect(head.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe('https://acstech.dev.br/');
 expect(head.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe('ACS Tecnologia — Do problema ao sistema');
 expect(html).not.toContain('acstecnologia.com.br');
});
it('alinha sitemap e robots ao domínio oficial, preservando as rotas públicas existentes',async()=>{
 const xml=await readFile('public/sitemap.xml','utf8'),robots=await readFile('public/robots.txt','utf8');
 const document=new DOMParser().parseFromString(xml,'application/xml'),urls=[...document.getElementsByTagName('loc')].map(n=>new URL(n.textContent!));
 expect(urls.map(url=>url.origin)).toEqual(Array(5).fill('https://acstech.dev.br'));
 expect(urls.map(url=>url.pathname)).toEqual(['/','/projetos','/solucoes','/sobre','/contato']);
 expect(robots).toContain('Sitemap: https://acstech.dev.br/sitemap.xml');expect(xml+robots).not.toContain('acstecnologia.com.br');
});
