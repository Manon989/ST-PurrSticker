// Only our explicit, single-line message format is decorated. Never infer bubbles from prose.
const pattern=()=>/⟦ps-chat:([LR])\|([^⟦⟧\r\n]{1,60})⟧([^⟦⟧\r\n]*?)⟦\/ps-chat⟧/g;
export function bubblePrompt(){
 return `【可选聊天气泡美化】
仅在原预设已经安排的一对一私聊、私信或短信中，且没有专属排版时，按需使用气泡。论坛、群聊番外、多人聊天、评论、社交动态、弹幕、普通叙事及已有专属格式的组件均不使用本插件的气泡标记。同一轮的不同场景独立判断，不确定时省略气泡。
只为原有的单条聊天消息添加以下标记，每条单独一行：
⟦ps-chat:L|发送者原有名称⟧消息内容⟦/ps-chat⟧
⟦ps-chat:R|发送者原有名称⟧消息内容⟦/ps-chat⟧
L 为对方，R 为主控角色。发送者名称完全沿用原预设或当前场景提供的称呼，不新增网名、真名、括号说明或身份信息，不改变原有称呼格式。气泡内部只放实际发送的消息文字或合规的表情包标记。
本插件只负责聊天气泡和表情包，不负责创作小剧场、旁白、动作、心理或额外对话，不要求任何额外的叙事格式。原预设自行生成的内容、括号、外层标签及结构保持原样，不将旁白或动作包进气泡。不得为了气泡新增聊天或替用户编造发言。
表情包独立遵守其目录与标签名单，不需要气泡也可使用。气泡同样遵守区域名单，不在思维链、总结、状态栏、代码块等区域使用。每条气泡同一行闭合，不嵌套，不添加代码围栏或额外 HTML。原预设格式优先。`;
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
