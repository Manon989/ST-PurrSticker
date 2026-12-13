// XML-like response region rules, independent of character management tags.
const NAME='[\\p{L}_][\\p{L}\\p{N}_.:-]*';
const NAME_RE=new RegExp('^'+NAME+'$','u');
export function parseTags(value){
 const parts=Array.isArray(value)?value:String(value??'').split(/[\s,，、;；]+/);
 return [...new Set(parts.map(x=>String(x).trim().replace(/^<\/?|\/?\s*>$/g,'').toLowerCase()).filter(x=>NAME_RE.test(x)))];
}
export const normalizeRule=r=>({white:parseTags(r?.white),black:parseTags(r?.black)});
export function allows(rule,stack){const {white,black}=normalizeRule(rule);return !black.some(x=>stack.includes(x))&&(!white.length||white.some(x=>stack.includes(x)));}
export function markerPermissions(raw,rule){
 const result=new Map(),stack=[]; const r=normalizeRule(rule);
 const token=new RegExp('<!--[\\s\\S]*?(?:-->|$)|<(\\/?)('+NAME+')(?=[\\s/>])(?:[^<>"\']|"[^"]*"|\'[^\']*\')*>|\\[sticker:([a-z0-9_-]{1,80})\\]','giu');
 for(const m of String(raw??'').matchAll(token)){
  if(m[3]){const id=m[3].toLowerCase(),a=result.get(id)||[];a.push(allows(r,stack));result.set(id,a);continue;}
  if(!m[2])continue; const tag=m[2].toLowerCase();
  if(m[1]){const i=stack.lastIndexOf(tag);if(i!==-1)stack.length=i;}
  else if(!/\/\s*>$/.test(m[0])&&!['br','hr','img','input','meta','link','wbr','area','base','col','embed','param','source','track'].includes(tag))stack.push(tag);
 }
 return result;
}
// The display may omit regions through regex rules. If marker occurrence counts differ,
// only allow IDs whose raw occurrences are unanimously permitted.
export function visiblePermission(rawFlags,visibleCount,index){if(!rawFlags?.length)return false;if(rawFlags.every(Boolean))return true;if(rawFlags.every(x=>!x))return false;return rawFlags.length===visibleCount&&rawFlags[index]===true;}

// Generation-time instructions: use the original response structure, not a rendering filter.
export function generationRegionPrompt(rule){
 const {white,black}=normalizeRule(rule);
 const fmt=a=>a.map(x=>`<${x}>…</${x}>`).join('、');
 if(!white.length&&!black.length)return '';
 const lines=['【表情包输出位置约束（仅约束表情标记，不改变原有正文结构）】'];
 if(white.length)lines.push(`白名单：${fmt(white)}。只允许在已打开且尚未关闭的任一白名单标签内部生成表情包标记。所有白名单标签之外（包括开头、结尾、标签之间和标签属性内）均不得生成表情包标记。`);
 if(black.length)lines.push(`黑名单：${fmt(black)}。其内部一律不得生成表情包标记，包括任意深度的嵌套内容；即使同时处于白名单内部也禁止。`);
 lines.push('黑名单优先。不得为了发送表情而新增、移动、提前关闭或改写预设已有标签。');
 lines.push('生成每个表情标记之前先判断当前位置是否符合名单；不符合或无法确认时直接省略表情，不要生成标记、占位符或图片链接，也不要把表情挪到其他不允许的位置。即使想单独发送表情，也必须遵守上述约束。若本轮没有符合条件的区域，则整轮不生成任何表情包标记。');
 lines.push('输出前自行检查表情标记的位置，确保没有违规标记；不要输出检查过程或上述规则。');
 return lines.join('\n');
}
