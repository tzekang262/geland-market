const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const zlib=require('node:zlib');
const {JSDOM}=require('jsdom');
const core=require('../core.js');
const root=path.join(__dirname,'..');
const source=n=>fs.readFileSync(path.join(root,n),'utf8');
const context={window:{}};vm.runInNewContext(source('catalog.js'),context);
const D=JSON.parse(JSON.stringify(context.window.GE_CATALOG)),C=core.create(D);
const parser=new JSDOM('').window.DOMParser;
const parse=s=>C.parseText(s,parser);
const key='geland.market.personal.v1';
const target=D.items.find(x=>x.id===21804);
function app(state,admin=false,data=D){
  const dom=new JSDOM(source('index.html'),{url:'https://example.test/geland-market/'+(admin?'?admin=1':''),runScripts:'outside-only'});
  const w=dom.window;
  w.TextDecoder=TextDecoder;w.Blob=Blob;w.DecompressionStream=DecompressionStream;
  w.GE_CATALOG=data;
  if(state)w.localStorage.setItem(key,typeof state==='string'?state:JSON.stringify(state));
  w.eval(source('core.js'));w.eval(source('app.js'));
  return {dom,w,$:id=>w.document.getElementById(id),close:()=>w.close()};
}
const change=(a,id,value)=>{a.$(id).value=value;a.$(id).dispatchEvent(new a.w.Event('change'));};
const query=async(a,q)=>{a.$('q').value=q;a.$('q').dispatchEvent(new a.w.Event('input'));await new Promise(r=>setTimeout(r,160));};
function zip(entries){
  const locals=[],central=[];let offset=0;
  for(const entry of entries){
    const name=Buffer.from(entry.name||'dictionary_local.xml'),raw=Buffer.from(entry.text),method=entry.method??8,flags=entry.flags||0;
    const data=method===8?zlib.deflateRawSync(raw):raw,crc=core.crc32(raw);
    const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(flags,6);local.writeUInt16LE(method,8);local.writeUInt32LE(crc,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(raw.length,22);local.writeUInt16LE(name.length,26);
    locals.push(local,name,data);
    const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50);c.writeUInt16LE(flags,8);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(entry.us??raw.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(offset,42);central.push(c,name);offset+=30+name.length+data.length;
  }
  const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
  const result=Buffer.concat([...locals,cd,end]);return result.buffer.slice(result.byteOffset,result.byteOffset+result.length);
}
const xml=`<Dictionary><Text Text="測試元素珠 &amp; 名稱" ClassID="${target.tid}" /></Dictionary>`;
test('catalog: complete IDs, all 189 source pairs, metadata and scalar types',()=>{
  assert.equal(D.items.length,28976);assert.equal(new Set(D.items.map(x=>x.id)).size,28976);
  assert.equal(D.categories.reduce((n,c)=>n+c.children.length,0),189);
  for(const x of D.items){assert.ok(Number.isSafeInteger(x.id));assert.ok(typeof x.tradable==='boolean');assert.ok(Array.isArray(x.aliases));assert.ok(D.categories.some(c=>c.code===x.c1&&c.children.some(s=>s.code===x.c2)));assert.ok(['en','alt','zh'].every(k=>typeof x[k]==='string'));}
  assert.equal(D.items.filter(x=>!x.en).length,D.meta.noEnglish);
  assert.equal(D.items.filter(x=>!x.zh).length,D.meta.untranslated);
});
test('IES refresh: newly added records map by text ID and preserve verified category labels',()=>{
  assert.equal(D.meta.dataDate,'2026-12-23');assert.equal(D.meta.sourceCount,D.items.length);
  const theia=D.items.find(x=>x.id===22487);assert.deepEqual({tid:theia.tid,en:theia.en,zh:theia.zh,c1:theia.c1,c2:theia.c2,tradable:theia.tradable},{tid:288767,en:'Theia Card',zh:'忒伊亞角色卡',c1:'Etc',c2:'Etc_CharCard_R',tradable:true});
  const newRod=C.childByPair.get(JSON.stringify(['Weapon','Weapon_Rod2'])),oldRod=C.childByPair.get(JSON.stringify(['Weapon','Weapon_Rod']));
  assert.equal(newRod.id,oldRod.id);assert.equal(newRod.label,oldRod.label);assert.equal(newRod.english,oldRod.english);
  assert.equal(D.items.filter(x=>x.tradable).length,15241);assert.equal(D.items.filter(x=>!x.zh).length,713);
});
test('categories: exact raw-item coverage with dictionary-backed merged groups',()=>{
  const before=JSON.stringify(D),view=C.visibleCategories(false);
  assert.equal(view.filter(c=>c.label==='裝飾').length,1);
  assert.deepEqual(view.find(c=>c.code==='Costume').codes,['Costume','LCos']);
  assert.equal(view.find(c=>c.code==='Instant').label,'實時');
  for(const x of D.items){assert.ok(C.majorByCode.has(x.c1));assert.ok(C.childByPair.has(JSON.stringify([x.c1,x.c2])));}
  assert.equal(view.reduce((n,c)=>n+c.total,0),28976);
  const trade=C.visibleCategories(true);assert.equal(trade.length,8);
  assert.ok(trade.every(c=>(c.placeholder||c.tradable>0)&&c.children.every(s=>s.tradable>0)));
  assert.equal(trade.reduce((n,c)=>n+c.tradable,0),15241);
  assert.equal(JSON.stringify(D),before);
});
test('category UI: invalid major/minor cleared, valid selection retained, full list restored',()=>{
  const a=app();
  assert.equal(a.$('major').options.length,9);
  a.$('trade').checked=false;a.$('trade').onchange();
  assert.equal(a.$('major').options.length,14);
  change(a,'major','Instant');change(a,'minor','Instant');
  a.$('trade').checked=true;a.$('trade').onchange();
  assert.equal(a.$('major').value,'');assert.equal(a.$('minor').value,'');assert.equal(a.$('minor').disabled,true);
  change(a,'major','Armor');
  a.$('trade').checked=false;a.$('trade').onchange();change(a,'minor','Armor_None');
  a.$('trade').checked=true;a.$('trade').onchange();
  assert.equal(a.$('major').value,'Armor');assert.equal(a.$('minor').value,'');
  change(a,'minor','Armor_Leather');a.$('trade').checked=false;a.$('trade').onchange();assert.equal(a.$('minor').value,'Armor_Leather');
  assert.ok(!a.$('major').textContent.includes('Costume'));assert.ok(!a.$('major').textContent.includes('LCos'));
  a.$('reset-filter').click();assert.equal(a.$('major').options.length,9);assert.equal(a.$('trade').checked,true);a.close();
});
test('CSV: IDs outrank English irrespective of header order; no fallback for bad/conflicting IDs',()=>{
  const other=D.items.find(x=>x.tid!==target.tid&&x.en);
  const r=parse(`en,item_id,text_id,zh\nwrong,${target.id},${target.tid},正確譯名\n${other.en},999999,${other.tid},錯誤\nignored,${other.id},${target.tid},衝突`);
  assert.equal(r.map[target.id],'正確譯名');assert.equal(Object.keys(r.map).length,1);assert.equal(r.unmatched,2);
});
test('CSV/TSV/plain: BOM, quoting, CRLF, multiline, quoted tab and numeric text IDs',()=>{
  const r=parse(`\uFEFFitem_id,zh\r\n${target.id},"含,逗號\t及\n換行"`);assert.equal(r.map[target.id],'含,逗號\t及\n換行');
  assert.equal(parse(`item_id\tzh\n${target.id}\t元珠`).map[target.id],'元珠');
  assert.equal(parse(`${target.tid},元素珠`).map[target.id],'元素珠');
  assert.throws(()=>parse('item_id,zh\n21804,"oops'),/引號/);
});
test('English fallback: unique names supported, ambiguous names rejected',()=>{
  const unique=D.items.find(x=>x.en&&D.items.filter(y=>core.norm(y.en)===core.norm(x.en)||core.norm(y.alt)===core.norm(x.en)).length===1);
  assert.equal(parse(JSON.stringify([{en:unique.en,zh:'別版本譯名'}])).map[unique.id],'別版本譯名');
  const duplicate=D.items.find(x=>x.en&&D.items.filter(y=>y.en===x.en).length>1);
  assert.throws(()=>parse(JSON.stringify([{en:duplicate.en,zh:'不應配對'}])),/沒有成功/);
});
test('JSON: records and backup, non-Han translations, duplicates preserved as aliases',()=>{
  assert.equal(parse(JSON.stringify([{ClassID:target.tid,Text:'Elemental pearl'}])).map[target.id],'Elemental pearl');
  const r=parse(JSON.stringify([{item_id:target.id,zh:'初譯'},{item_id:target.id,zh:'新譯'}]));assert.equal(r.conflicts,1);assert.ok(r.aliases[target.id].includes('初譯'));
  const backup=parse(JSON.stringify({names:{[target.id]:'個人版'},aliases:{[target.id]:['元寶',null,123,'']}}));assert.deepEqual(backup.aliases[target.id],['元寶']);
  assert.throws(()=>parse('[null,{}]'),/沒有成功/);
  assert.throws(()=>parse('{"names":[]}'),/JSON/);
});
test('XML: attribute ordering, entities, shared text-ID fan-out and malformed data',()=>{
  const r=parse(xml);assert.equal(r.map[target.id],'測試元素珠 & 名稱');
  assert.equal(Object.keys(r.map).length,C.byTid.get(target.tid).length);
  assert.throws(()=>parse('<Dictionary><Text'),/XML/);
  assert.throws(()=>parse('<!DOCTYPE Dictionary><Dictionary/>'),/DTD/);
});
test('encoding: strict UTF-8 and UTF-16LE/BE; broken bytes rejected',()=>{
  assert.equal(core.decodeText(Buffer.from(xml)),xml);
  const le=Buffer.concat([Buffer.from([255,254]),Buffer.from(xml,'utf16le')]);assert.equal(core.decodeText(le),xml);
  const be=Buffer.from(le);for(let i=0;i<be.length;i+=2){const b=be[i];be[i]=be[i+1];be[i+1]=b;}assert.equal(core.decodeText(be),xml);
  assert.throws(()=>core.decodeText(Uint8Array.from([0xff,0xff,0xff])),/解碼/);
});
test('ZIP/IPF fixtures: stored and raw deflate, small XML, deterministic local XML',async()=>{
  for(const method of [0,8])assert.equal((await core.parseZip(zip([{text:xml,method}]),parse)).map[target.id],'測試元素珠 & 名稱');
  assert.equal((await core.parseZip(zip([{name:'english.xml',text:'not dictionary'},{name:'dictionary_local.xml',text:xml}]),parse)).map[target.id],'測試元素珠 & 名稱');
  await assert.rejects(()=>core.parseZip(zip([{name:'one.xml',text:xml},{name:'two.xml',text:xml}]),parse),/多份/);
  const hidden=await core.parseZip(zip([{name:'member-a',text:'<?xml version="1.0"?><idspace/>'},{name:'member-b',text:xml}]),parse);
  assert.equal(hidden.map[target.id],'測試元素珠 & 名稱');
  await assert.rejects(()=>core.parseZip(zip([{name:'member-a',text:xml},{name:'member-b',text:xml}]),parse),/多份可配對字典/);
});
test('ZIP: encrypted, CRC, declared size, truncated and unsupported IPF fail safely',async()=>{
  await assert.rejects(()=>core.parseZip(zip([{text:xml,flags:1}]),parse),/加密/);
  const broken=zip([{text:xml,method:0}]);new Uint8Array(broken)[55]^=1;await assert.rejects(()=>core.parseZip(broken,parse),/CRC/);
  await assert.rejects(()=>core.parseZip(zip([{text:xml,us:3}]),parse),/超過宣告/);
  await assert.rejects(()=>core.parseZip(zip([{text:xml,us:70*1024*1024}]),parse),/65 MB/);
  await assert.rejects(()=>core.parseZip(new ArrayBuffer(3),parse),/不是支援/);
  await assert.rejects(()=>core.parseZip(zip([{text:xml}]).slice(0,60),parse),/不是支援/);
});
test('storage: malformed legacy state sanitized without app crash',()=>{
  const clean=C.sanitizeState({mode:'both',names:{[target.id]:{bad:true},999999:'bad'},aliases:{[target.id]:'not an array'}});assert.deepEqual(clean,{mode:'both',names:{},aliases:{}});
  for(const state of ['{bad', {mode:'custom',names:{[target.id]:{}},aliases:{[target.id]:123}},null]){const a=app(state);assert.ok(a.$('count').textContent);a.close();}
});
test('search modes: historical, custom, personal shorthand, English and mixed tokens',async()=>{
  const a=app({mode:'both',names:{[target.id]:'獨有測試譯名'},aliases:{[target.id]:['專用簡稱']}});
  await query(a,'獨有測試譯名');assert.ok(a.$('exact').textContent.includes(target.en));
  change(a,'mode','default');await query(a,'獨有測試譯名');assert.equal(a.$('count').textContent,'0 項');
  await query(a,'專用簡稱');assert.ok(a.$('exact').textContent.includes(target.en));
  change(a,'mode','custom');await query(a,target.zh);assert.equal(a.$('count').textContent,'0 項');
  await query(a,target.en.toUpperCase());assert.ok(a.$('exact').textContent.includes('獨有測試譯名'));
  change(a,'mode','both');await query(a,'元素 jewel');assert.ok(a.$('exact').textContent.includes(target.en));
  const old=D.items.find(x=>x.tradable&&x.aliases.length&&x.en);await query(a,old.aliases[0]);assert.ok(a.$('exact').textContent.includes(old.en));
  a.close();
});
test('clipboard: official English remains unchanged by translation; missing English disabled',async()=>{
  const a=app({mode:'both',names:{[target.id]:'自訂珠'},aliases:{}});let copied='';
  Object.defineProperty(a.w,'isSecureContext',{value:true});Object.defineProperty(a.w.navigator,'clipboard',{value:{writeText:async s=>{copied=s;}}});
  await query(a,'自訂珠');await a.$('exact').querySelector('article>button').onclick();assert.equal(copied,target.en);
  const newItem=D.items.find(x=>x.id===22487);await query(a,newItem.zh);await a.$('exact').querySelector('article>button').onclick();assert.equal(copied,'Theia Card');
  const noEn=D.items.find(x=>!x.en);const clean={...D,items:[noEn]};const b=app(null,false,clean);b.$('trade').checked=false;b.$('trade').onchange();assert.equal(b.$('exact').querySelector('article>button').disabled,true);a.close();b.close();
});
test('clipboard fallback provides exact official name when copying fails',async()=>{
  const a=app();let prompted='';a.w.document.execCommand=()=>false;a.w.prompt=(label,s)=>{prompted=s;};await query(a,target.en);await a.$('exact').querySelector('article>button').onclick();assert.equal(prompted,target.en);a.close();
});
test('paste import/export, failed-import atomicity, personal state survives default update',async()=>{
  const a=app();a.$('paste').value=`item_id,zh\n${target.id},玩家版譯名`;a.$('apply').click();assert.match(a.$('import-status').textContent,/匯入完成/);
  const saved=a.w.localStorage.getItem(key);a.$('paste').value='broken';a.$('apply').click();assert.equal(a.w.localStorage.getItem(key),saved);
  let blob;a.w.URL.createObjectURL=b=>(blob=b,'blob:test');a.w.HTMLAnchorElement.prototype.click=()=>{};a.$('export').click();assert.equal(JSON.parse(await blob.text()).names[target.id],'玩家版譯名');
  const updated=C.defaultCatalog(parse(`item_id,zh\n${target.id},管理者新譯`));const b=app(saved,false,updated);assert.equal(JSON.parse(b.w.localStorage.getItem(key)).names[target.id],'玩家版譯名');
  change(b,'mode','default');await query(b,'管理者新譯');assert.ok(b.$('exact').textContent.includes(target.en));change(b,'mode','both');await query(b,'玩家版譯名');assert.ok(b.$('exact').textContent.includes(target.en));a.close();b.close();
});
test('file input: UTF-16 and ZIP import share parser and local-only state',async()=>{
  const a=app();
  for(const [name,buffer] of [['dictionary.xml',Buffer.concat([Buffer.from([255,254]),Buffer.from(xml,'utf16le')])],['dictionary.ipf',Buffer.from(zip([{text:xml}]))]]){
    Object.defineProperty(a.$('file'),'files',{configurable:true,value:[{name,size:buffer.length,arrayBuffer:async()=>buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length)}]});await a.$('file').onchange();assert.match(a.$('import-status').textContent,/匯入完成/);assert.equal(JSON.parse(a.w.localStorage.getItem(key)).names[target.id],'測試元素珠 & 名稱');
  }
  a.close();
});
test('admin UI: staged public export excludes local names/aliases and preserves all raw fields',async()=>{
  const secret={mode:'both',names:{[target.id]:'私人譯名'},aliases:{[target.id]:['私人簡稱']}},a=app(secret,true);
  const area=a.$('panel').lastElementChild,paste=area.querySelector('textarea'),buttons=area.querySelectorAll('button'),saved=a.w.localStorage.getItem(key);
  assert.equal(buttons[1].disabled,true);paste.value=`item_id,zh\n${target.id},公開新譯`;buttons[0].click();assert.equal(buttons[1].disabled,false);
  let blob;a.w.URL.createObjectURL=b=>(blob=b,'blob:test');a.w.HTMLAnchorElement.prototype.click=()=>{};buttons[1].click();
  const script=await blob.text();assert.ok(!script.includes('私人譯名'));assert.ok(!script.includes('私人簡稱'));const ctx={window:{}};vm.runInNewContext(script,ctx);const updated=JSON.parse(JSON.stringify(ctx.window.GE_CATALOG));
  assert.equal(updated.items.length,D.items.length);assert.deepEqual(updated.categories,D.categories);
  for(let i=0;i<D.items.length;i++)for(const field of ['id','tid','en','alt','c1','c2','tradable'])assert.equal(updated.items[i][field],D.items[i][field]);
  assert.ok(updated.items.find(x=>x.id===target.id).aliases.includes(target.zh));assert.equal(a.w.localStorage.getItem(key),saved);
  paste.value='broken';buttons[0].click();assert.equal(buttons[1].disabled,true);a.close();
});
test('storage quota error: names remain usable and status requests backup',async()=>{
  const a=app();a.w.Storage.prototype.setItem=()=>{throw Error('quota');};a.$('paste').value=`item_id,zh\n${target.id},暫存譯名`;a.$('apply').click();assert.match(a.$('import-status').textContent,/未能永久儲存/);await query(a,'暫存譯名');assert.ok(a.$('exact').textContent.includes(target.en));a.close();
});
test('rendering and pagination: imported HTML is text; more results and suggestions retained',async()=>{
  const a=app();assert.equal(a.$('exact').querySelectorAll('article').length,40);a.$('more').click();assert.equal(a.$('exact').querySelectorAll('article').length,80);
  a.$('paste').value=JSON.stringify([{item_id:target.id,zh:'<img src=x onerror=alert(1)>中文'}]);a.$('apply').click();await query(a,'onerror');assert.equal(a.$('exact').querySelectorAll('img').length,0);assert.ok(a.$('exact').textContent.includes('<img'));
  await query(a,'elementl');assert.equal(a.$('suggestion-section').hidden,false);a.close();
});
test('search performance: warmed full-catalog name matching benchmark (reported, no hardware-dependent threshold)',t=>{
  const state=C.sanitizeState({mode:'both'}),names=D.items.map(x=>C.names(x,state));
  const times=[];
  for(const q of ['元素','elemental jewel','元素 jewel','sword','不存在的測試物品','鑄造手冊']){
    const tokens=core.norm(q).split(/\s+/),start=performance.now();let count=0;
    for(const n of names)if(tokens.every(token=>n.normalized.some(f=>f.includes(token))))count++;
    times.push({q,milliseconds:Number((performance.now()-start).toFixed(2)),count});
  }
  t.diagnostic(JSON.stringify(times));
});

