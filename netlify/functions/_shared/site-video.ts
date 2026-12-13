import {createHash} from 'node:crypto';
import {fail} from './site-validation';
// Deliberately bounded clips; no transcoding, executable uploads or external service.
export const VIDEO_LIMIT=2*1024*1024;
const shape=(width:number,height:number,durationMs:number)=>{
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>1920||height>1920||width*height>2_100_000)fail('Vídeo limitado a 1920 px por lado e 2,1 milhões de pixels.',422);
 if(!Number.isFinite(durationMs)||durationMs<=0||durationMs>30000)fail('Vídeo requer duração declarada de até 30 segundos.',422);
 return {width,height,durationMs:Math.round(durationMs),animated:true};
};
type Box={type:string;start:number;end:number};
function boxes(b:Buffer,start=0,end=b.length):Box[]{
 const result:Box[]=[];
 while(start<end){
  if(start+8>end||result.length>=2048)fail('Contêiner MP4 inválido.',422);
  const size=b.readUInt32BE(start),type=b.toString('ascii',start+4,start+8);
  const next=size===0?end:start+size;
  if(size===1||next> end||next<start+8)fail('Caixa MP4 truncada ou não suportada.',422);
  result.push({type,start:start+8,end:next});start=next;
 }
 return result;
}
function mp4(b:Buffer){
 const root=boxes(b),ftyp=root[0],moov=root.find(x=>x.type==='moov'),mdat=root.find(x=>x.type==='mdat');
 if(ftyp?.type!=='ftyp'||ftyp.end-ftyp.start<8||!moov||!mdat||mdat.end-mdat.start<4||moov.start>mdat.start)fail('MP4 requer ftyp, moov antes de mdat (faststart) e dados de vídeo.',422);
 const brands=[b.toString('ascii',ftyp.start,ftyp.start+4)];for(let at=ftyp.start+8;at+4<=ftyp.end;at+=4)brands.push(b.toString('ascii',at,at+4));
 if(!brands.some(x=>['isom','iso2','mp41','mp42','avc1'].includes(x)))fail('Formato MP4 não suportado.',422);
 const children=boxes(b,moov.start,moov.end),mvhd=children.find(x=>x.type==='mvhd');
 if(!mvhd||mvhd.end-mvhd.start<20)fail('Duração MP4 ausente.',422);
 let scale:number,duration:number;
 if(b[mvhd.start]===0){scale=b.readUInt32BE(mvhd.start+12);duration=b.readUInt32BE(mvhd.start+16);}
 else if(b[mvhd.start]===1&&mvhd.end-mvhd.start>=32){scale=b.readUInt32BE(mvhd.start+20);duration=Number(b.readBigUInt64BE(mvhd.start+24));}
 else return fail('Duração MP4 inválida.',422);
 let width=0,height=0,tracks=0;
 for(const track of children.filter(x=>x.type==='trak')){
  const parts=boxes(b,track.start,track.end),mdia=parts.find(x=>x.type==='mdia');if(!mdia)fail('Trilha MP4 inválida.',422);
  const media=boxes(b,mdia.start,mdia.end),handler=media.find(x=>x.type==='hdlr');if(!handler||handler.end-handler.start<12)fail('Trilha MP4 sem tipo.',422);
  const kind=b.toString('ascii',handler.start+8,handler.start+12);if(!['vide','soun'].includes(kind))fail('MP4 aceita somente vídeo e áudio.',422);if(kind!=='vide')continue;
  const minf=media.find(x=>x.type==='minf'),stbl=minf&&boxes(b,minf.start,minf.end).find(x=>x.type==='stbl'),stsd=stbl&&boxes(b,stbl.start,stbl.end).find(x=>x.type==='stsd');
  if(!stsd||stsd.end-stsd.start<8||b.readUInt32BE(stsd.start+4)!==1)fail('Descrição do vídeo MP4 ausente.',422);
  const entry=boxes(b,stsd.start+8,stsd.end);if(entry.length!==1||!['avc1','avc3'].includes(entry[0].type)||entry[0].end-entry[0].start<78)fail('MP4 requer vídeo H.264.',422);
  const sample=entry[0],codec=boxes(b,sample.start+78,sample.end).find(x=>x.type==='avcC');
  if(!codec||codec.end-codec.start<7||b[codec.start]!==1)fail('Configuração H.264 inválida.',422);
  width=b.readUInt16BE(sample.start+24);height=b.readUInt16BE(sample.start+26);tracks++;
 }
 if(tracks!==1||!scale)fail('MP4 requer uma trilha de vídeo e escala válida.',422);
 return shape(width,height,duration/scale*1000);
}
type Element={id:number;start:number;end:number};
function vint(b:Buffer,at:number,id=false){
 const first=b[at];if(!first) return fail('EBML inválido.',422);
 let length=1,mask=0x80;while(!(first&mask)){mask>>=1;length++;}
 if(length>(id?4:8)||at+length>b.length)fail('EBML truncado.',422);
 let value=id?first:first&(mask-1),unknown=!id&&(first&(mask-1))===mask-1;
 for(let i=1;i<length;i++){value=value*256+b[at+i];unknown=unknown&&b[at+i]===255;}
 return {value,length,unknown};
}
function elements(b:Buffer,start:number,end:number):Element[]{
 const result:Element[]=[];
 while(start<end){
  if(result.length>=4096)fail('WebM excede o limite de elementos.',422);
  const id=vint(b,start,true),size=vint(b,start+id.length),data=start+id.length+size.length;
  if(size.unknown&&![0x18538067,0x1f43b675].includes(id.value))fail('Comprimento WebM obrigatório.',422);
  const next=size.unknown?end:data+size.value;if(!Number.isSafeInteger(next)||next>end||next<data)fail('WebM truncado.',422);
  result.push({id:id.value,start:data,end:next});start=next;
 }
 return result;
}
function webm(b:Buffer){
 const root=elements(b,0,b.length),header=root[0],segment=root.find(x=>x.id===0x18538067);
 if(header?.id!==0x1a45dfa3||!segment)fail('WebM requer cabeçalho EBML e Segment.',422);
 const doc=elements(b,header.start,header.end).find(x=>x.id===0x4282);if(!doc||b.toString('ascii',doc.start,doc.end)!=='webm')fail('DocType WebM inválido.',422);
 const items=elements(b,segment.start,segment.end),info=items.find(x=>x.id===0x1549a966),tracks=items.find(x=>x.id===0x1654ae6b),clusters=items.filter(x=>x.id===0x1f43b675);
 if(!info||!tracks||!clusters.length)fail('WebM sem informações, trilhas ou quadros.',422);
 const integer=(e:Element)=>{if(e.end-e.start<1||e.end-e.start>6) return fail('Inteiro WebM inválido.',422);return b.readUIntBE(e.start,e.end-e.start);};
 const metadata=elements(b,info.start,info.end),duration=metadata.find(x=>x.id===0x4489),timescale=metadata.find(x=>x.id===0x2ad7b1);
 if(!duration||![4,8].includes(duration.end-duration.start))fail('WebM requer duração declarada.',422);
 const ticks=duration.end-duration.start===4?b.readFloatBE(duration.start):b.readDoubleBE(duration.start);
 let width=0,height=0,count=0;
 for(const entry of elements(b,tracks.start,tracks.end).filter(x=>x.id===0xae)){
  const fields=elements(b,entry.start,entry.end),type=fields.find(x=>x.id===0x83);if(!type)fail('Tipo de trilha WebM ausente.',422);
  const kind=integer(type);if(![1,2].includes(kind))fail('WebM aceita somente vídeo e áudio.',422);if(kind!==1)continue;
  const codec=fields.find(x=>x.id===0x86),video=fields.find(x=>x.id===0xe0);if(!codec||!video||!['V_VP8','V_VP9'].includes(b.toString('ascii',codec.start,codec.end)))fail('WebM requer VP8 ou VP9.',422);
  const fieldsVideo=elements(b,video.start,video.end),w=fieldsVideo.find(x=>x.id===0xb0),h=fieldsVideo.find(x=>x.id===0xba);if(!w||!h)fail('Dimensões WebM ausentes.',422);
  width=integer(w);height=integer(h);count++;
 }
 const hasFrames=clusters.some(c=>elements(b,c.start,c.end).some(e=>(e.id===0xa3&&e.end-e.start>4)||(e.id===0xa0&&elements(b,e.start,e.end).some(x=>x.id===0xa1&&x.end-x.start>4))));
 if(count!==1||!hasFrames)fail('WebM requer uma trilha de vídeo e quadros.',422);
 return shape(width,height,ticks*(timescale?integer(timescale):1_000_000)/1_000_000);
}
export function inspectVideo(bytes:Uint8Array,declaredType:string){
 const b=Buffer.from(bytes);if(b.length<32||b.length>VIDEO_LIMIT)fail('Vídeo limitado a 2 MiB.',413);
 let contentType:string,metadata:ReturnType<typeof shape>;
 if(b.toString('ascii',4,8)==='ftyp'){contentType='video/mp4';metadata=mp4(b);}
 else if(b.subarray(0,4).toString('hex')==='1a45dfa3'){contentType='video/webm';metadata=webm(b);}
 else return fail('Arquivo não é MP4 ou WebM válido.',415);
 if(contentType!==declaredType)fail('MIME declarado difere do conteúdo.',415);
 return {contentType,...metadata,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};
}
