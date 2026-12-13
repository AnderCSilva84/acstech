import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import {PublicMedia} from './PublicMedia';
import {CommercialBanner} from './CommercialBanner';
import {ContentPreview} from './site-management/ContentPreview';
import {fallbackPublicContent,decodePublicContent,type PublicAssets} from '../data/publicSiteContent';
const id='11111111-1111-4111-8111-111111111111',poster='22222222-2222-4222-8222-222222222222';
const assets:PublicAssets={[id]:{contentType:'video/mp4',width:32,height:16,animated:true},[poster]:{contentType:'image/png',width:32,height:16}};
const banner={id:'clip',kind:'art' as const,title:'Clip de teste',alt:'Video de teste',desktopMediaId:id,posterMediaId:poster,enabled:true,order:0,durationMs:6500,transition:'fade' as const,alignment:'left' as const,fit:'cover' as const};
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('reproduz video mudo inline, pausa em poster estatico e nao carrega banners ocultos',()=>{
 const view=render(<CommercialBanner banners={[banner,{...banner,id:'hidden',desktopMediaId:poster}]} assets={assets}/>);const video=view.container.querySelector('video')!;expect(video).toHaveAttribute('src','/api/site-media/'+id);expect(video.muted).toBe(true);expect(video).toHaveAttribute('playsinline');expect(video).toHaveAttribute('autoplay');expect(view.container.querySelectorAll('video')).toHaveLength(1);
 fireEvent.click(screen.getByRole('button',{name:'Pausar banners'}));expect(view.container.querySelector('video')).toBeNull();expect(screen.getByRole('img',{name:'Video de teste'})).toHaveAttribute('src','/api/site-media/'+poster);fireEvent.click(screen.getByRole('button',{name:'Reproduzir banners'}));expect(view.container.querySelector('video')).not.toBeNull();
});
it('nao carrega WebP animado ao pausar e respeita movimento reduzido',()=>{
 const view=render(<PublicMedia id={id} posterId={poster} alt="WebP" assets={{...assets,[id]:{contentType:'image/webp',width:1,height:1,animated:true}}} staticOnly/>);expect(view.container.querySelector('img')).toHaveAttribute('src','/api/site-media/'+poster);view.unmount();
 vi.stubGlobal('matchMedia',()=>({matches:true}));const reduced=render(<CommercialBanner banners={[banner]} assets={assets}/>);expect(reduced.container.querySelector('video')).toBeNull();expect(screen.getByRole('button',{name:'Banners: movimento reduzido'})).toBeDisabled();
});
it('seleciona fonte mobile de video e protege a previa autenticada',()=>{
 vi.stubGlobal('matchMedia',()=>({matches:true}));const view=render(<PublicMedia id={poster} mobileId={id} alt="Mobile" assets={assets}/>);expect(view.container.querySelector('video')).toHaveAttribute('src','/api/site-media/'+id);view.unmount();vi.unstubAllGlobals();
 const content={...fallbackPublicContent(),banners:[banner]};const preview=render(<ContentPreview content={content} media={[{id,contentType:'video/mp4',width:32,height:16,animated:true,bytes:300,sha256:'a'.repeat(64),createdAt:'2026-12-13T12:00:00Z',purpose:'banner'}]} onClose={()=>{}}/>);expect(preview.container.querySelector('video')).toHaveAttribute('src','/api/site-admin/media/'+id);expect(decodePublicContent({content,assets})).not.toBeNull();
});
