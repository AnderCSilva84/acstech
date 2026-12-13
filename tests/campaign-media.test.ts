import {describe,expect,it} from 'vitest';
import {inspectImage} from '../netlify/functions/_shared/site-images';
import {inspectVideo,VIDEO_LIMIT} from '../netlify/functions/_shared/site-video';
import {animatedWebpFixture,mp4Fixture,webmFixture} from './media-fixtures';
describe('Midias de campanhas',()=>{
 it.each([['video/mp4',mp4Fixture],['video/webm',webmFixture]] as const)('valida estrutura, dimensoes, duracao e hash %s',(type,fixture)=>{
  expect(inspectVideo(fixture(),type)).toMatchObject({contentType:type,width:32,height:16,durationMs:1000,animated:true});
  expect(inspectVideo(fixture(),type).sha256).toMatch(/^[a-f0-9]{64}$/);
 });
 it('recusa MIME falso, HTML, truncamento e excesso de tamanho',()=>{
  expect(()=>inspectVideo(mp4Fixture(),'video/webm')).toThrow('MIME');expect(()=>inspectVideo(Buffer.from('<script>alert(1)</script>'.repeat(3)),'video/mp4')).toThrow();
  expect(()=>inspectVideo(mp4Fixture().subarray(0,40),'video/mp4')).toThrow();expect(()=>inspectVideo(Buffer.alloc(VIDEO_LIMIT+1),'video/mp4')).toThrow();expect(()=>inspectImage(mp4Fixture(),'image/png','banner')).toThrow();
 });
 it('recusa videos com duracao excedida, codec incompatível e metadados ausentes',()=>{
  const long=mp4Fixture();long.writeUInt32BE(31000,long.indexOf('mvhd')+4+16);expect(()=>inspectVideo(long,'video/mp4')).toThrow('30 segundos');
  const codec=mp4Fixture();codec.write('hvc1',codec.indexOf('avc1'));expect(()=>inspectVideo(codec,'video/mp4')).toThrow('H.264');
  const webm=webmFixture();webm.write('xxxx',webm.indexOf('webm'));expect(()=>inspectVideo(webm,'video/webm')).toThrow('DocType');
 });
 it('aceita WebP animado limitado e recusa MIME e quadros truncados',()=>{
  const bytes=animatedWebpFixture();expect(inspectImage(bytes,'image/webp','banner')).toMatchObject({animated:true,width:1,height:1});
  expect(()=>inspectImage(bytes,'image/png','banner')).toThrow('MIME');expect(()=>inspectImage(bytes.subarray(0,bytes.length-1),'image/webp','banner')).toThrow();
  const long=Buffer.from(bytes);const frame=long.indexOf('ANMF');long.writeUIntLE(15001,frame+8+12,3);expect(()=>inspectImage(long,'image/webp','banner')).toThrow('15 segundos');
 });
});