// Second revision: keep the original 21 tests; only the two category tests above
// change their expected labels/counts to match the explicitly revised contract.
test('v2: exactly eight market series in confirmed order in both trade modes',()=>{
  const expected=['裝飾','其他','配件','防具','消耗','消耗類','武器','精煉卷軸'];
  for(const trade of [true,false])assert.deepEqual(C.visibleCategories(trade).filter(c=>c.market).map(c=>c.label),expected);
  const placeholder=C.categories.find(c=>c.placeholder);assert.equal(placeholder.label,'消耗');assert.equal(placeholder.id,null);assert.deepEqual(placeholder.codes,[]);assert.equal(placeholder.total,0);
  assert.equal(C.categories.find(c=>c.code==='Consume').label,'消耗類');
});
test('v2: empty consume series stays visible/selectable without matching other items',async()=>{
  const a=app();change(a,'major','market-consume');assert.equal(a.$('count').textContent,'0 項');assert.equal(a.$('minor').disabled,true);assert.match(a.$('exact').textContent,/目前未收錄/);
  await query(a,'jewel');assert.equal(a.$('count').textContent,'0 項');
  a.$('trade').checked=false;a.$('trade').onchange();assert.equal(a.$('major').value,'market-consume');assert.equal(a.$('count').textContent,'0 項');
  a.$('trade').checked=true;a.$('trade').onchange();assert.equal(a.$('major').value,'market-consume');
  a.$('clear').click();change(a,'major','Consume');assert.ok(Number(a.$('count').textContent.replace(/\D/g,''))>0);a.close();
});
test('v2: all original untradable categories remain accessible in a separate optgroup',()=>{
  const a=app();a.$('trade').checked=false;a.$('trade').onchange();
  assert.equal(a.$('count').textContent,'28,976 項');
  const groups=a.$('major').querySelectorAll('optgroup');assert.equal(groups[0].label,'市場系列');assert.equal(groups[0].children.length,8);assert.equal(groups[1].label,'其他原始分類');
  for(const code of ['Artifact','Relic','Badge','Quest','Instant']){
    change(a,'major',code);assert.equal(Number(a.$('count').textContent.replace(/\D/g,'')),D.items.filter(x=>x.c1===code).length);
  }
  assert.equal(a.$('major').selectedOptions[0].textContent,'實時');a.close();
});
test('v2: a current-name substring outranks a historical exact match; mixed queries still work',()=>{
  const state=C.sanitizeState({mode:'both',names:{[target.id]:'個人測試'},aliases:{[target.id]:['私稱']}});
  const current={...target,zh:'測試現行名',aliases:['古代名稱']},historic={...target,zh:'完全不同名稱',aliases:['測試']};
  const s=(x,q)=>C.matchScore(C.names(x,state),core.norm(q),core.norm(q).split(/\s+/));
  assert.ok(s(current,'測試')<s(historic,'測試'));assert.ok(s(current,'測試')<s(historic,'個人測試'));
  assert.ok(s(current,'古代名稱')>=20);assert.ok(s(current,'測試 jewel')>=0);assert.ok(s(current,'古代 jewel')>=20);assert.equal(s(current,'不存在名稱'),-1);
  assert.equal(C.names(current,state).primary,'測試現行名');
});
test('v2: rendered results prioritize active GEland names and identify historical hits',async()=>{
  const items=[{...target,id:1,en:'one',zh:'無關名稱',aliases:['排序測試']},{...target,id:2,en:'two',zh:'排序測試現行',aliases:[]},{...target,id:3,en:'three',zh:'其他名稱',aliases:[]}];
  const a=app({mode:'both',names:{3:'排序測試'},aliases:{}},false,{...D,items});await query(a,'排序測試');
  const rows=[...a.$('exact').querySelectorAll('article')];assert.deepEqual(rows.map(r=>r.querySelector('.en').textContent),['two','three','one']);
  assert.equal(rows[0].querySelector('.name').textContent,'排序測試現行');assert.match(rows[2].textContent,/歷史譯名命中/);
  change(a,'mode','custom');assert.equal(a.$('count').textContent,'1 項');assert.match(a.$('exact').querySelector('.name').textContent,/排序測試/);a.close();
});
test('v2: XML, CSV, JSON text IDs map category names, including shared major/child labels',()=>{
  const costume=D.categories.find(c=>c.code==='Costume'),child=costume.children.find(c=>c.code==='Costume_Weapon');
  for(const input of [`<Dictionary><Text ClassID="${costume.id}" Text="測試裝飾新名"/><Text ClassID="${child.id}" Text="測試武器裝飾新名"/></Dictionary>`,`text_id,zh\n${costume.id},測試裝飾新名\n${child.id},測試武器裝飾新名`,JSON.stringify({dictionaryDate:'2026-12-24',texts:{[costume.id]:'測試裝飾新名',[child.id]:'測試武器裝飾新名'}})]){
    const r=parse(input);assert.equal(r.categoryCount,2);const d=C.defaultCatalog(r,'2026-12-24');
    for(const code of ['Costume','LCos']){const c=d.categories.find(c=>c.code===code);assert.equal(c.label,'測試裝飾新名');assert.equal(c.children.find(s=>s.code==='Costume_Weapon').label,'測試武器裝飾新名');}
    const view=core.create(d).visibleCategories(true);assert.equal(view.filter(c=>c.codes.includes('Costume')).length,1);assert.ok(view[0].codes.includes('LCos'));
  }
});
test('v2: bad item ID cannot route a category text ID into public category updates',()=>{
  const r=parse(JSON.stringify([{item_id:target.id,zh:'有效譯名'},{item_id:999999,text_id:55369,zh:'錯誤分類'}]));
  assert.equal(r.categoryCount,0);assert.equal(r.unmatched,1);
});
test('v2: admin export updates item, category and text date without replacing IES/raw fields',()=>{
  const original=JSON.stringify(D),r=parse(`text_id,zh\n${target.tid},版本更新珠\n55369,版本更新裝飾\n66719,版本更新武器服飾`),d=C.defaultCatalog(r,'2026-12-24');
  assert.equal(d.meta.dictionaryDate,'2026-12-24');assert.equal(d.meta.dataDate,'2026-12-23');assert.ok(d.meta.dictionaryUpdatedAt);
  assert.equal(d.items.find(x=>x.id===target.id).zh,'版本更新珠');assert.ok(d.items.find(x=>x.id===target.id).aliases.includes(target.zh));
  assert.deepEqual(d.items.map(x=>[x.id,x.tid,x.en,x.alt,x.c1,x.c2,x.tradable]),D.items.map(x=>[x.id,x.tid,x.en,x.alt,x.c1,x.c2,x.tradable]));
  assert.deepEqual(d.categories.map(c=>[c.code,c.id,...c.children.map(s=>[s.code,s.id])]),D.categories.map(c=>[c.code,c.id,...c.children.map(s=>[s.code,s.id])]));assert.equal(JSON.stringify(D),original);
  const untouched=D.items.find(x=>x.id!==target.id&&!r.map[x.id]);assert.equal(d.items.find(x=>x.id===untouched.id).dictionaryDate,untouched.dictionaryDate);
});
test('v2: older dated import becomes history and cannot downgrade newer item/category labels',()=>{
  const first=C.defaultCatalog(parse(`text_id,zh\n${target.tid},最新顯示珠\n55369,最新裝飾`),'2027-01-01'),c=core.create(first);
  const old=c.parseText(`text_id,zh\n${target.tid},過去譯名珠\n55369,過去裝飾`,parser),second=c.defaultCatalog(old,'2026-12-24');
  const x=second.items.find(x=>x.id===target.id);assert.equal(x.zh,'最新顯示珠');assert.ok(x.aliases.includes('過去譯名珠'));assert.equal(second.categories.find(c=>c.code==='Costume').label,'最新裝飾');assert.equal(second.meta.dictionaryDate,'2027-01-01');
  const ns=core.create(second).names(x,{mode:'default',names:{},aliases:{}});assert.ok(c.matchScore(ns,'過去譯名珠',['過去譯名珠'])>=20);
});
test('v2: partial updates retain per-entry provenance so intermediate dates can update older entries',()=>{
  const other=D.items.find(x=>x.id!==target.id&&x.zh),first=C.defaultCatalog(parse(`item_id,zh\n${target.id},新版珠`),'2027-01-01'),c=core.create(first);
  const second=c.defaultCatalog(c.parseText(`item_id,zh\n${other.id},中間版本譯名`,parser),'2026-12-24');
  assert.equal(second.items.find(x=>x.id===target.id).zh,'新版珠');assert.equal(second.items.find(x=>x.id===other.id).zh,'中間版本譯名');assert.equal(second.meta.dictionaryDate,'2027-01-01');
});
test('v2: invalid text dates rejected; JSON date is preserved without assuming import date',()=>{
  const r=parse(JSON.stringify({dictionaryDate:'2027-01-01',texts:{[target.tid]:'日期測試珠'}}));assert.equal(r.textDate,'2027-01-01');assert.equal(C.defaultCatalog(r).meta.dictionaryDate,'2027-01-01');
  for(const d of ['2026-02-30','not-a-date','','2026-1-2'])assert.throws(()=>C.defaultCatalog(r,d),/日期/);
  assert.throws(()=>parse(JSON.stringify({dictionaryDate:'2026-02-30',texts:{[target.tid]:'日期測試珠'}})),/日期/);
});
test('v2: category-only admin import works; personal category imports cannot modify catalog/state',()=>{
  const r=parse('text_id,zh\n1237,防具文字測試');assert.equal(r.categoryCount,1);assert.equal(Object.keys(r.map).length,0);
  assert.equal(C.defaultCatalog(r,'2026-12-24').categories.find(c=>c.code==='Armor').label,'防具文字測試');
  const a=app({mode:'both',names:{[target.id]:'原個人譯名'},aliases:{}}),before=a.w.localStorage.getItem(key);
  a.$('paste').value='text_id,zh\n1237,不可修改的分類';a.$('apply').click();assert.match(a.$('import-status').textContent,/匯入失敗/);assert.equal(a.w.localStorage.getItem(key),before);
  a.$('paste').value=`text_id,zh\n${target.tid},可修改的個人譯名\n1237,不可修改的分類`;a.$('apply').click();assert.match(a.$('import-status').textContent,/略過分類/);assert.equal(a.w.GE_CATALOG.categories.find(c=>c.code==='Armor').label,'防具');a.close();
});
test('v2: admin UI exports category names and explicit text date while leaving personal storage untouched',async()=>{
  const a=app({mode:'both',names:{[target.id]:'私人專用'},aliases:{[target.id]:['私用簡稱']}},true),area=a.$('panel').lastElementChild,buttons=area.querySelectorAll('button'),paste=area.querySelector('textarea'),date=area.querySelector('input[type=date]'),before=a.w.localStorage.getItem(key);
  paste.value=`text_id,zh\n${target.tid},公開文本珠\n55369,公開文本裝飾`;buttons[0].click();date.value='2026-12-24';date.dispatchEvent(new a.w.Event('input'));
  let blob;a.w.URL.createObjectURL=b=>(blob=b,'blob:test');a.w.HTMLAnchorElement.prototype.click=()=>{};buttons[1].click();
  const script=await blob.text(),ctx={window:{}};vm.runInNewContext(script,ctx);const d=JSON.parse(JSON.stringify(ctx.window.GE_CATALOG));
  assert.equal(d.meta.dictionaryDate,'2026-12-24');assert.equal(d.categories.find(c=>c.code==='Costume').label,'公開文本裝飾');assert.equal(d.items.find(x=>x.id===target.id).zh,'公開文本珠');assert.ok(!script.includes('私人專用'));assert.ok(!script.includes('私用簡稱'));assert.equal(a.w.localStorage.getItem(key),before);
  date.value='';date.dispatchEvent(new a.w.Event('input'));assert.equal(buttons[1].disabled,true);a.close();
  const b=app(before,false,d);assert.match(b.$('source').textContent,/GEland 文本 2026-12-24/);assert.match(b.$('source').textContent,/物品資料 2026-12-23/);assert.equal(b.w.localStorage.getItem(key),before);b.close();
});

