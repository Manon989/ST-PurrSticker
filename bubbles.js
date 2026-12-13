// Only our explicit, single-line message format is decorated. Never infer bubbles from prose.
const pattern=()=>/⟦ps-chat:([LR])\|([^⟦⟧\r\n]{1,60})⟧([^⟦⟧\r\n]*?)⟦\/ps-chat⟧/g;
export function bubblePrompt(chat=[]){
 const names=new Map();for(const msg of chat.slice(-120)){for(const m of String(msg?.mes||'').matchAll(pattern())){const [nick,real]=splitName(m[2]);if(real&&nick)names.set(real,nick);}}
 const known=[...names].slice(-20).map(([real,nick])=>`${nick}（${real}）`).join('、');
 return `【可选聊天气泡美化 · 按场景自主判断】
开启美化只是授予使用权限，不代表每轮或每个小剧场都必须使用。生成每个独立场景、番外或小剧场前，先根据其实际交流形式与预设要求判断，不要仅凭出现手机、聊天、消息、网名或“小剧场”等词就启用气泡。
仅允许：明确的一对一私人即时聊天、私信、短信，且原预设没有要求另一种专属排版。
禁止：论坛帖子、楼层回复、评论区、弹幕、社交动态、群聊（含群聊番外、多人聊天记录、群组讨论）、聊天室、公告、新闻、普通面对面对话或小说叙事、已有专属格式的组件。上述场景中的每一条发言都不得生成任何 ps-chat 开闭标记，即使它看起来像聊天消息也不例外。群聊内两个人轮流说话仍属于群聊。保留原预设要求的排版，不把群聊拆成私聊来套用气泡。
同一轮包含多种场景时，各区域独立判断；例如正文后有私聊和论坛两个小剧场，只允许私聊部分使用气泡，论坛部分完全不输出气泡标记。无法确认是一对一私聊时直接不用。禁止气泡不等于禁止表情包：表情标记仍按独立的表情包规则、场景及标签名单使用，不得为了表情包额外套气泡。
仅在符合条件的私聊区域使用以下纯文本格式，每条消息单独一行：
⟦ps-chat:L|网名（真名）⟧消息文字⟦/ps-chat⟧
⟦ps-chat:R|网名（真名）⟧消息文字⟦/ps-chat⟧
发送者有网名时写为“网名（真名）”，没有网名就直接写姓名；根据角色设定与时代背景选择网名，同一存档沿用已有网名，只有剧情明确改名时才更换。不同私聊场景可使用不同 NPC 的姓名，单个私聊仅有两位参与者；勿凭空添加身份。${known?`近期聊天已使用的昵称（仅供沿用）：${known}。`:``}
L 表示对方（角色或其他NPC），R 表示用户控制的主角。只排版已有的聊天内容，不替用户编造其未提供的发言或行动。表情标记可作为消息的全部内容或和文字一起出现，但仍必须遵守表情包目录及正文标签名单。若有名单限制，不要在不允许区域使用气泡格式。保留原有预设的外层标签、章节和普通叙述，不要在思维链、状态栏、总结、代码块等区域使用此格式。不要为了气泡新增聊天情节；不需要时不使用。每条气泡必须在同一行闭合，不使用 Markdown 或 HTML，不嵌套气泡，不添加代码围栏。如果预设已要求专用聊天格式，则优先原格式，不要混套。`}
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
