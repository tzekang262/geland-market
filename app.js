'use strict';
(()=>{
const D=window.GE_CATALOG,$=id=>document.getElementById(id),norm=s=>String(s??'').normalize('NFKC').toLocaleLowerCase().trim(),han=s=>/[\u3400-\u9fff]/.test(s),storageKey='geland.market.personal.v1';
const C=window.GE_CORE.create(D),byId=C.byId,categories=new Map(C.categories.map(c=>[c.code,c]));
let state={mode:'default',names:{},aliases:{}},limit=40,suggestLimit=20,timer,nameCache=new Map();
try{state=C.sanitizeState(JSON.parse(localStorage.getItem(storageKey)||'null'))}catch(e){}
function save(){nameCache.clear();try{localStorage.setItem(storageKey,JSON.stringify(state));return true}catch(e){toast('瀏覽器儲存空間不足；本次資料仍可使用，請匯出備份。');return false}}
function toast(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3500)}
function el(tag,cls,txt){let n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function option(s,v){let n=el('option','',s);n.value=v;return n}
const label=x=>x?.label||'未分類';
function minor(){
  const before=$('minor').value,c=C.visibleCategories($('trade').checked).find(c=>c.code===$('major').value);
  $('minor').replaceChildren(option('全部細項',''));
  if(c)for(const s of c.children)$('minor').append(option(label(s),s.code));
  $('minor').value=c?.children.some(s=>s.code===before)?before:'';
  $('minor').disabled=!c||!c.children.length;
}
function rebuildCategories(){
  const before=$('major').value,visible=C.visibleCategories($('trade').checked);
  $('major').replaceChildren(option('全部分類',''));
  const market=el('optgroup'),other=el('optgroup');market.label='市場系列';other.label='其他原始分類';
  for(const c of visible)(c.market?market:other).append(option(label(c),c.code));
  $('major').append(market);if(other.children.length)$('major').append(other);
  $('major').value=visible.some(c=>c.code===before)?before:'';
  minor();
}
function names(x){if(!nameCache.has(x.id))nameCache.set(x.id,C.names(x,state));return nameCache.get(x.id)}
const tokens=s=>norm(s).split(/\s+/).filter(Boolean);
function score(x,ns,q,ts){return C.matchScore(ns,q,ts)}
const textId=x=>Number.isSafeInteger(x.tid)&&x.tid>0?x.tid:0;
const textOrder=(a,b)=>textId(b)-textId(a)||b.id-a.id;
function edit1(a,b){if(a===b)return false;if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,err=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++err>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++}return err+(i<a.length||j<b.length?1:0)===1}
function filtered(){let a=categories.get($('major').value),b=a?.children.find(s=>s.code===$('minor').value),t=$('trade').checked;return D.items.filter(x=>(!a||a.codes.includes(x.c1))&&(!b||b.pairs.some(([c1,c2])=>x.c1===c1&&x.c2===c2))&&(!t||x.tradable))}
function itemRow(x,ns,why){let row=el('article','item'),title=el('div','item-title'),g=el('span','glyph',({Weapon:'⚔',Armor:'◈',Acc:'♢',Costume:'✧',Consume:'▤',Etc:'◇',Relic:'✦',Artifact:'❖'})[x.c1]||'·'),text=el('div'),name=el('div','name',ns.primary||x.en||`物品 #${x.id}`);if(!ns.primary&&x.en)name.append(el('span','status','未漢化'));if(ns.primary&&/[A-Za-z]{3,}/.test(ns.primary)&&han(ns.primary))name.append(el('span','status','中英混合譯名')); if(!x.en)name.append(el('span','status','缺少英文'));if(ns.primary&&x.en)text.append(name,el('div','en',x.en));else text.append(name);let c=C.majorByCode.get(x.c1),s=C.childByPair.get(JSON.stringify([x.c1,x.c2]));text.append(el('div','category',[label(c),label(s),why,!x.tradable?'IES 標記不可交易':''].filter(Boolean).join(' · ')));title.append(g,text);let copy=el('button','outline',x.en?'複製英文':'無英文');copy.disabled=!x.en;copy.dataset.copyLabel=copy.textContent;copy.onclick=()=>copyText(x.en,copy);row.append(title,copy);let det=el('details'),summ=el('summary','','物品詳細資料');det.append(summ,el('p','',`物品 ID：${x.id}　文字 ID：${x.tid||'無'}`));if(ns.personal)det.append(el('p','','自訂譯名：'+ns.personal));if(x.zh&&ns.primary!==x.zh)det.append(el('p','','預設譯名：'+x.zh));let al=[...new Set([...x.aliases,...(state.aliases[x.id]||[])])];if(al.length)det.append(el('p','','搜尋別名：'+al.join('、')));if(x.alt){det.append(el('p','','IES 備用英文：'+x.alt));let b=el('button','outline','複製 IES 英文');b.dataset.copyLabel=b.textContent;b.onclick=()=>copyText(x.alt,b);det.append(b)}row.append(det);return row}
async function copyText(s,b){try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(s)}else{let t=el('textarea');t.value=s;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();let ok=document.execCommand('copy');t.remove();if(!ok)throw Error('copy failed')}toast('已複製：'+s);b.textContent='✓ 已複製';setTimeout(()=>b.textContent=b.textContent==='✓ 已複製'?(b.dataset.copyLabel||'複製英文'):b.textContent,1500)}catch(e){window.prompt('請手動複製英文名稱：',s)}}
function search(){let q=norm($('q').value),ts=tokens(q),base=filtered(),matches=[],others=[];for(const x of base){let ns=names(x),s=score(x,ns,q,ts);if(s>=0)matches.push({x,ns,s});else others.push({x,ns})}matches.sort((a,b)=>a.s-b.s||textOrder(a.x,b.x));
let suggested=[];
if(q){let wordCounts=new Map();if(han(q)&&matches.length){for(const m of matches.slice(0,60)){let words=new Set(norm(m.x.en).match(/[a-z]{4,}/g)||[]);for(const w of words)if(!['event','item','card','with','from','box','coupon','scroll','recipe'].includes(w))wordCounts.set(w,(wordCounts.get(w)||0)+1)}}let related=[...wordCounts].filter(([w,n])=>n>=2&&n>=Math.min(4,Math.ceil(matches.length*.45))).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);for(const m of others){if(ts.length===1&&q.length>=3&&q.length<=60&&m.ns.fields.some(f=>edit1(norm(f),q)||norm(f).split(/[\s\-_/]+/).some(w=>edit1(w,q))))suggested.push({...m,why:'近似名稱',rank:0});else if(!m.ns.primary&&related.length&&related.some(w=>tokens(m.x.en).includes(w)))suggested.push({...m,why:'英文相關詞（'+related.filter(w=>tokens(m.x.en).includes(w)).join('、')+'）',rank:1})}suggested.sort((a,b)=>a.rank-b.rank||textOrder(a.x,b.x))}
$('count').textContent=`${matches.length.toLocaleString()} 項`;let e=$('exact');e.replaceChildren();if(!matches.length)e.append(el('div','empty',categories.get($('major').value)?.placeholder?'「消耗」系列目前未收錄物品；此系列依市場選單保留。':'沒有符合的物品，請嘗試其他關鍵字或分類。'));else for(const m of matches.slice(0,limit))e.append(itemRow(m.x,m.ns,m.s>=20?'歷史譯名命中':''));$('more').hidden=matches.length<=limit;$('more').textContent=`顯示更多（目前 ${Math.min(limit,matches.length)} / ${matches.length.toLocaleString()}）`;
$('suggestion-section').hidden=!suggested.length;$('suggest-count').textContent=`${suggested.length.toLocaleString()} 項`;$('suggestions').replaceChildren();for(const m of suggested.slice(0,suggestLimit))$('suggestions').append(itemRow(m.x,m.ns,m.why));$('more-suggest').hidden=suggested.length<=suggestLimit;
$('source').textContent=`${({default:'GEland 預設漢化',custom:'個人自訂漢化',both:'GEland ＋個人自訂漢化'})[state.mode]}　·　GEland 文本 ${D.meta.dictionaryDate||D.meta.dataDate}　·　物品資料 ${D.meta.dataDate}　·　${D.items.length.toLocaleString()} 項物品`}
function refresh(){limit=40;suggestLimit=20;search()}
let debounce; $('q').addEventListener('input',()=>{clearTimeout(debounce);debounce=setTimeout(refresh,120)});$('major').onchange=()=>{minor();refresh()};$('minor').onchange=refresh;$('trade').onchange=()=>{rebuildCategories();refresh()};$('clear').onclick=()=>{$('q').value='';refresh();$('q').focus()};$('reset-filter').onclick=()=>{$('major').value='';$('trade').checked=true;rebuildCategories();refresh()};$('more').onclick=()=>{limit+=40;search()};$('more-suggest').onclick=()=>{suggestLimit+=20;search()};
function panel(open){$('panel').hidden=!open;$('settings').setAttribute('aria-expanded',String(open));if(open)$('panel').scrollIntoView({block:'nearest'})}$('settings').onclick=()=>panel($('panel').hidden);$('close').onclick=()=>panel(false);$('mode').value=state.mode;$('mode').onchange=()=>{state.mode=$('mode').value;save();refresh()};
const parseText=text=>C.parseText(text),parseZip=buf=>window.GE_CORE.parseZip(buf,parseText);
async function readImport(f){
  if(f.size>80*1024*1024)throw Error('單檔上限 80 MB');
  const buf=await f.arrayBuffer();
  return /\.(ipf|zip)$/i.test(f.name)?parseZip(buf):parseText(window.GE_CORE.decodeText(buf));
}
function importSummary(r){return `${Object.keys(r.map).length.toLocaleString()} 個物品、${r.categoryCount||0} 組分類文字 ID、${Object.keys(r.aliases).length} 組別名；${r.unmatched.toLocaleString()} 筆無法配對、${r.invalid} 筆無效譯名、${r.conflicts} 筆重複 ID 譯名衝突（採最後一筆，先前物品譯名保留為別名）`}
function merge(r){if(!Object.keys(r.map).length&&!Object.values(r.aliases).some(a=>a.length))throw Error('個人區沒有可匯入的物品譯名；分類文本請由管理者區更新');Object.assign(state.names,r.map);for(let [id,a] of Object.entries(r.aliases))state.aliases[id]=[...new Set([...(state.aliases[id]||[]),...a])].slice(0,30);state.mode='both';$('mode').value='both';let persisted=save();$('import-status').textContent=`匯入完成：${importSummary(r)}。${r.categoryCount?'個人區略過分類文字，不修改網站分類。':''}${persisted?'':'未能永久儲存，請匯出。'}`;refresh()}
let importing=false;
$('file').onchange=async()=>{let f=$('file').files[0];if(!f||importing)return;importing=true;$('file').disabled=$('apply').disabled=$('reset').disabled=true;$('import-status').textContent='正在解析…';try{merge(await readImport(f))}catch(e){$('import-status').textContent='匯入失敗：'+e.message}finally{importing=false;$('file').disabled=$('apply').disabled=$('reset').disabled=false;$('file').value=''}};
$('apply').onclick=()=>{try{merge(parseText($('paste').value))}catch(e){$('import-status').textContent='匯入失敗：'+e.message}};$('export').onclick=()=>{let a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({names:state.names,aliases:state.aliases},null,2)],{type:'application/json'}));a.download='geland-personal-dictionary.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};$('reset').onclick=()=>{if(!confirm('確定清除這個瀏覽器內的所有自訂譯名及簡稱？'))return;state={mode:'default',names:{},aliases:{}};$('mode').value='default';save();$('import-status').textContent='已恢復預設。';refresh()};$('alias-add').onclick=()=>{let id=Number($('alias-id').value),a=$('alias-value').value.trim();if(!byId.has(id)||!a||a.length>100){$('import-status').textContent='請輸入有效物品 ID 與 1～100 字的簡稱。';return}state.aliases[id]=[...new Set([...(state.aliases[id]||[]),a])].slice(-30);save();$('alias-value').value='';$('import-status').textContent='已新增個人簡稱。';refresh()};
if(new URLSearchParams(location.search).get('admin')==='1'){
  // Admin imports have their own staging area; never read personal localStorage
  // names/aliases when producing publicly distributed defaults.
  let staged=null;
  const area=el('div','importbox'),heading=el('h3','','管理者預設文本更新'),file=el('input'),paste=el('textarea'),dateLabel=el('label','','GEland 文本日期'),date=el('input'),apply=el('button','gold','解析管理者文本'),button=el('button','outline','匯出管理者預設資料'),status=el('p');
  date.type='date';date.id='admin-text-date';dateLabel.htmlFor=date.id;date.value=D.meta.dictionaryDate||D.meta.dataDate;
  date.oninput=()=>button.disabled=!staged||!date.value;
  file.type='file';file.accept='.ipf,.zip,.xml,.csv,.tsv,.txt,.json';file.setAttribute('aria-label','管理者漢化檔');
  paste.rows=4;paste.setAttribute('aria-label','管理者漢化文本');paste.placeholder='貼上要公開的字典文本；不會使用個人區資料';
  status.setAttribute('role','status');button.disabled=true;
  function stage(r){if(!Object.keys(r.map).length&&!r.categoryCount)throw Error('管理者文本需含可配對的物品或分類譯名');staged=r;if(r.textDate)date.value=r.textDate;button.disabled=!date.value;status.textContent='已暫存：'+importSummary(r)+'。此版本只包含本次匯入文本與既有預設資料，並以文字 ID 同步更新分類名稱。'}
  function clearStage(){staged=null;button.disabled=true;}
  paste.oninput=clearStage;
  apply.onclick=()=>{clearStage();try{stage(parseText(paste.value))}catch(e){status.textContent='解析失敗：'+e.message}};
  file.onchange=async()=>{const f=file.files[0];if(!f)return;clearStage();file.disabled=apply.disabled=paste.disabled=true;status.textContent='正在解析檔案「'+f.name+'」…';try{stage(await readImport(f));status.textContent='已載入檔案「'+f.name+'」。'+status.textContent}catch(e){status.textContent='檔案「'+f.name+'」解析失敗：'+e.message}finally{file.disabled=apply.disabled=paste.disabled=false}};
  button.onclick=()=>{try{const updated=C.defaultCatalog(staged,date.value),a=el('a');a.href=URL.createObjectURL(new Blob(['window.GE_CATALOG='+JSON.stringify(updated).replace(/</g,'\\u003c')+';\n'],{type:'text/javascript'}));a.download='catalog.js';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('已匯出 catalog.js：物品與分類名稱、文本日期同步更新；需替換儲存庫檔案才會公開。')}catch(e){status.textContent='匯出失敗：'+e.message}};
  area.append(heading,el('p','muted','獨立暫存區：不讀取或修改個人資料。僅產生 catalog.js，不會直接修改線上網站。'),file,paste,dateLabel,date,el('p','muted','請填文本實際版本日期；物品 IES 資料日期另行保留，不以匯入當天冒充文本日期。'),apply,button,status);$('panel').append(area);
}
 $('about-text').textContent=`GEland 文本日期：${D.meta.dictionaryDate||D.meta.dataDate}；物品 IES 資料日期：${D.meta.dataDate}。${D.meta.source}。共 ${D.items.length.toLocaleString()} 個物品 ID，${D.meta.untranslated.toLocaleString()} 項未偵測到中文譯名，${D.meta.noEnglish} 項缺乏可用英文。${D.meta.categoryNote}。`;rebuildCategories();refresh();
})();