const renderedIds=(a,section='exact')=>[...a.$(section).querySelectorAll('article')].map(row=>Number(row.querySelector('details p').textContent.match(/物品 ID：(\d+)/)[1]));
test('text ID order: catalog, pagination, category and trade changes descend by text ID',()=>{
  const a=app();
  const expected=(trade,major)=>D.items.filter(x=>(!trade||x.tradable)&&(!major||C.majorByCode.get(x.c1).code===major)).sort((a,b)=>(b.tid||0)-(a.tid||0)||b.id-a.id).map(x=>x.id);
  assert.deepEqual(renderedIds(a),expected(true).slice(0,40));
  a.$('more').click();assert.deepEqual(renderedIds(a),expected(true).slice(0,80));
  a.$('trade').checked=false;a.$('trade').onchange();assert.deepEqual(renderedIds(a),expected(false).slice(0,40));
  change(a,'major','Costume');assert.deepEqual(renderedIds(a),expected(false,'Costume').slice(0,40));
  a.$('reset-filter').click();assert.deepEqual(renderedIds(a),expected(true).slice(0,40));a.close();
});
test('text ID order: shared text IDs tie-break by item ID and relevance still outranks history',async()=>{
  const items=[{...target,id:1,tid:300,en:'Jewel',zh:'排序測試新譯',aliases:[]},{...target,id:3,tid:400,en:'Jewel',zh:'其他物品',aliases:['排序測試']},{...target,id:2,tid:300,en:'Jewel',zh:'排序測試新譯',aliases:[]}];
  const a=app(null,false,{...D,items});assert.deepEqual(renderedIds(a),[3,2,1]);
  await query(a,'排序測試');assert.deepEqual(renderedIds(a),[2,1,3]);
  await query(a,'Jewelz');assert.deepEqual(renderedIds(a,'suggestions'),[3,2,1]);a.close();
});

test('text ID order: text ID overrides item ID; missing/invalid text IDs follow valid IDs',async()=>{
  const items=[{...target,id:100,tid:200,en:'Jewel'},{...target,id:200,tid:100,en:'Jewel'},{...target,id:300,tid:0,en:'Jewel'},{...target,id:400,tid:null,en:'Jewel'},{...target,id:500,tid:-1,en:'Jewel'},{...target,id:600,tid:'999',en:'Jewel'}];
  const a=app(null,false,{...D,items}),expected=[100,200,600,500,400,300];
  assert.deepEqual(renderedIds(a),expected);await query(a,'Jewel');assert.deepEqual(renderedIds(a),expected);
  await query(a,'Jewelz');assert.deepEqual(renderedIds(a,'suggestions'),expected);a.close();
});
