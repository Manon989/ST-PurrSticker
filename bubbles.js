// Only explicit message markers are decorated, including text split by HTML formatting.
const pattern=()=>/⟦ps-chat:([LR])\|([^⟦⟧\r\n]{1,60})⟧([^⟦⟧]*?)⟦\/ps-chat⟧/g;
const NAME_PROTOCOLS={
 both:{
  format:'网名（真名）',
  left:'月亮不睡觉（陈明）',right:'草莓奶糖（林夏）',
  rule:'名称替换为当前角色，括号内仅填角色真名。'
 },
 nick:{
  format:'网名',
  left:'月亮不睡觉',right:'草莓奶糖',
  rule:'标头仅填当前角色的网名。'
 },
 real:{
  format:'真名',
  left:'陈明',right:'林夏',
  rule:'标头仅填当前角色的真名。'
 }
};
export function bubblePrompt(opts){
 const mode=bubbleOptions(opts).nameMode, names=NAME_PROTOCOLS[mode];
 return `【聊天气泡】

原预设排版与标签优先。正文、小剧场、番外各场景按媒介独立排版：普通文本的一对一私聊、私信、短信使用下方气泡；论坛、群聊、社交动态、弹幕及专属排版场景沿用原格式。

格式：⟦ps-chat:方向|${names.format}⟧消息内容⟦/ps-chat⟧

示例：
⟦ps-chat:L|${names.left}⟧今天有空吗？⟦/ps-chat⟧
⟦ps-chat:R|${names.right}⟧有呀！⟦/ps-chat⟧

- L 为对话另一方，R 为主控角色；${names.rule}
- 气泡仅包裹发出的消息，对话保持日常称呼；如涉及叙述部分，则置于气泡外并使用第三人称。`;
}
export const THEMES={pink:['#F2E4E8','#DCB0BE','#67434F','#593440'],cream:['#EFE5D8','#D5B39B','#654C3D','#51382C'],green:['#E4EAE0','#91A695','#435849','#233D2B'],purple:['#EDE7F3','#C3B0D8','#645570','#49365D'],ink:['#EAEAEA','#363638','#333333','#FFFFFF']};
export const DEFAULT_BUBBLE={theme:'pink',nameMode:'both',opacity:100,radius:18,spacing:10,custom:[...THEMES.pink]};
export function bubbleOptions(value){const x={...DEFAULT_BUBBLE,...value};return {...x,theme:Object.hasOwn(THEMES,x.theme)||x.theme==='custom'?x.theme:'pink',nameMode:['both','nick','real'].includes(x.nameMode)?x.nameMode:'both',opacity:Math.max(0,Math.min(100,Number(x.opacity)||0)),radius:Math.max(4,Math.min(32,Number(x.radius)||18)),spacing:Math.max(0,Math.min(24,Number(x.spacing)||0)),custom:DEFAULT_BUBBLE.custom.map((v,i)=>/^#[0-9a-f]{6}$/i.test(x.custom?.[i])?x.custom[i]:v)};}
export function splitName(value){const name=String(value).trim();const m=name.match(/^(.+?)\s*[（(]([^（）()]+)[）)]$/);return m?[m[1].trim(),m[2].trim()]:[name,''];}
export function applyBubbleStyle(root,opts){const x=bubbleOptions(opts),colors=x.theme==='custom'?x.custom:THEMES[x.theme];const alpha=Math.round(x.opacity*255/100).toString(16).padStart(2,'0');['--ps-left-bg','--ps-right-bg','--ps-left-ink','--ps-right-ink'].forEach((k,i)=>root.style.setProperty(k,colors[i]+(i<2?alpha:'')));root.style.setProperty('--ps-radius',x.radius+'px');root.style.setProperty('--ps-spacing',x.spacing+'px');root.dataset.psNames=x.nameMode;}
export function nameNode(value){const name=document.createElement('span');name.className='ps-bubble-name';const [nick,real]=splitName(value);const n=document.createElement('span');n.className='ps-nick';n.textContent=nick;name.append(n);if(real){name.classList.add('ps-has-real');const r=document.createElement('span');r.className='ps-real';r.textContent='（'+real+'）';const plain=document.createElement('span');plain.className='ps-real-only';plain.textContent=real;name.append(r,plain);}return name;}
const BUBBLE_SKIP='pre,code,script,style,textarea,button,a,iframe,.ps-bubble-row,.ps-panel,.mes_reasoning,.mes_reasoning_details,[contenteditable=true]';
const BUBBLE_BOUNDARY='div,section,article,aside,header,footer,li,blockquote,td,th,dd,dt,details,summary,table,ul,ol,h1,h2,h3,h4,h5,h6,hr,img,svg,video,audio,input';
function bubbleRuns(root){
 const runs=[];let run={text:'',parts:[]};
 const flush=()=>{if(run.parts.length)runs.push(run);run={text:'',parts:[]};};
 const line=()=>{if(run.text&&!run.text.endsWith('\n'))run.text+='\n';};
 function walk(node){
  if(node.nodeType===3){const text=node.nodeValue;if(text){run.parts.push({node,start:run.text.length,end:run.text.length+text.length});run.text+=text;}return;}
  if(node.nodeType!==1)return;
  if(node!==root&&node.matches(BUBBLE_SKIP)){flush();return;}
  if(node.tagName==='BR'){line();return;}
  const boundary=node!==root&&node.matches(BUBBLE_BOUNDARY),paragraph=node.tagName==='P';
  if(boundary)flush();else if(paragraph)line();
  for(const child of node.childNodes)walk(child);
  if(boundary)flush();else if(paragraph)line();
 }
 walk(root);flush();return runs;
}
export function renderBubbles(root,enabled,opts){
 if(!root)return;
 applyBubbleStyle(root,opts);
 for(const row of root.querySelectorAll('.ps-bubble-row'))row.classList.toggle('ps-bubble-on',!!enabled);
 if(!root.textContent.includes('ps-chat:'))return;
 for(const run of bubbleRuns(root)){
  const matches=[...run.text.matchAll(pattern())].filter(m=>m[3].trim());
  for(const m of matches.reverse()){
   const start=m.index,end=start+m[0].length;
   const first=run.parts.find(p=>p.start<=start&&start<p.end),last=run.parts.find(p=>p.start<end&&end<=p.end);
   if(!first||!last||!root.contains(first.node)||!root.contains(last.node))continue;
   const row=document.createElement('span');row.className='ps-bubble-row '+(m[1]==='R'?'ps-bubble-right':'ps-bubble-left')+(enabled?' ps-bubble-on':'');
   const body=document.createElement('span');body.className='ps-bubble-body';body.textContent=m[3];row.append(nameNode(m[2]),body);
   const range=document.createRange();range.setStart(first.node,start-first.start);range.setEnd(last.node,end-last.start);range.deleteContents();range.insertNode(row);
  }
 }
}
