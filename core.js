'use strict';
// Shared, dependency-free browser logic. Node tests use the same implementation.
(function (root) {
  const norm = s => String(s ?? '').normalize('NFKC').toLowerCase().trim();
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  const own = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
  const MAX_TEXT = 65 * 1024 * 1024;
  // Confirmed by the owner. The empty market series has no inferred IES code.
  const marketOrder = ['Costume','Etc','Acc','Armor','market-consume','Consume','Weapon','Transfer'];
  function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const time = Date.parse(value+'T00:00:00Z');
    return Number.isFinite(time) && new Date(time).toISOString().slice(0,10) === value;
  }
  function create(catalog) {
    const byId = new Map(catalog.items.map(x => [x.id, x]));
    const byTid = new Map(), byEn = new Map();
    for (const x of catalog.items) {
      if (x.tid) {
        if (!byTid.has(x.tid)) byTid.set(x.tid, []);
        byTid.get(x.tid).push(x.id);
      }
      for (const n of [x.en, x.alt].filter(Boolean)) {
        const k = norm(n);
        if (!byEn.has(k)) byEn.set(k, new Set());
        byEn.get(k).add(x.id);
      }
    }
    // Coalesce only entries backed by the same nonzero dictionary ID AND names.
    // Item records and original category codes are never rewritten.
    const identity = c => c.id ? JSON.stringify([c.id, c.label, c.english]) : c.code;
    const categories = [], groups = new Map(), majorByCode = new Map();
    const label = c => c?.label || c?.english || '未分類';
    const categoryTextIds = new Set();
    for (const c of catalog.categories) {
      if(c.id)categoryTextIds.add(c.id);
      const key = identity(c);
      let group = groups.get(key);
      if (!group) {
        group = {...c, label: label(c), codes: [], children: [], childGroups: new Map()};
        groups.set(key, group); categories.push(group);
      }
      group.codes.push(c.code); majorByCode.set(c.code, group);
      for (const s of c.children) {
        if(s.id)categoryTextIds.add(s.id);
        const sk = identity(s);
        let child = group.childGroups.get(sk);
        if (!child) {
          child = {...s, label: label(s), pairs: []};
          group.childGroups.set(sk, child); group.children.push(child);
        }
        child.pairs.push([c.code, s.code]);
      }
    }
    categories.push({code:'market-consume',label:'消耗',id:null,english:'',codes:[],children:[],placeholder:true});
    const priority = [...marketOrder,'Artifact','Relic','Badge','Quest','Instant'];
    const rank = c => priority.includes(c.code) ? priority.indexOf(c.code) : priority.length;
    for(const c of categories)c.market=marketOrder.includes(c.code);
    categories.sort((a,b) => rank(a)-rank(b));
    // Counts are indexed once; toggling the trade filter does not rescan names.
    for (const g of categories) {
      g.total = 0; g.tradable = 0;
      for (const s of g.children) { s.total = 0; s.tradable = 0; }
    }
    const childByPair = new Map();
    for (const g of categories) for (const s of g.children)
      for (const [a,b] of s.pairs) childByPair.set(JSON.stringify([a,b]), s);
    for (const x of catalog.items) {
      const g = majorByCode.get(x.c1), s = childByPair.get(JSON.stringify([x.c1,x.c2]));
      if (g) { g.total++; g.tradable += Number(x.tradable); }
      if (s) { s.total++; s.tradable += Number(x.tradable); }
    }
    function visibleCategories(trade) {
      return categories.filter(c => c.placeholder || !trade || c.tradable > 0).map(c => ({...c,
        children: c.children.filter(s => !trade || s.tradable > 0)}));
    }
    function sanitizeState(value) {
      const result = {mode: ['default','custom','both'].includes(value?.mode) ? value.mode : 'default', names: {}, aliases: {}};
      if (object(value?.names)) for (const [id,v] of Object.entries(value.names))
        if (byId.has(Number(id)) && typeof v === 'string' && v.trim() && v.length <= 500) result.names[Number(id)] = v.trim();
      if (object(value?.aliases)) for (const [id,vs] of Object.entries(value.aliases))
        if (byId.has(Number(id)) && Array.isArray(vs)) result.aliases[Number(id)] = [...new Set(vs.filter(v => typeof v === 'string' && v.trim() && v.length <= 100).map(v => v.trim()))].slice(0,30);
      return result;
    }
    function names(x, state) {
      const personal = state.names[x.id] || '', aliases = state.aliases[x.id] || [];
      const base = state.mode !== 'custom' ? [x.zh,...x.aliases] : [];
      const custom = state.mode !== 'default' ? [personal,...aliases] : aliases;
      // Current GEland names rank before personal names and historical aliases.
      // A player can explicitly select custom-only to display their own version.
      const current = [x.en,x.alt,...(state.mode === 'custom' ? [personal,...aliases] : [x.zh])].filter(Boolean);
      const secondary = state.mode === 'custom' ? [] : [...(state.mode === 'both' ? [personal] : []),...aliases].filter(Boolean);
      const historical = state.mode === 'custom' ? [] : x.aliases;
      const fields = [...current,...secondary,...historical];
      return {primary: state.mode === 'custom' ? personal : (x.zh || (state.mode === 'both' ? personal : '')),
        personal, base, custom, fields, normalized: fields.map(norm), tiers:[current,secondary,historical].map(a=>a.map(norm))};
    }
    function matchScore(ns, q, tokens) {
      if(!tokens.length)return 0;
      let fields=[];
      for(let tier=0;tier<ns.tiers.length;tier++){
        fields.push(...ns.tiers[tier]);
        if(!tokens.every(t=>fields.some(f=>f.includes(t))))continue;
        const quality=fields.includes(q)?0:fields.some(f=>f.startsWith(q))?1:fields.some(f=>f.includes(q))?2:4;
        return tier*10+quality;
      }
      return -1;
    }
    function csvRows(text) {
      // Only the first unquoted record determines delimiter (a tab in a quoted
      // translation must not turn a CSV into TSV).
      let quoted = false, commas = 0, tabs = 0;
      for (let i=0;i<text.length;i++) {
        const c=text[i];
        if(c==='"') { if(quoted && text[i+1]==='"') i++; else quoted=!quoted; }
        else if(!quoted) { if(c==='\r'||c==='\n') break; if(c===',') commas++; if(c==='\t') tabs++; }
      }
      const delim=tabs>commas?'\t':',', out=[];
      let row=[],v='',quote=false;
      for(let i=0;i<text.length;i++) {
        const c=text[i];
        if(c==='"') { if(quote&&text[i+1]==='"'){v+='"';i++;}else quote=!quote; }
        else if(c===delim&&!quote){row.push(v);v='';}
        else if((c==='\n'||c==='\r')&&!quote){if(c==='\r'&&text[i+1]==='\n')i++;row.push(v);if(row.some(x=>x.trim()))out.push(row);row=[];v='';}
        else v+=c;
      }
      if(quote)throw Error('CSV 引號未閉合');
      row.push(v);if(row.some(x=>x.trim()))out.push(row);
      return out;
    }
    function parseText(input, Parser = root.DOMParser) {
      if (input.length > MAX_TEXT) throw Error('文本超過 65 MB 上限');
      const text=input.replace(/^\uFEFF/,'').trim();
      if(!text)throw Error('沒有資料');
      const map={},aliases={},categoryNames={};let unmatched=0,conflicts=0,invalid=0,textDate;
      const id = v => /^\d+$/.test(String(v ?? '').trim()) && Number.isSafeInteger(Number(v)) ? Number(v) : null;
      const fields = {
        item:['item_id','物品id'], text:['text_id','classid','id','文字id'],
        en:['en','english','官方英文'], zh:['zh','text','中文','譯名','繁體中文','中文名稱']
      };
      // Presence of IDs prohibits name fallback. A wrong ID must never silently
      // attach a translation to a similarly named, different item.
      function resolve(r) {
        let ids;
        if(own(r,'item')) {
          const n=id(r.item); ids=byId.has(n)?[n]:[];
          if(own(r,'text')) ids=ids.filter(i=>byId.get(i).tid===id(r.text));
        } else if(own(r,'text')) ids=byTid.get(id(r.text)) || [];
        else {const found=byEn.get(norm(r.en));ids=found?[...found]:[];if(ids.length>1)ids=[];}
        return ids;
      }
      function add(r) {
        const ids=resolve(r);
        const categoryId=!own(r,'item')&&own(r,'text')&&categoryTextIds.has(id(r.text))?id(r.text):null;
        if(!ids.length&&!categoryId){unmatched++;return;}
        if(typeof r.zh!=='string'||!r.zh.trim()||r.zh.length>500){invalid++;return;}
        const value=r.zh.trim();
        if(categoryId){
          if(categoryNames[categoryId]&&categoryNames[categoryId]!==value&&!ids.length)conflicts++;
          categoryNames[categoryId]=value;
        }
        for(const i of ids){
          if(map[i]&&map[i]!==value){aliases[i]=[...new Set([...(aliases[i]||[]),map[i]])].slice(-30);conflicts++;}
          map[i]=value;
        }
      }
      function record(r) {
        if(!object(r)){invalid++;return;}
        const lowered=Object.fromEntries(Object.entries(r).map(([k,v])=>[norm(k),v]));
        const parsed={};
        for(const [field,keys] of Object.entries(fields)) {
          const key=keys.find(k=>own(lowered,k));if(key!==undefined)parsed[field]=lowered[key];
        }
        add(parsed);
      }
      if(text.startsWith('<')) {
        if(!Parser)throw Error('此環境不支援 XML 解析');
        if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('不支援含 DTD／實體宣告的 XML');
        const doc=new Parser().parseFromString(text,'application/xml');
        if(doc.querySelector('parsererror'))throw Error('XML 格式錯誤');
        for(const n of doc.querySelectorAll('Text[ClassID][Text]'))add({text:n.getAttribute('ClassID'),zh:n.getAttribute('Text')});
      } else if(text.startsWith('{')||text.startsWith('[')) {
        const o=JSON.parse(text);
        if(object(o)&&(object(o.names)||object(o.texts))) {
          if(object(o.names))for(const [item,zh] of Object.entries(o.names))add({item,zh});
          if(object(o.texts))for(const [text,zh] of Object.entries(o.texts))add({text,zh});
          textDate=o.dictionaryDate ?? o.meta?.dictionaryDate;
          if(textDate!==undefined&&!validDate(textDate))throw Error('JSON dictionaryDate 需為有效 YYYY-MM-DD 文本日期');
          const clean=sanitizeState(o);
          for(const [i,vs] of Object.entries(clean.aliases))aliases[i]=[...new Set([...(aliases[i]||[]),...vs])].slice(0,30);
        } else if(Array.isArray(o))o.forEach(record);
        else throw Error('JSON 需為匯出格式或含 item_id/text_id 的陣列');
      } else {
        const rows=csvRows(text), h=rows[0].map(norm);
        const header=h.some(x=>Object.values(fields).flat().includes(x));
        if(header) {
          if(!h.some(x=>fields.zh.includes(x))||!h.some(x=>[...fields.item,...fields.text,...fields.en].includes(x)))throw Error('找不到 ID／英文與譯名欄位');
          for(const r of rows.slice(1))record(Object.fromEntries(h.map((k,i)=>[k,r[i]??''])));
        } else for(const r of rows)add({...(/^\d+$/.test(r[0]?.trim())?{text:r[0]}:{en:r[0]}),zh:r[1]});
      }
      const count=Object.keys(map).length;
      const categoryCount=Object.keys(categoryNames).length;
      if(!count&&!categoryCount&&!Object.values(aliases).some(a=>a.length))throw Error('沒有成功對應的物品或分類；請檢查 ID、欄位或英文重名');
      return {map,aliases,categoryNames,categoryCount,count,unmatched,conflicts,invalid,textDate};
    }
    function defaultCatalog(imported, textDate = imported?.textDate || catalog.meta.dictionaryDate || catalog.meta.dataDate) {
      if(!imported||(!Object.keys(imported.map).length&&!Object.keys(imported.categoryNames||{}).length))throw Error('請先在管理者區匯入預設文本');
      if(!validDate(textDate))throw Error('請填寫有效的 YYYY-MM-DD 文本日期');
      const categoryNames=imported.categoryNames||{};
      const previousDate=catalog.meta.dictionaryDate||catalog.meta.dataDate;
      const dated=c=>(c.dictionaryDate||textDate<=previousDate)?c:{...c,dictionaryDate:previousDate};
      const translatedCategory=c=>categoryNames[c.id]&&textDate>=(c.dictionaryDate||previousDate)?{...c,label:categoryNames[c.id],dictionaryDate:textDate}:dated(c);
      const updated={...catalog,meta:{...catalog.meta,dictionaryDate:textDate>previousDate?textDate:previousDate,dictionaryUpdatedAt:new Date().toISOString()},
        categories:catalog.categories.map(c=>({...translatedCategory(c),children:c.children.map(translatedCategory)})),
        items:catalog.items.map(x=>{
        const zh=imported.map[x.id];
        if(!zh)return dated(x);
        const newer=textDate>=(x.dictionaryDate||previousDate),primary=newer?zh:x.zh;
        return {...x,zh:primary,dictionaryDate:newer?textDate:(x.dictionaryDate||previousDate),aliases:[...new Set([...x.aliases,x.zh,zh,...(imported.aliases[x.id]||[])].filter(a=>a&&a!==primary))]};
      })};
      updated.meta.untranslated=updated.items.filter(x=>!x.zh).length;
      updated.meta.aliases=updated.items.filter(x=>x.aliases.length).length;
      return updated;
    }
    return {byId,byTid,categories,majorByCode,childByPair,visibleCategories,sanitizeState,names,matchScore,parseText,csvRows,defaultCatalog};
  }
  function decodeText(bytes) {
    const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
    let encoding='utf-8';
    if(b[0]===0xff&&b[1]===0xfe)encoding='utf-16le';
    else if(b[0]===0xfe&&b[1]===0xff)encoding='utf-16be';
    else if(b[0]===0x3c&&b[1]===0)encoding='utf-16le';
    else if(b[0]===0&&b[1]===0x3c)encoding='utf-16be';
    try{return new TextDecoder(encoding,{fatal:true}).decode(b);}catch(e){throw Error('無法解碼文本，請轉存為 UTF-8 或含 BOM 的 UTF-16');}
  }
  function crc32(bytes) {
    let c=0xffffffff;
    for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}
    return (c^0xffffffff)>>>0;
  }
  async function parseZip(buf, parseText) {
    const b=new Uint8Array(buf),v=new DataView(buf),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
    let e=-1;
    for(let p=b.length-22;p>=Math.max(0,b.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===b.length){e=p;break;}
    if(e<0)throw Error('此 IPF 不是支援的 ZIP 封裝；請先解出 dictionary_local.xml 再匯入');
    if(u16(e+4)||u16(e+6)||u16(e+8)!==u16(e+10))throw Error('不支援分卷 ZIP');
    const n=u16(e+10),start=u32(e+16),end=start+u32(e+12),candidates=[],entries=[];
    if(n===0xffff||start===0xffffffff||end>e)throw Error('ZIP 目錄損壞或使用不支援的 ZIP64');
    let p=start;
    for(let j=0;j<n;j++) {
      if(p+46>end||u32(p)!==0x02014b50)throw Error('ZIP 目錄損壞');
      const next=p+46+u16(p+28)+u16(p+30)+u16(p+32);
      if(next>end)throw Error('ZIP 目錄邊界錯誤');
      const name=new TextDecoder().decode(b.subarray(p+46,p+46+u16(p+28))).replace(/\\/g,'/');
      const item={name,flags:u16(p+8),method:u16(p+10),crc:u32(p+16),cs:u32(p+20),us:u32(p+24),off:u32(p+42)};
      entries.push(item);
      if(/\.xml$/i.test(name))candidates.push(item);
      p=next;
    }
    if(p!==end)throw Error('ZIP 目錄大小不符');
    // Deterministic language choice; do not accidentally import an English XML
    // merely because it is the largest file in the archive.
    async function readEntry(c) {
      if(c.flags&1)throw Error('這個 IPF 含加密資源；請先解出 dictionary_local.xml 再匯入');
      if(![0,8].includes(c.method))throw Error('不支援的 ZIP 壓縮方式');
      if(c.us>MAX_TEXT||c.cs>80*1024*1024)throw Error('字典解壓大小超過 65 MB 上限');
      if(c.off+30>start||u32(c.off)!==0x04034b50)throw Error('ZIP 檔頭損壞');
      if(u16(c.off+8)!==c.method||u16(c.off+6)!==c.flags)throw Error('ZIP 檔頭與目錄不一致');
      const off=c.off+30+u16(c.off+26)+u16(c.off+28);
      if(off+c.cs>start)throw Error('ZIP 資料邊界錯誤');
      let data=b.slice(off,off+c.cs);
      if(c.method===8) {
        if(!root.DecompressionStream)throw Error('瀏覽器不支援解壓縮，請使用新版 Chrome/Edge 或匯入 XML');
        let stream;
        try{stream=new Blob([data]).stream().pipeThrough(new root.DecompressionStream('deflate-raw'));}
        catch(e){throw Error('瀏覽器不支援 deflate-raw，請解出 XML 再匯入');}
        const reader=stream.getReader(),chunks=[];let size=0;
        while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>c.us||size>MAX_TEXT){await reader.cancel();throw Error('解壓資料超過宣告大小');}chunks.push(value);}
        data=new Uint8Array(size);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}
      }
      if(data.length!==c.us||crc32(data)!==c.crc)throw Error('IPF 內部 CRC 或大小驗證失敗');
      return decodeText(data);
    }
    const local=candidates.filter(c=>/(^|\/)dictionary_local\.xml$/i.test(c.name));
    if(local.length>1)throw Error('封包含多份 dictionary_local.xml');
    if(local.length===1)return parseText(await readEntry(local[0]));
    if(candidates.length===1)return parseText(await readEntry(candidates[0]));
    if(candidates.length>1)throw Error('封包含多份 XML，請解出要使用的 dictionary_local.xml 後匯入');
    // Some game IPFs obfuscate member names, so their XML files have no .xml
    // suffix. Inspect only bounded, unencrypted entries and accept a unique
    // document that actually maps text IDs to this catalog.
    const matches=[];let inspected=0;
    for(const c of entries) {
      if(c.name.endsWith('/')||(c.flags&1)||![0,8].includes(c.method)||c.us>MAX_TEXT||c.cs>80*1024*1024)continue;
      if(inspected+c.us>MAX_TEXT)throw Error('IPF 內含多個檔案，檢查上限為 65 MB；請解出 dictionary_local.xml 再匯入');
      inspected+=c.us;
      let text;
      try{text=await readEntry(c)}catch(e){continue;}
      if(!/^\s*</.test(text)||!/<(?:Dictionary|Text)\b/i.test(text))continue;
      try {
        const imported=parseText(text);
        if(imported.count||imported.categoryCount)matches.push(imported);
      } catch(e) {}
      if(matches.length>1)throw Error('IPF 內有多份可配對字典，請解出 dictionary_local.xml 再匯入');
    }
    if(matches.length===1)return matches[0];
    throw Error('找不到含可配對文字 ID 的字典 XML；請解出 dictionary_local.xml 再匯入');
  }
  const api={create,norm,decodeText,crc32,parseZip};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.GE_CORE=api;
})(typeof window==='object'?window:globalThis);
