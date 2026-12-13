// Only our explicit, single-line message format is decorated. Never infer bubbles from prose.
const pattern=()=>/⟦ps-chat:([LR])\|([^⟦⟧\r\n]{1,60})⟧([^⟦⟧\r\n]*?)⟦\/ps-chat⟧/g;
const NAME_PROTOCOLS={
 both:{
  rule:'发送者名称使用「网名（真名）」格式。括号内填写该角色的真实姓名；只有一种已知称呼时，直接使用该称呼。',
  left:'月亮不睡觉（小明）',right:'草莓奶糖（小红）'
 },
 nick:{
  rule:'发送者名称仅填写该角色在当前聊天中的网名或昵称，直接使用名称，不添加真名或括号。角色没有已知网名时，沿用当前场景已有称呼。',
  left:'月亮不睡觉',right:'草莓奶糖'
 },
 real:{
  rule:'发送者名称仅填写该角色的真实姓名，直接使用姓名，不添加网名或括号。真实姓名尚未设定时，沿用角色已有称呼。',
  left:'小明',right:'小红'
 }
};
export function bubblePrompt(opts){
 const mode=bubbleOptions(opts).nameMode, names=NAME_PROTOCOLS[mode];
 return `【聊天气泡协议】
场景适配：正文、小剧场与番外中的每个交流场景均独立采用与其媒介相符的排版。采用普通文本排版的一对一私聊、私信与短信时，使用下述气泡格式呈现每条消息。论坛、群聊、社交动态、弹幕及采用专属排版的场景沿用各自的消息格式。
聊天气泡用于角色通过电子设备实际发送的消息。面对面的语言交流及剧情互动沿用原有叙事格式。

【发送者名称】
${names.rule}
名称栏专门用于人物称呼；时间、日期、动作、神态、心理活动及旁白属于各自的叙事或时间区域，不写入发送者名称栏。括号在名称栏中仅用于标识真名。

【输出格式示例】
⟦ps-chat:L|${names.left}⟧今天有空吗？⟦/ps-chat⟧
⟦ps-chat:R|${names.right}⟧有呀！⟦/ps-chat⟧

L 对应对方，R 对应主控角色。示例人名仅用于说明格式，实际使用当前角色的称呼。气泡正文仅包含角色实际发送的文字或表情包标记。动作、神态、环境描写及心理活动沿用原有叙事结构，在气泡外呈现。每条气泡独立成行，使用一对完整标记，在同一行闭合。

原预设的排版与标签结构优先。表情包通常作为独立的一条消息发送；强化文字情绪时也使用单独的一组气泡标记包裹表情包，沿用同一发言者的名称与方向。`;
}
export const THEMES={pink:['#F2E4E8','#DCB0BE','#67434F','#593440'],cream:['#EFE5D8','#D5B39B','#654C3D','#51382C'],green:['#E4EAE0','#91A695','#435849','#233D2B'],purple:['#EDE7F3','#C3B0D8','#645570','#49365D'],ink:['#EAEAEA','#363638','#333333','#FFFFFF']};
export const DEFAULT_BUBBLE={theme:'pink',nameMode:'both',opacity:100,radius:18,spacing:10,custom:[...THEMES.pink]};
export function bubbleOptions(value){const x={...DEFAULT_BUBBLE,...value};return {...x,theme:Object.hasOwn(THEMES,x.theme)||x.theme==='custom'?x.theme:'pink',nameMode:['both','nick','real'].includes(x.nameMode)?x.nameMode:'both',opacity:Math.max(0,Math.min(100,Number(x.opacity)||0)),radius:Math.max(4,Math.min(32,Number(x.radius)||18)),spacing:Math.max(0,Math.min(24,Number(x.spacing)||0)),custom:DEFAULT_BUBBLE.custom.map((v,i)=>/^#[0-9a-f]{6}$/i.test(x.custom?.[i])?x.custom[i]:v)};}
export function splitName(value){const name=String(value).trim();const m=name.match(/^(.+?)\s*[（(]([^（）()]+)[）)]$/);return m?[m[1].trim(),m[2].trim()]:[name,''];}
export function applyBubbleStyle(root,opts){const x=bubbleOptions(opts),colors=x.theme==='custom'?x.custom:THEMES[x.theme];const alpha=Math.round(x.opacity*255/100).toString(16).padStart(2,'0');['--ps-left-bg','--ps-right-bg','--ps-left-ink','--ps-right-ink'].forEach((k,i)=>root.style.setProperty(k,colors[i]+(i<2?alpha:'')));root.style.setProperty('--ps-radius',x.radius+'px');root.style.setProperty('--ps-spacing',x.spacing+'px');root.dataset.psNames=x.nameMode;}
export function nameNode(value){const name=document.createElement('span');name.className='ps-bubble-name';const [nick,real]=splitName(value);const n=document.createElement('span');n.className='ps-nick';n.textContent=nick;name.append(n);if(real){name.classList.add('ps-has-real');const r=document.createElement('span');r.className='ps-real';r.textContent='（'+real+'）';const plain=document.createElement('span');plain.className='ps-real-only';plain.textContent=real;name.append(r,plain);}return name;}
export function renderBubbles(root,enabled,opts){
 if(!root)return;
 applyBubbleStyle(root,opts);
 const existing=root.querySelectorAll('.ps-bubble-row');
 for(const row of existing)row.classList.toggle('ps-bubble-on',!!enabled);
 if(!root.textContent.includes('⟦ps-chat:'))return;
 const skip='pre,code,script,style,textarea,button,a,.ps-bubble-row,.ps-panel,.mes_reasoning,.mes_reasoning_details,[contenteditable=true]';
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>!n.parentElement?.closest(skip)&&n.nodeValue.includes('⟦ps-chat:')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const n of nodes){const str=n.nodeValue;let pos=0;const f=document.createDocumentFragment();for(const m of str.matchAll(pattern())){
  if(!m[3].trim())continue;
  f.append(str.slice(pos,m.index));const row=document.createElement('span');row.className='ps-bubble-row '+(m[1]==='R'?'ps-bubble-right':'ps-bubble-left')+(enabled?' ps-bubble-on':'');
  const name=nameNode(m[2]);
  const body=document.createElement('span');body.className='ps-bubble-body';body.textContent=m[3];row.append(name,body);f.append(row);pos=m.index+m[0].length;
 }if(pos){f.append(str.slice(pos));n.replaceWith(f);}}
}
