const $=s=>document.querySelector(s), feed=$('#feed'), status=$('#status'), filters=$('#filters'), topicList=$('#topic-list'), topicStatus=$('#topic-status');
const cats=['全部','模型','产品','价格','算力','研究','行业'];
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
const itemText=a=>normalize([a.title,a.summary,a.why,a.source,a.category].join(' '));
const revision=a=>JSON.stringify([a.title,a.summary,a.why]);
const readLocal=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const saveLocal=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const asArray=x=>Array.isArray(x)?x:[];
let items=[], loaded=false, category='全部', savedOnly=false, unreadOnly=false, activeTopic='';
const favorites=new Set(asArray(readLocal('radar-favorites',[])));
const readVersions=new Map(asArray(readLocal('radar-read-v1',[])).filter(x=>Array.isArray(x)&&x.length===2&&x.every(y=>typeof y==='string')));
let topics=asArray(readLocal('radar-topics-v1',[])).filter(t=>typeof t==='string'&&t.length<=32).slice(0,10);
let announcement='';
const node=(tag,text,className)=>{const el=document.createElement(tag);if(text)el.textContent=text;if(className)el.className=className;return el;};
const state=a=>!readVersions.has(a.url)?'新消息':readVersions.get(a.url)!==revision(a)?'有更新':'已读';
function toggle(el,on){el.setAttribute('aria-pressed',String(on));}
function remember(a){readVersions.set(a.url,revision(a));saveLocal('radar-read-v1',[...readVersions].slice(-1000));}
function renderTopics(){
 const old=document.activeElement?.dataset.topicKey;
 topicList.replaceChildren();
 for(const t of topics){
  const group=node('span','','topic-chip'), choose=node('button',t), remove=node('button','×');
  choose.type=remove.type='button';choose.dataset.topicKey='choose:'+t;remove.dataset.topicKey='remove:'+t;
  toggle(choose,t===activeTopic);remove.setAttribute('aria-label','移除关注：'+t);
  choose.onclick=()=>{activeTopic=activeTopic===t?'':t;announcement='';render();};
  remove.onclick=()=>{topics=topics.filter(x=>x!==t);if(activeTopic===t)activeTopic='';saveLocal('radar-topics-v1',topics);announcement='已移除：'+t;render();$('#topic-input').focus();};
  group.append(choose,remove);topicList.append(group);
 }
 if(old)for(const b of topicList.querySelectorAll('button'))if(b.dataset.topicKey===old)b.focus();
 topicStatus.textContent=announcement||(activeTopic?'正在看：'+activeTopic:'选一个关注词，快速查看相关新闻。关注和已读只保存在这台设备。');
}
function render(){
 for(const b of filters.children)toggle(b,b.textContent===category);
 toggle($('#saved'),savedOnly);toggle($('#unread'),unreadOnly);
 renderTopics();
 if(!loaded)return;
 const selected=items.filter(a=>(category==='全部'||a.category===category)&&(!savedOnly||favorites.has(a.url))&&(!unreadOnly||state(a)!=='已读')&&(!activeTopic||itemText(a).includes(normalize(activeTopic)))&&(!$('#q').value.trim()||itemText(a).includes(normalize($('#q').value))));
 const unread=selected.filter(a=>state(a)!=='已读').length;
 status.textContent=selected.length?'共 '+selected.length+' 条 · '+unread+' 条新消息或更新':unreadOnly?'暂时没有新的变化。':savedOnly?'没有符合条件的收藏。':'没有符合条件的新闻。';
 const old=document.activeElement?.dataset.articleAction;feed.replaceChildren();
 let last='';
 for(const a of selected){
  if(last!==a.date){last=a.date;feed.append(node('h2',last,'day'));}
  const marker=state(a), article=node('article'), meta=node('div',a.category+' · '+a.source,'meta');
  if(marker!=='已读')meta.append(node('span',marker,'revision'));
  article.append(meta,node('h3',a.title),node('p',a.summary),node('p','实际影响：'+a.why,'why'));
  const bottom=node('div','','bottom'), link=node('a','查看来源'), keep=node('button',favorites.has(a.url)?'已收藏':'收藏'), mark=node('button',marker==='已读'?'设为未读':'标为已读');
  link.href='#demo-source';keep.type=mark.type='button';toggle(keep,favorites.has(a.url));
  keep.dataset.articleAction='keep:'+a.url;mark.dataset.articleAction='read:'+a.url;
  keep.onclick=()=>{if(favorites.has(a.url))favorites.delete(a.url);else favorites.add(a.url);saveLocal('radar-favorites',[...favorites]);render();};
  mark.onclick=()=>{if(marker==='已读'){readVersions.delete(a.url);saveLocal('radar-read-v1',[...readVersions]);}else remember(a);render();if(unreadOnly&&marker!=='已读')$('#unread').focus();};
  bottom.append(link,mark,keep);article.append(bottom);feed.append(article);
 }
 if(old)for(const b of feed.querySelectorAll('button'))if(b.dataset.articleAction===old)b.focus();
}
$('#topic-form').addEventListener('submit',e=>{
 e.preventDefault();
 const input=$('#topic-input'), value=input.value.trim().replace(/\s+/g,' '), key=normalize(value);
 if(!key)return;
 const previous=topics.find(t=>normalize(t)===key);
 if(!previous&&topics.length>=10){announcement='最多关注 10 个关键词，请先移除一个。';renderTopics();return;}
 if(!previous){topics.push(value);saveLocal('radar-topics-v1',topics);}
 activeTopic=previous||value;input.value='';announcement='正在看：'+activeTopic;render();
});
for(const cat of cats){const b=node('button',cat);b.type='button';b.onclick=()=>{category=cat;render();};filters.append(b);}
$('#q').addEventListener('input',render);$('#saved').onclick=()=>{savedOnly=!savedOnly;render();};$('#unread').onclick=()=>{unreadOnly=!unreadOnly;render();};
async function refresh(){try{const data={items:demoItems.map(a=>simulated&&a.id==='price'?{...a,...demoPriceUpdate}:a)};if(!Array.isArray(data.items))throw Error();items=data.items;loaded=true;render();}catch{if(!loaded)status.textContent='暂时读不到新闻，请检查登录或稍后重开。';}}
let simulated=false;$('#simulate').onclick=()=>{simulated=true;$('#demo-state').textContent='已模拟：API 价格从 $5 降到 $3';refresh();};$('#rewind').onclick=()=>{simulated=false;$('#demo-state').textContent='原始示例（保留你的关注与已读记录）';refresh();};render();refresh();