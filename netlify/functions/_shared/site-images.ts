import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { fail } from './site-validation';

export const IMAGE_LIMIT = 2 * 1024 * 1024;
const dimensions = (width: number, height: number) => {
  if (!width || !height || width > 4096 || height > 4096 || width * height > 8_000_000) fail('Dimensões acima do permitido.', 422);
  return { width, height };
};
function crc32(bytes: Buffer) {
  let crc = 0xffffffff;
  for (const byte of bytes) { crc ^= byte; for (let bit=0; bit<8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1)); }
  return (crc ^ 0xffffffff) >>> 0;
}
function png(b: Buffer) {
  let offset = 8, width = 0, height = 0, channels = 0, ended = false, ihdr = false;
  const compressed: Buffer[] = [];
  while (offset < b.length) {
    if (offset + 12 > b.length) fail('PNG truncado.', 422);
    const size = b.readUInt32BE(offset), end = offset + 12 + size;
    if (end > b.length) fail('PNG truncado.', 422);
    const type = b.toString('ascii', offset+4, offset+8), data = b.subarray(offset+8, end-4);
    if (crc32(b.subarray(offset+4, end-4)) !== b.readUInt32BE(end-4)) fail('CRC PNG inválido.', 422);
    if (!ihdr && type !== 'IHDR') fail('Cabeçalho PNG ausente.', 422);
    if (type === 'IHDR') {
      if (ihdr || size !== 13) fail('Cabeçalho PNG inválido.', 422);
      width = data.readUInt32BE(0); height = data.readUInt32BE(4); dimensions(width, height);
      channels = ({0:1,2:3,3:1,4:2,6:4} as Record<number,number>)[data[9]];
      if (data[8] !== 8 || !channels || data[10] !== 0 || data[11] !== 0 || data[12] !== 0) fail('PNG requer 8 bits e formato não entrelaçado.', 422);
      ihdr = true;
    } else if (type === 'IDAT') compressed.push(data);
    else if (type === 'IEND') { if (size !== 0 || end !== b.length) fail('Final PNG inválido.', 422); ended = true; }
    else if (!['PLTE','tRNS','sRGB','gAMA','cHRM','pHYs','tEXt','iTXt','zTXt','iCCP','bKGD','sBIT','tIME','eXIf'].includes(type)) fail('Chunk PNG não suportado; exporte como PNG estático.', 422);
    offset = end;
  }
  if (!ended || !compressed.length) fail('PNG incompleto.', 422);
  const stride = width * channels + 1;
  let pixels: Buffer;
  try { pixels = inflateSync(Buffer.concat(compressed), { maxOutputLength: stride * height + 1 }); }
  catch { return fail('Dados PNG inválidos.', 422); }
  if (pixels.length !== stride * height) fail('Dados PNG inconsistentes.', 422);
  for (let row=0; row<height; row++) if (pixels[row * stride] > 4) fail('Filtro PNG inválido.', 422);
  return dimensions(width,height);
}
function jpeg(b: Buffer) {
  let at=2, width=0, height=0, scans=0, table=false, huffman=false, ended=false;
  while (at < b.length) {
    if (b[at++] !== 0xff) fail('Marcador JPEG inválido.',422);
    while (b[at] === 0xff) at++;
    const marker=b[at++];
    if (marker===0xd9) { ended=at===b.length; break; }
    if (marker===0xd8 || marker===0 || marker===undefined || at+2>b.length) fail('JPEG inválido.',422);
    const length=b.readUInt16BE(at), end=at+length;
    if (length<2 || end>b.length) fail('Segmento JPEG truncado.',422);
    if ([0xc0,0xc1,0xc2].includes(marker)) {
      if (length<8 || b[at+2]!==8 || ![1,3,4].includes(b[at+7]) || length!==8+3*b[at+7]) fail('JPEG não suportado.',422);
      height=b.readUInt16BE(at+3);width=b.readUInt16BE(at+5);dimensions(width,height);
    } else if (marker>=0xc0 && marker<=0xcf && ![0xc4,0xc8,0xcc].includes(marker)) fail('Codificação JPEG não suportada.',422);
    if (marker===0xdb) {
      let cursor=at+2;
      while(cursor<end){const spec=b[cursor++],precision=spec>>>4;if(precision>1||(spec&15)>3)fail('Tabela JPEG inválida.',422);cursor+=64*(precision+1);}
      if(cursor!==end)fail('Tabela JPEG truncada.',422);table=true;
    }
    if(marker===0xc4){
      let cursor=at+2;
      while(cursor<end){const spec=b[cursor++];if((spec>>>4)>1||(spec&15)>3||cursor+16>end)fail('Tabela Huffman inválida.',422);let symbols=0;for(let n=0;n<16;n++)symbols+=b[cursor+n];cursor+=16+symbols;if(!symbols||symbols>256||cursor>end)fail('Tabela Huffman truncada.',422);}
      if(cursor!==end)fail('Tabela Huffman truncada.',422);huffman=true;
    }
    at=end;
    if (marker===0xda) {
      if(!width||!table||!huffman||length<8||length!==6+2*b[end-length+2])fail('Cabeçalho de varredura JPEG inválido.',422);
      scans++;
      const start=at;
      while (at<b.length) {
        if(b[at]!==0xff){at++;continue;}
        const next=b[at+1];
        if(next===0 || (next>=0xd0&&next<=0xd7)){at+=2;continue;}
        if(next===0xff){at++;continue;}
        break;
      }
      if(at===start)fail('JPEG sem dados de imagem.',422);
    }
  }
  if(!ended||!scans||!table||!huffman||!width)fail('JPEG incompleto.',422);
  return dimensions(width,height);
}
function webp(b: Buffer) {
  if (b.readUInt32LE(4)+8!==b.length) fail('Tamanho WebP inválido.',422);
  let at=12, width=0, height=0, image=false,animated=false,animationHeader=false,frames=0,duration=0,pixels=0;
  while(at<b.length){
    if(at+8>b.length)fail('WebP truncado.',422);
    const type=b.toString('ascii',at,at+4), size=b.readUInt32LE(at+4), start=at+8, end=start+size;
    if(end>b.length)fail('WebP truncado.',422);
    if(type==='VP8X'){
      if(size!==10||width)fail('Cabeçalho WebP inválido.',422);
      animated=!!(b[start]&2);
      width=b.readUIntLE(start+4,3)+1;height=b.readUIntLE(start+7,3)+1;
      dimensions(width,height);
    }else if(type==='ANIM'){
      if(!animated||animationHeader||size!==6)fail('Controle WebP animado inválido.',422);
      animationHeader=true;
    }else if(type==='ANMF'){
      if(!animated||!animationHeader||size<24)fail('Quadro WebP animado inválido.',422);
      const x=b.readUIntLE(start,3)*2,y=b.readUIntLE(start+3,3)*2,w=b.readUIntLE(start+6,3)+1,h=b.readUIntLE(start+9,3)+1;
      if(x+w>width||y+h>height||(b[start+15]&0xfc))fail('Quadro WebP fora dos limites.',422);
      const frame=b.subarray(start+16,end),wrapped=Buffer.alloc(12+frame.length);wrapped.write('RIFF');wrapped.writeUInt32LE(wrapped.length-8,4);wrapped.write('WEBP',8);frame.copy(wrapped,12);
      // ANMF contains one static frame, never recursively nested animations.
      if(!['VP8 ','VP8L','ALPH'].includes(frame.toString('ascii',0,4)))fail('Quadro WebP não estático.',422);
      const decoded=webp(wrapped);if(decoded.width!==w||decoded.height!==h||decoded.animated)fail('Dimensões WebP inconsistentes.',422);
      frames++;duration+=Math.max(20,b.readUIntLE(start+12,3));pixels+=w*h;
      if(frames>150||duration>15000||pixels>32_000_000)fail('WebP animado limitado a 150 quadros, 15 segundos e 32 milhões de pixels acumulados.',422);
      image=true;
    }else if(type==='VP8 '){
      if(animated)fail('WebP animado exige quadros ANMF.',422);
      if(size<10 || (b[start]&1)!==0 || b.toString('hex',start+3,start+6)!=='9d012a')fail('Quadro WebP inválido.',422);
      const w=b.readUInt16LE(start+6)&0x3fff,h=b.readUInt16LE(start+8)&0x3fff;
      if(width&&(width!==w||height!==h))fail('Dimensões WebP inconsistentes.',422);
      width=w;height=h;image=true;
    }else if(type==='VP8L'){
      if(animated)fail('WebP animado exige quadros ANMF.',422);
      if(size<5||b[start]!==0x2f)fail('Quadro WebP inválido.',422);
      const bits=b.readUInt32LE(start+1),w=(bits&0x3fff)+1,h=((bits>>>14)&0x3fff)+1;
      if(bits>>>29 || (width&&(width!==w||height!==h)))fail('Quadro WebP inconsistente.',422);
      width=w;height=h;image=true;
    }else if(!['ALPH','ICCP','EXIF','XMP '].includes(type))fail('Chunk WebP não suportado.',422);
    at=end+(size%2);
  }
  if(at!==b.length||!image)fail('WebP incompleto.',422);
  return {...dimensions(width,height),...(animated?{animated:true}:{})};
}
function gif(b: Buffer) {
  if(b.length>1024*1024||b.length<14)fail('GIF excede 1 MiB ou está truncado.',413);
  const width=b.readUInt16LE(6),height=b.readUInt16LE(8);dimensions(width,height);
  let at=13+(b[10]&0x80?3*(2**((b[10]&7)+1)):0),frames=0,duration=0,decodedPixels=0;
  const subblocks=()=>{let total=0;while(true){if(at>=b.length)fail('GIF truncado.',422);const length=b[at++];if(!length)return total;if(at+length>b.length)fail('GIF truncado.',422);total+=length;at+=length;}};
  while(at<b.length){
    const marker=b[at++];
    if(marker===0x3b){if(at!==b.length||!frames)fail('Final GIF inválido.',422);return dimensions(width,height);}
    if(marker===0x21){
      const label=b[at++];
      if(label===0xf9){if(at+6>b.length||b[at]!==4||b[at+5]!==0)fail('Controle GIF inválido.',422);duration+=Math.max(b.readUInt16LE(at+2)*10,20);at+=6;}
      else if([0xfe,0xff,0x01].includes(label))subblocks();else fail('Extensão GIF inválida.',422);
    }else if(marker===0x2c){
      if(at+9>b.length)fail('Quadro GIF truncado.',422);
      const left=b.readUInt16LE(at),top=b.readUInt16LE(at+2),w=b.readUInt16LE(at+4),h=b.readUInt16LE(at+6),packed=b[at+8];
      if(!w||!h||left+w>width||top+h>height)fail('Quadro GIF fora dos limites.',422);
      at+=9;if(packed&0x80)at+=3*(2**((packed&7)+1));
      const lzw=b[at++];if(lzw<2||lzw>8||!subblocks())fail('Dados GIF inválidos.',422);
      frames++;decodedPixels+=w*h;if(frames>150||duration>15000||decodedPixels>32_000_000)fail('GIF limitado a 150 quadros, 15 segundos e 32 milhões de pixels acumulados.',422);
    }else fail('Estrutura GIF inválida.',422);
  }
  return fail('GIF sem terminador.',422);
}
export function inspectImage(bytes: Uint8Array, declaredType: string, purpose: 'logo'|'banner') {
  const b=Buffer.from(bytes);
  if(b.length>(purpose==='logo'?256*1024:IMAGE_LIMIT)||b.length<12)fail('Tamanho de imagem inválido.',413);
  let contentType: string, shape: {width:number;height:number;animated?:boolean};
  if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'){contentType='image/png';shape=png(b);}
  else if(b[0]===0xff&&b[1]===0xd8){contentType='image/jpeg';shape=jpeg(b);}
  else if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){contentType='image/webp';shape=webp(b);}
  else if(['GIF87a','GIF89a'].includes(b.toString('ascii',0,6))){contentType='image/gif';shape=gif(b);}
  else return fail('Arquivo não é JPEG, PNG, WebP ou GIF válido. Vídeos não habilitados.',415);
  if(declaredType!==contentType)fail('MIME declarado difere do conteúdo.',415);
  return {contentType,...shape,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')};
}
export async function readLimited(req: Request, limit: number): Promise<Uint8Array> {
  const declared=req.headers.get('content-length');
  if(declared && (!/^\d+$/.test(declared)||Number(declared)>limit))fail('Corpo acima do limite.',413);
  const reader=req.body?.getReader();if(!reader)return fail('Corpo obrigatório.');
  const chunks:Uint8Array[]=[];let size=0;
  try { while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();fail('Corpo acima do limite.',413);}chunks.push(value);} }
  finally {reader.releaseLock();}
  return Buffer.concat(chunks);
}
