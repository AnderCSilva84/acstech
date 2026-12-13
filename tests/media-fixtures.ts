// Tiny structural fixtures, never distributed as commercial content.
const box=(type:string,...parts:Buffer[])=>{const data=Buffer.concat(parts),header=Buffer.alloc(8);header.writeUInt32BE(data.length+8);header.write(type,4);return Buffer.concat([header,data]);};
export function mp4Fixture(){
 const mvhd=Buffer.alloc(20);mvhd.writeUInt32BE(1000,12);mvhd.writeUInt32BE(1000,16);
 const handler=Buffer.alloc(12);handler.write('vide',8);
 const visual=Buffer.alloc(78);visual.writeUInt16BE(32,24);visual.writeUInt16BE(16,26);
 const stsdHeader=Buffer.alloc(8);stsdHeader.writeUInt32BE(1,4);
 const stsd=box('stsd',stsdHeader,box('avc1',visual,box('avcC',Buffer.from([1,66,0,30,255,225,0]))));
 return Buffer.concat([box('ftyp',Buffer.from('isom\0\0\0\0isom','binary')),box('moov',box('mvhd',mvhd),box('trak',box('mdia',box('hdlr',handler),box('minf',box('stbl',stsd))))),box('mdat',Buffer.from([0,0,0,1,101]))]);
}
function size(value:number){if(value<127)return Buffer.from([0x80|value]);if(value<16383)return Buffer.from([0x40|(value>>8),value&255]);throw Error('Fixture too large');}
const element=(id:string,...data:Buffer[])=>{const bytes=Buffer.concat(data);return Buffer.concat([Buffer.from(id,'hex'),size(bytes.length),bytes]);};
export function webmFixture(){
 const duration=Buffer.alloc(8);duration.writeDoubleBE(1000);
 return Buffer.concat([element('1a45dfa3',element('4282',Buffer.from('webm'))),element('18538067',element('1549a966',element('4489',duration)),element('1654ae6b',element('ae',element('83',Buffer.from([1])),element('86',Buffer.from('V_VP8')),element('e0',element('b0',Buffer.from([32])),element('ba',Buffer.from([16]))))),element('1f43b675',element('a3',Buffer.from([0x81,0,0,0x80,1,2,3,4]))))]);
}
export function animatedWebpFixture(){
 const chunk=(type:string,data:Buffer)=>{const head=Buffer.alloc(8);head.write(type);head.writeUInt32LE(data.length,4);return Buffer.concat([head,data,data.length%2?Buffer.alloc(1):Buffer.alloc(0)]);};
 const vp8l=Buffer.from([0x2f,0,0,0,0,0]); // One-pixel static frame header.
 const header=Buffer.alloc(10);header[0]=2;
 const frame=Buffer.alloc(16);frame.writeUIntLE(100,12,3);
 const payload=Buffer.concat([chunk('VP8X',header),chunk('ANIM',Buffer.alloc(6)),chunk('ANMF',Buffer.concat([frame,chunk('VP8L',vp8l)])),chunk('ANMF',Buffer.concat([frame,chunk('VP8L',vp8l)]))]);
 const riff=Buffer.alloc(12);riff.write('RIFF');riff.writeUInt32LE(payload.length+4,4);riff.write('WEBP',8);return Buffer.concat([riff,payload]);
}
