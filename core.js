'use strict';
// Shared, dependency-free browser logic. Node tests use the same implementation.
(function (root) {
  const norm = s => String(s ?? '').normalize('NFKC').toLowerCase().trim();
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  const own = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
  const MAX_TEXT = 65 * 1024 * 1024;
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
    const label = c => c?.code === 'Instant' ? '即時生效道具' : (c?.label || c?.english || '未分類');
    for (const c of catalog.categories) {
      const key = identity(c);
      let group = groups.get(key);
      if (!group) {
        group = {...c, label: label(c), codes: [], children: [], childGroups: new Map()};
        groups.set(key, group); categories.push(group);
      }
      group.codes.push(c.code); majorByCode.set(c.code, group);
      for (const s of c.children) {
        const sk = identity(s);
        let child = group.childGroups.get(sk);
        if (!child) {
          child = {...s, label: label(s), pairs: []};
          group.childGroups.set(sk, child); group.children.push(child);
        }
        child.pairs.push([c.code, s.code]);
      }
    }
    const priority = ['Weapon','Armor','Acc','Costume','Consume','Etc','Artifact','Relic','Transfer','Badge','Quest','Instant','LCos'];
    const rank = c => priority.includes(c.code) ? priority.indexOf(c.code) : priority.length;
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
      return categories.filter(c => !trade || c.tradable > 0).map(c => ({...c,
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
      const fields = [x.en,x.alt,...base,...custom].filter(Boolean);
      return {primary: state.mode === 'custom' ? personal : (state.mode === 'both' && personal ? personal : x.zh),
        personal, base, custom, fields, normalized: fields.map(norm)};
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
      const map={},aliases={};let unmatched=0,conflicts=0,invalid=0;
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
        if(!ids.length){unmatched++;return;}
        if(typeof r.zh!=='string'||!r.zh.trim()||r.zh.length>500){invalid++;return;}
        const value=r.zh.trim();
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
        if(object(o)&&object(o.names)) {
          for(const [item,zh] of Object.entries(o.names))add({item,zh});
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
      if(!count&&!Object.values(aliases).some(a=>a.length))throw Error('沒有成功對應的物品；請檢查 ID、欄位或英文重名');
      return {map,aliases,count,unmatched,conflicts,invalid};
    }
    function defaultCatalog(imported) {
      if(!imported||!Object.keys(imported.map).length)throw Error('請先在管理者區匯入預設文本');
      const updated={...catalog,meta:{...catalog.meta, dictionaryUpdatedAt:new Date().toISOString()},items:catalog.items.map(x=>{
        const zh=imported.map[x.id];
        return zh ? {...x,zh,aliases:[...new Set([...x.aliases,x.zh,...(imported.aliases[x.id]||[])].filter(a=>a&&a!==zh))]} : x;
      })};
      updated.meta.untranslated=updated.items.filter(x=>!x.zh).length;
      updated.meta.aliases=updated.items.filter(x=>x.aliases.length).length;
      return updated;
    }
    return {byId,byTid,categories,majorByCode,childByPair,visibleCategories,sanitizeState,names,parseText,csvRows,defaultCatalog};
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
    const n=u16(e+10),start=u32(e+16),end=start+u32(e+12),candidates=[];
    if(n===0xffff||start===0xffffffff||end>e)throw Error('ZIP 目錄損壞或使用不支援的 ZIP64');
    let p=start;
    for(let j=0;j<n;j++) {
      if(p+46>end||u32(p)!==0x02014b50)throw Error('ZIP 目錄損壞');
      const next=p+46+u16(p+28)+u16(p+30)+u16(p+32);
      if(next>end)throw Error('ZIP 目錄邊界錯誤');
      const name=new TextDecoder().decode(b.subarray(p+46,p+46+u16(p+28))).replace(/\\/g,'/');
      if(/\.xml$/i.test(name))candidates.push({name,flags:u16(p+8),method:u16(p+10),crc:u32(p+16),cs:u32(p+20),us:u32(p+24),off:u32(p+42)});
      p=next;
    }
    if(p!==end)throw Error('ZIP 目錄大小不符');
    // Deterministic language choice; do not accidentally import an English XML
    // merely because it is the largest file in the archive.
    const local=candidates.filter(c=>/(^|\/)dictionary_local\.xml$/i.test(c.name));
    const chosen=local.length?local:candidates;
    if(chosen.length!==1)throw Error(chosen.length?'封包含多份 XML，請解出要使用的 dictionary_local.xml 後匯入':'找不到字典 XML');
    const c=chosen[0];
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
    return parseText(decodeText(data));
  }
  const api={create,norm,decodeText,crc32,parseZip};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.GE_CORE=api;
})(typeof window==='object'?window:globalThis);
