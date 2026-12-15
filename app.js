const $=s=>document.querySelector(s), feed=$('#feed'), status=$('#status'), filters=$('#filters'), topicList=$('#topic-list'), topicStatus=$('#topic-status');
const cats=['全部','AI 工具','开发工具','基础设施'];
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
const state=a=>!readVersions.has(a.id)?'新消息':readVersions.get(a.id)!==revision(a)?'有更新':'已读';
function toggle(el,on){el.setAttribute('aria-pressed',String(on));}
function remember(a){readVersions.set(a.id,revision(a));saveLocal('radar-read-v1',[...readVersions].slice(-1000));}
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
 const selected=items.filter(a=>(category==='全部'||a.category===category)&&(!savedOnly||favorites.has(a.id))&&(!unreadOnly||state(a)!=='已读')&&(!activeTopic||itemText(a).includes(normalize(activeTopic)))&&(!$('#q').value.trim()||itemText(a).includes(normalize($('#q').value))));
 const unread=selected.filter(a=>state(a)!=='已读').length;
 status.textContent=selected.length?'共 '+selected.length+' 条 · '+unread+' 条新消息或更新':unreadOnly?'暂时没有新的变化。':savedOnly?'没有符合条件的收藏。':'没有符合条件的新闻。';
 const old=document.activeElement?.dataset.articleAction;feed.replaceChildren();
 let last='';
 for(const a of selected){
  if(last!==a.date){last=a.date;feed.append(node('h2',last,'day'));}
  const marker=state(a), article=node('article'), meta=node('div',a.category+' · '+a.source,'meta');
  if(marker!=='已读')meta.append(node('span',marker,'revision'));
  article.append(meta,node('h3',a.title),node('p',a.summary),node('p',a.why,'why'));
  const bottom=node('div','','bottom'), link=node('a','查看来源'), keep=node('button',favorites.has(a.id)?'已收藏':'收藏'), mark=node('button',marker==='已读'?'设为未读':'标为已读');
  link.href=a.url;link.target='_blank';link.rel='noopener noreferrer';keep.type=mark.type='button';toggle(keep,favorites.has(a.id));
  keep.dataset.articleAction='keep:'+a.url;mark.dataset.articleAction='read:'+a.url;
  keep.onclick=()=>{if(favorites.has(a.id))favorites.delete(a.id);else favorites.add(a.id);saveLocal('radar-favorites',[...favorites]);render();};
  mark.onclick=()=>{if(marker==='已读'){readVersions.delete(a.id);saveLocal('radar-read-v1',[...readVersions]);}else remember(a);render();if(unreadOnly&&marker!=='已读')$('#unread').focus();};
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

const projects=[
 ['ollama/ollama','Ollama','AI 工具'],['ggml-org/llama.cpp','llama.cpp','AI 工具'],['openai/codex','Codex','AI 工具'],
 ['astral-sh/uv','uv','开发工具'],['oven-sh/bun','Bun','开发工具'],['denoland/deno','Deno','开发工具'],['rust-lang/rust','Rust','开发工具'],
 ['kubernetes/kubernetes','Kubernetes','基础设施']
];
const cacheKey='delta-brief-real-releases-v1';
const banner=$('#demo-state'), refreshButton=$('#refresh');
const labels={ 'AI 工具':'适合正在使用该 AI 工具的人参考。', '开发工具':'如果你在用这个工具，升级前可核对兼容性和修复。', '基础设施':'如果你维护相关环境，升级前建议查看变更与兼容性。' };
function getSummary(body){
 if(typeof body!=='string')return '';
 const simplified=body.replace(/<!--[^]*?-->/g,'').replace(/\r/g,'');
 const lines=simplified.split('\n').map(v=>v.trim().replace(/^[-*]\s+/,'').replace(/!?\[([^\]]*)\]\([^)]+\)/g,'$1').replace(/[*`_]/g,'').trim());
 const candidate=lines.find(v=>v.length>28&&!/^(#|https?:|>|!|<|full changelog|new contributors|compare|\|)/i.test(v));
 return candidate?candidate.slice(0,180)+(candidate.length>180?'…':''):'';
}
async function getRelease([repo,name,category]){
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),8000);
 try{
  const response=await fetch('https://api.github.com/repos/'+repo+'/releases/latest',{headers:{Accept:'application/vnd.github+json'},signal:controller.signal});
  if(!response.ok)throw Error('GitHub '+response.status);
  const m=await response.json(), date=String(m.published_at).slice(0,10), u=new URL(m.html_url);
  if(m.draft||m.prerelease||typeof m.tag_name!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||u.origin!=='https://github.com'||!u.pathname.toLowerCase().startsWith('/'+repo.toLowerCase()+'/releases/tag/'))throw Error('Unexpected release');
  const notes=getSummary(m.body);
  return {id:repo,date,category,source:name,title:name+' '+m.tag_name,summary:notes?'发布说明摘录：'+notes:'官方已发布此正式版本。',why:labels[category],url:u.href};
 }finally{clearTimeout(timer);}
}
function display(rows){
 items=rows.sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title));loaded=true;render();
}
async function refresh(force=false){
 if(refreshButton.disabled)return;
 const cached=readLocal(cacheKey,{});
 if(Array.isArray(cached.items)&&cached.items.length){
  display(cached.items);
  if(!force&&cached.complete&&Date.now()-cached.checked<900000){banner.textContent='使用最近一次抓取到的官方记录。';return;}
 }
 refreshButton.disabled=true;banner.textContent='正在读取 GitHub 官方发布…';
 try{
  const results=await Promise.allSettled(projects.map(getRelease));
  const successful=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
  const byId=new Map((Array.isArray(cached.items)?cached.items:[]).map(a=>[a.id,a]));
  for(const a of successful)byId.set(a.id,a);
  const rows=[...byId.values()];
  if(rows.length)display(rows);else status.textContent='暂时读不到发布记录。请稍后刷新。';
  const remaining=projects.length-successful.length;
  if(successful.length)saveLocal(cacheKey,{items:rows,complete:!remaining,checked:Date.now()});
  banner.textContent=successful.length?(remaining?'已更新 '+successful.length+' 个项目；'+remaining+' 个暂未更新（有缓存则保留）。':'已刷新 '+successful.length+' 个项目的官方发布。'):(rows.length?'GitHub 暂时无法读取；以下是上次成功抓取的结果。':'GitHub 暂时无法读取，可能是网络或接口频率限制。');
 }finally{refreshButton.disabled=false;}
}
refreshButton.onclick=()=>refresh(true);
render();refresh();

