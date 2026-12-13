// DOCX is a ZIP containing WordprocessingML. Read only the main document and
// its hyperlinks; never execute macros or fetch external Word relationships.
const MAX_DOCX=20*1024*1024, MAX_XML=8*1024*1024;
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const P='http://schemas.openxmlformats.org/package/2006/relationships';
const utf8=new TextDecoder();
export function safeRemoteUrl(value){try{const u=new URL(String(value));return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname&&u.href.length<=4096?u.href:'';}catch{return '';}}
async function readParts(file){
 if(file.size>MAX_DOCX)throw Error('DOCX 不能超过 20 MB');
 const bytes=new Uint8Array(await file.arrayBuffer()), dv=new DataView(bytes.buffer);
 const u16=o=>dv.getUint16(o,true),u32=o=>dv.getUint32(o,true);
 let end=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0||u16(end+4)||u16(end+6))throw Error('不是有效的普通 DOCX 文件');
 const count=u16(end+10), cdSize=u32(end+12), cdStart=u32(end+16);let p=cdStart;
 if(count===65535||cdStart+cdSize>end)throw Error('不支持该 DOCX 压缩格式');
 const parts={};
 for(let i=0;i<count;i++){
  if(p+46>end||u32(p)!==0x02014b50)throw Error('DOCX 压缩目录损坏');
  const flags=u16(p+8),method=u16(p+10),compressed=u32(p+20),size=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),offset=u32(p+42);
  if(p+46+n+extra+comment>end)throw Error('DOCX 压缩目录损坏');
  const name=utf8.decode(bytes.subarray(p+46,p+46+n));p+=46+n+extra+comment;
  if(!['word/document.xml','word/_rels/document.xml.rels'].includes(name))continue;
  if(flags&1||size>MAX_XML||offset+30>cdStart||u32(offset)!==0x04034b50)throw Error('DOCX 已加密、过大或损坏');
  const start=offset+30+u16(offset+26)+u16(offset+28);if(start+compressed>cdStart)throw Error('DOCX 文件内容损坏');
  const raw=bytes.subarray(start,start+compressed);let output;
  if(method===0)output=raw;
  else if(method===8){
   let stream;try{stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}catch{throw Error('当前浏览器不支持 DOCX 解压，请更新 WebView 或使用新版浏览器');}
   const reader=stream.getReader(),chunks=[];let total=0;try{while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>MAX_XML||total>size)throw Error('DOCX 解压内容过大');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
   output=new Uint8Array(total);let at=0;for(const c of chunks){output.set(c,at);at+=c.length;}
  }else throw Error('不支持该 DOCX 压缩算法');
  if(output.length!==size)throw Error('DOCX 解压长度不匹配');parts[name]=utf8.decode(output);
 }
 if(!parts['word/document.xml'])throw Error('没有找到 Word 正文');return parts;
}
function xml(text){const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('Word XML 无法解析');return doc;}
function paragraphs(parts){const relations=new Map();if(parts['word/_rels/document.xml.rels'])for(const node of xml(parts['word/_rels/document.xml.rels']).getElementsByTagNameNS(P,'Relationship')){if(node.getAttribute('Type')?.endsWith('/hyperlink')&&node.getAttribute('TargetMode')==='External')relations.set(node.getAttribute('Id'),safeRemoteUrl(node.getAttribute('Target')));}
 const doc=xml(parts['word/document.xml']);
 function text(node){if(node.nodeType!==1)return '';if(node.namespaceURI===W){if(node.localName==='t')return node.textContent;if(['br','cr','tab'].includes(node.localName))return '\n';if(node.localName==='hyperlink'){const target=relations.get(node.getAttributeNS(R,'id'));const shown=Array.from(node.children,text).join('');if(target)return /https?:\/\//i.test(shown)?target:shown.trim()?`${shown.replace(/[：:]\s*$/,'')}：${target}`:target;return shown;}}return Array.from(node.children,text).join('');}
 return Array.from(doc.getElementsByTagNameNS(W,'p'),text);
}
// One named entry per paragraph, optionally with the URL on following lines.
// Word's visual wrapping does not introduce new paragraphs; explicit breaks
// in long image URLs are joined here. Exact aliases are retained by importer.
export function parseEntries(lines){
 const entries=[], skipped=[];let pending=null;
 const flush=()=>{if(!pending)return;const name=pending.name.trim();const raw=pending.url.replace(/\s+/g,'');const url=safeRemoteUrl(raw);if(name&&url)entries.push({name,url});else skipped.push(name||raw||'无名称条目');pending=null;};
 for(const line of lines.flatMap(x=>String(x).split(/\r?\n/))){const s=line.trim();if(!s)continue;
  const match=s.match(/^(.+?)[：:]\s*(https?:\/\/.*)?$/i);
  if(match&&!/^https?:\/\//i.test(s)){flush();pending={name:match[1],url:match[2]||''};continue;}
  if(pending&&/^https?:\/\//i.test(s)&&!pending.url){pending.url=s;continue;}
  if(pending&&pending.url&&/^[A-Za-z0-9%_./?&=+#~!$'(),;:@\-]+$/.test(s)&&!/^https?:\/\//i.test(s)&&!/(?:\.(?:jpe?g|png|gif|webp|avif|bmp))(?:[?#].*)?$/i.test(pending.url)){pending.url+=s;continue;}
  if(/^https?:\/\//i.test(s)){flush();skipped.push('缺少表情名称：'+s);continue;}
  if(pending&&!pending.url){flush();}else if(pending)flush();
 }
 flush();return {entries,skipped};
}
export async function parseDocx(file){return parseEntries(paragraphs(await readParts(file)));}
