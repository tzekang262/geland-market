# GEland 市場物品查詢 v0.1

一頁式、靜態網站。無須登入、無伺服器資料庫，不會連線 GE。使用者自訂漢化保留在瀏覽器 localStorage（同一瀏覽器及網站位置）；可匯出 JSON 備份。

## 測試網站
- 解壓縮本資料夾，使用 Chrome/Edge 開啟 index.html；若瀏覽器限制本機剪貼簿，會提供手動複製。
- 單檔預覽 HTML 另行提供，毋須解壓縮。
- 搜尋「元素寶石」、「Elemental Jewel」、「元素 jewel」，或選擇「武器」→「長劍」。
- 預設僅顯示 IES 標記 Tradable=TRUE；取消勾選可查詢全物品。此欄並不保證實際市場允許交易。
- 上方為已符合的名稱／關鍵字／別名，下方為編輯距離近似名稱或根據已匹配名稱的英文相關詞推測出的未漢化物品（不是正式譯名）。

## 使用者匯入
點「漢化版本」。支援未加密 ZIP/IPF（含 dictionary_local.xml 格式的 `<Dictionary><Text ClassID="..." Text="..."/></Dictionary>`）、UTF-8 XML、CSV/TSV、TXT、JSON。需要支援 DecompressionStream deflate-raw 的瀏覽器；加密 IPF 必須先自行解出 XML。無法唯一識別的英文名稱不會強制配對；建議用 ID。

CSV 範例：
```
text_id,zh
68578,元素珠
```
或 `item_id,zh`，其中 `21804,元素珠`。英文欄可用 `en,zh`，但重名物品須改用 ID。個人簡稱可在設定輸入物品 ID 與簡稱。匯入後預設採兩份字典共同搜尋，亦可單獨使用自訂或預設版本。

## 管理者更新預設漢化
1. 開啟本網站 `index.html?admin=1`（或正式網址附 `?admin=1`）。這只是本機資料輸出模式，不是有登入權限的後台，不會修改線上網站。
2. 建議先使用獨立瀏覽器設定檔，或清除該瀏覽器原有自訂資料，避免意外把私人別名合併進公開資料。
3. 在漢化版本面板匯入新 `dictionary.ipf` 或 XML，確認匯入筆數。
4. 按「匯出管理者預設資料」，取得新的 `catalog.js`，以其取代網站同名檔案，再上傳至 GitHub。
5. 這個流程可更新已有物品的名稱與別名；遊戲新增物品 ID／分類時，需重新提取新版 IES 與官方字典建立 catalog.js，不能只匯入中文檔。

## GitHub Pages 部署
確認有權公開分發遊戲名稱與漢化對照資料後，登入 GitHub，建立自己的 public repository（例如 geland-market）。將 index.html、style.css、app.js、catalog.js、.nojekyll 放在儲存庫根目錄。進入 Settings > Pages > Build and deployment，Source 選 Deploy from a branch，Branch 選 main / (root)，Save。GitHub 顯示的網址才是正式公開網站。這個包未曾公開部署。

## 資料來源與限制
- 2026/11/18 IES 50 個 Item 資源，30,295 原始列，按 ClassID 去重為 28,890；後出現的列覆蓋前列。皆通過資源 CRC、解析邊界和列 ID 一致性檢查。
- 11/18 官方顯示字典（已驗證 CRC）；英文顯示名優先，IES EngName 為備用；尚未逐件遊戲市場實測。132 個物品缺乏可用英文，仍保留但不提供英文複製。
- 中文來源：使用者上傳的 11/18 母檔，加上可讀取的 581 筆複核 CSV、55 筆活動修正 CSV，另恢復梅蒂絲。非直接讀取最後發布的完整 IPF，不宣稱與玩家目前檔案完全一致。10/30 封包與母檔產生歷史譯名對照。原本中英黏連的物品名稱依指示暫不修正；網站會標示中英混合譯名。
- IES 有 13 個第一級代碼、188 個第二級代碼組合；實際市場選單的順序、是否顯示全部分類未取得直接證據，暫採常用分類先列、細項依 IES 資料順序，名稱依現有字典，重名顯示代碼區別。未冒稱與遊戲 UI 完全相同。
- 物品圖示目前為自製的分類符號，不含遊戲美術；沒有 AI 自動替物品命名。
- 目前測試：Node JavaScript 核心邏輯及資料完整性、CSV 三種鍵配對、IPF 解壓與 CRC 均通過。瀏覽器環境阻擋 file:// 與 localhost 導航，未完成端到端 UI、DOM XML 匯入、剪貼簿、手機畫面實測。發布前請用真實瀏覽器再測一次。
