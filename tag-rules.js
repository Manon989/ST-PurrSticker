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
export function generationRegionPrompt(rule, subject='表情包'){
 const {white,black}=normalizeRule(rule);
 const fmt=a=>a.map(x=>`<${x}>…</${x}>`).join('、');
 if(!white.length&&!black.length)return '';
 const lines=[`【${subject}生效区域】`];
 if(white.length)lines.push(`白名单：${fmt(white)}。生效范围为原有白名单标签的内容区域。`);
 else lines.push('初始范围为原有输出内容区域。');
 if(black.length)lines.push(`黑名单：${fmt(black)}。生效范围为初始允许区域扣除上述标签及其全部嵌套内容后的剩余区域，黑名单优先。`.replace('初始允许区域',white.length?'白名单区域':'初始区域'));
 lines.push(`${subject}标记位于生效区域内，其他区域沿用原预设格式。`);
 return lines.join('\n');
}
