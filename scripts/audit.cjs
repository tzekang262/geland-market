const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const path=require('node:path'),root=path.join(__dirname,'..'),ctx={window:{}};
const bytes=fs.readFileSync(path.join(root,'catalog.js'));vm.runInNewContext(bytes.toString('utf8'),ctx);
const d=ctx.window.GE_CATALOG,c=require('../core.js').create(d),ids=new Set(),pairs=new Map();
for(const category of d.categories)for(const s of category.children)pairs.set(JSON.stringify([category.code,s.code]),{category,s,total:0,trade:0});
for(const x of d.items){assert.ok(!ids.has(x.id),'duplicate item ID '+x.id);ids.add(x.id);const p=pairs.get(JSON.stringify([x.c1,x.c2]));assert.ok(p,'orphan item '+x.id);p.total++;p.trade+=Number(x.tradable);}
assert.equal(ids.size,28890);assert.equal(pairs.size,188);
console.log(JSON.stringify({catalogSha256:crypto.createHash('sha256').update(bytes).digest('hex'),items:ids.size,sourcePairs:pairs.size,orphans:0,tradable:d.items.filter(x=>x.tradable).length,visibleMajors:c.visibleCategories(false).length,tradeMajors:c.visibleCategories(true).length,noEnglish:d.items.filter(x=>!x.en).length,untranslated:d.items.filter(x=>!x.zh).length},null,2));
if(process.argv.includes('--write')){
  const lines=['# 分類與資料稽核','','此報告由 `node scripts/audit.cjs --write` 產生。來源為儲存庫現有 `catalog.js`；未取得原始 IES、完整漢化 IPF 或遊戲市場選單的新證據，不能據此認證遊戲正式分類名稱。','','## 顯示規則','','- 保留所有原始物品與 IES 歸屬；僅在選單顯示層合併「非零文字 ID、中文名、英文名」三者相同的分類。','- Costume 與 LCos：文字 ID 均為 55369，字典名均為「裝飾 / Costume」，共用「裝飾」選單。','- Badge 的 Exploration 與帶尾端空白的 Exploration：文字 ID 同為 61562，共用「探索」。','- Weapon_Brac4 / Weapon_Brac5：文字 ID 同為 1290，共用「特殊手鐲」。此為顯示分組，不推斷兩類裝備可互用。','- Instant 的主要與細項名稱依本次需求改為「即時生效道具」。','- 所有其他名稱沿用現有字典；沒有憑代碼另創正式譯名。','','## 尚需原始資料確認','','- Etc_Food 與 Etc_Drug 都被既有資料指向 63544（藥劑 / Medicine），不能只憑 Food 代碼改稱料理，亦未移動其物品。','- Badge / Settlement 的「終結者 / Pioneer」、Etc_Expension 的「目錄擴大 / Extend」、Weapon_ArmShield 的「暗盾牌 / Armshield」等名稱語義可疑；保留現有資料，待管理者提供正式類別字典核對。','- Aur、Sof、Vis、Feso 沿用字典中的專名，沒有自創中文名。','- 132 筆缺少可用官方英文、2,256 筆沒有預設漢化；均保留。','','## 全部原始分類組合','','| 主要代碼 | 細項代碼 | 文字 ID | 現有字典中文 | 現有字典英文 | 全部 | 可交易 |','| --- | --- | ---: | --- | --- | ---: | ---: |'];
  const safe=s=>String(s).replace(/\|/g,'\\|').replace(/\r?\n/g,' ');
  for(const {category,s,total,trade} of pairs.values())lines.push(`| ${safe(category.code)} | ${safe(s.code)} | ${s.id} | ${safe(s.label)} | ${safe(s.english)} | ${total} | ${trade} |`);
  fs.mkdirSync(path.join(root,'docs'),{recursive:true});fs.writeFileSync(path.join(root,'docs/category-audit.md'),lines.join('\n')+'\n');
}
