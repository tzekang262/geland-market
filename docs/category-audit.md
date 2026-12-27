# 分類與資料稽核

此報告由 `node scripts/audit.cjs --write` 產生。資料日期依網站 `catalog.js`；市場系列名稱與順序由管理者明確提供。沒有自行推定內部道具可見性。

## 顯示規則

- 市場系列固定依序：裝飾、其他、配件、防具、消耗、消耗類、武器、精煉卷軸。
- 「消耗」是依管理者要求保留的獨立空選項，不賦予猜測的 IES 代碼／文字 ID、不併入 Consume（消耗類）、不指派任何原始物品，交易模式也不隱藏。
- 維持兩級下拉。取消交易限制後，工藝品、聖物、勛章、任務類、實時仍在「其他原始分類」群組可查，不排除其物品。
- 保留所有原始物品與 IES 歸屬；僅在選單顯示層合併「非零文字 ID、中文名、英文名」三者相同的分類。
- Costume 與 LCos：文字 ID 均為 55369，字典名均為「裝飾 / Costume」，共用「裝飾」選單。
- Badge 的 Exploration 與帶尾端空白的 Exploration：文字 ID 同為 61562，共用「探索」。
- Weapon_Brac4 / Weapon_Brac5：文字 ID 同為 1290，共用「特殊手鐲」。此為顯示分組，不推斷兩類裝備可互用。
- 新增 `Weapon_Rod2` 原始代碼；其文字 ID 1295、中文與英文標籤均與 `Weapon_Rod` 相同，因此共用顯示名稱但保留原始代碼。
- Instant 的主要與細項名稱恢復既有漢化「實時」，不在程式硬編另一個譯名。
- 管理者字典匯入依分類文字 ID 同步更新名稱；個人字典不修改分類。

## 尚需原始資料確認

- Etc_Food 與 Etc_Drug 都被既有資料指向 63544（藥劑 / Medicine），不能只憑 Food 代碼改稱料理，亦未移動其物品。
- Badge / Settlement 的「終結者 / Pioneer」、Etc_Expension 的「目錄擴大 / Extend」、Weapon_ArmShield 的「暗盾牌 / Armshield」等名稱語義可疑；保留現有資料，待管理者提供正式類別字典核對。
- Aur、Sof、Vis、Feso 沿用字典中的專名，沒有自創中文名。
- 132 筆缺少可用官方英文、713 筆沒有預設漢化；均保留。
- 未取得道具可見性規則，不新增排除條件。

## 全部原始分類組合

| 主要代碼 | 細項代碼 | 文字 ID | 現有字典中文 | 現有字典英文 | 全部 | 可交易 |
| --- | --- | ---: | --- | --- | ---: | ---: |
| Etc | Etc_Vis | 55298 | Vis | Vis | 1 | 1 |
| Etc | Etc_Feso | 58899 | Feso | Feso | 5 | 5 |
| Etc | Etc_Ammo | 67746 | 子彈 | Bullets | 184 | 143 |
| Etc | Etc_Etc | 276936 | 一般道具 | General Item | 1533 | 526 |
| Etc | Etc_Drug | 63544 | 藥劑 | Medicine | 18 | 11 |
| Etc | Etc_Food | 63544 | 藥劑 | Medicine | 1 | 0 |
| Etc | Etc_EXPCard | 63634 | 經驗值卡片 | EXP Card | 5 | 0 |
| Etc | Etc_Summon | 63771 | 召喚物 | Summon Item | 8 | 0 |
| Etc | Etc_Tools | 67531 | 道具 | Equipment | 39 | 22 |
| Etc | Etc_Ore | 67538 | 礦物 | Ore | 66 | 64 |
| Etc | Etc_Material | 68095 | 材料 | Material | 737 | 679 |
| Etc | Etc_Key | 137265 | 鑰匙 | Key | 164 | 142 |
| Etc | Etc_Farm | 84858 | 農場 | Farm | 44 | 42 |
| Etc | Etc_Coupon | 67780 | 優惠卷 | Coupon | 827 | 482 |
| Etc | Etc_Enchant | 137266 | 精催 | Enchant | 202 | 104 |
| Etc | Etc_Catalyst | 67741 | 魔力消耗物 | Catalyst | 10 | 10 |
| Etc | Etc_Quest | 71079 | 任務類 | Quest | 86 | 61 |
| Etc | Etc_Reinforce | 137267 | 催化劑 | Enhance-Socket | 125 | 77 |
| Etc | Etc_Textbook | 276938 | 手冊 | Manual | 179 | 8 |
| Etc | Etc_Promotion | 55472 | 覺醒 | Stimulated | 22 | 15 |
| Etc | Etc_Jewel | 241858 | 珠寶 | Jewel | 24 | 23 |
| Etc | Etc_Pet | 137286 | 寵物 | Pet | 191 | 112 |
| Etc | Etc_Lumin | 69628 | 流明石Lumin | Lumin | 161 | 155 |
| Etc | Etc_CharCard | 68612 | 角色卡 | Character Card | 325 | 113 |
| Etc | Etc_CharCard_R | 197012 | 角色卡(稀有) | Character Card (Rare) | 568 | 183 |
| Etc | Etc_Log | 156983 | 開拓者雜誌 | Pioneer Journal | 134 | 0 |
| Etc | Etc_Pass | 276946 | 通行證 | Pass | 43 | 9 |
| Etc | Etc_Expension | 111233 | 目錄擴大 | Extend | 73 | 41 |
| Etc | Etc_PremiumS | 276947 | 高級服務 | Premium Service | 44 | 12 |
| Etc | Etc_Status | 16942 | 能力值 | Status | 17 | 12 |
| Etc | Etc_Recipe | 74637 | 鑄造手冊 | Recipe | 1253 | 972 |
| Etc | Etc_Stance | 78837 | 戰鬥姿勢書本 | Stance Book | 5 | 5 |
| Badge | Exploration | 61562 | 探索 | Exploration | 6 | 0 |
| Badge | Settlement | 138468 | 終結者 | Pioneer | 53 | 0 |
| Badge | Accomplish | 138469 | 業績 | Accomplishment | 342 | 0 |
| Badge | Prize | 61845 | 頒獎 | Award | 47 | 0 |
| Badge | Achieve | 61736 | 成就 | Achievement | 120 | 0 |
| Badge | Party | 241453 | 黨派 | Faction | 84 | 0 |
| Badge | Exploration  | 61562 | 探索 | Exploration | 6 | 0 |
| Armor | Armor_None | 27203 | 沒有 | None | 4 | 0 |
| Armor | Armor_Leather | 58776 | 皮甲 | Leather Armor | 194 | 130 |
| Armor | Armor_Coat | 58777 | 大衣 | Coat | 187 | 125 |
| Armor | Armor_Metal | 58779 | 重甲 | Metal Armor | 111 | 70 |
| Armor | Armor_Robe | 58778 | 法袍 | Robe | 198 | 151 |
| Armor | Armor_Belt1 | 147605 | 腰帶 | Belt | 110 | 45 |
| Armor | Armor_Boots1 | 15339 | 鞋子 | Shoes | 97 | 43 |
| Armor | Armor_Glove1 | 15338 | 手套 | Gloves | 93 | 42 |
| Artifact | Artifact_None | 27203 | 沒有 | None | 1 | 0 |
| Artifact | Artifact_Normal | 17002 | 一般 | General | 74 | 0 |
| Artifact | Artifact_Elite | 24313 | 菁英 | Elite | 96 | 0 |
| Artifact | Artifact_Unique | 24312 | 稀有 | Unique | 150 | 0 |
| Artifact | Artifact_Character | 108985 | 角色 | Character | 168 | 0 |
| Costume | Costume_Back | 63136 | 背部裝飾 | Back Costume | 833 | 87 |
| Costume | Costume_Breast | 63539 | 胸部裝飾 | Chest Costume | 2 | 0 |
| Costume | Costume_Body | 66123 | 身體裝飾 | Body Costume | 1348 | 719 |
| Costume | Costume_Sabre | 246909 | 軍刀裝飾 | Sabre Costume | 62 | 34 |
| Costume | Costume_Javelin | 248979 | 梭鏢裝飾 | Javelin Costume | 43 | 26 |
| Costume | Costume_Staff | 248980 | 法杖裝飾 | Staff Costume | 54 | 30 |
| Costume | Costume_Sword | 248981 | 長劍裝飾 | Sword Costume | 83 | 49 |
| Costume | Costume_Shotgun | 248982 | 霰彈槍裝飾 | Shotgun Costume | 50 | 28 |
| Costume | Costume_Polearm | 248983 | 斧戟裝飾 | Polearm Costume | 68 | 38 |
| Costume | Costume_Blunt | 248984 | 戰錘裝飾 | Blunt Costume | 49 | 31 |
| Costume | Costume_Lute | 248985 | 樂器裝飾 | Lute Costume | 35 | 21 |
| Costume | Costume_Dagger | 246250 | 匕首裝飾 | Dagger Costume | 90 | 51 |
| Costume | Costume_Rapier | 248986 | 西洋劍裝飾 | Rapier Costume | 62 | 34 |
| Costume | Costume_THSword | 248987 | 巨劍裝飾 | Great Sword Costume | 70 | 38 |
| Costume | Costume_Rod | 248988 | 權杖裝飾 | Rod Costume | 86 | 46 |
| Costume | Costume_Rifle | 248989 | 長槍裝飾 | Rifle Costume | 77 | 44 |
| Costume | Costume_FireBrc | 248990 | 火炎手鐲裝飾 | Flame Bracelet Costume | 46 | 23 |
| Costume | Costume_Leguard | 248991 | 護腿裝飾 | Leg-guard Costume | 36 | 21 |
| Costume | Costume_Pistol | 247450 | 手槍裝飾 | Pistol Costume | 64 | 35 |
| Costume | Costume_CrossBow | 248992 | 石弓裝飾 | Crossbow Costume | 45 | 24 |
| Costume | Costume_Cannon | 248993 | 加農炮裝飾 | Cannon Costume | 49 | 26 |
| Costume | Costume_Knuckle | 248994 | 拳套裝飾 | Knuckle Costume | 46 | 26 |
| Costume | Costume_Weapon | 66719 | 武器服飾 | Weapon Costume | 43 | 42 |
| Costume | Costume_Crescent | 248998 | 月刃裝飾 | Crescent Costume | 28 | 15 |
| Costume | Costume_Tonfa | 248999 | 拐棍裝飾 | Tonfa Costume | 16 | 10 |
| Costume | Costume_Rosario | 249001 | 吊鏈裝飾 | Rosario Costume | 3 | 2 |
| Costume | Costume_Pendant | 249002 | 墜鍊裝飾 | Pendant Costume | 6 | 4 |
| Costume | Costume_Book | 249004 | 魔法書裝飾 | Grimoire Costume | 49 | 23 |
| Costume | Costume_LghtBrc | 248997 | 雷電手鐲裝飾 | Lightning Bracelet Costume | 45 | 22 |
| Costume | Costume_ElemBrc | 245163 | 特殊手鐲裝飾 | Special Bracelet Costume | 60 | 31 |
| Costume | Costume_IceBrc | 248996 | 冰寒手鐲裝飾 | Ice Bracelet Costume | 37 | 18 |
| Costume | Costume_Shield | 249000 | 盾牌裝飾 | Shield Costume | 26 | 16 |
| Costume | Costume_ArmShield | 249005 | 暗盾牌裝飾 | Arm Shield Costume | 2 | 1 |
| Costume | Costume_HeavyRifle | 249006 | 重型步槍裝飾 | Large Caliber Rifle Costume | 23 | 11 |
| Costume | Costume_Cube | 139058 | 魔方裝飾 | Cube Costume | 15 | 7 |
| Costume | Costume_Tool | 249010 | 鐵錘裝飾 | Hammer Costume | 5 | 4 |
| Costume | Costume_Face | 70574 | 臉部裝飾 | Costume | 188 | 86 |
| Costume | Costume_Head | 138472 | 帽子裝飾 | Hat Costume | 445 | 229 |
| Costume | Costume_Hair | 138473 | 髮型裝飾 | Hair Costume | 697 | 376 |
| Costume | Costume_Shoulder | 79182 | 肩膀裝飾 | Shoulder Costume | 2 | 0 |
| Consume | Consume_Drug | 63544 | 藥劑 | Medicine | 418 | 257 |
| Consume | Consume_Guide | 63581 | 儀態教學集 | Guide Book | 10 | 10 |
| Consume | Consume_Etc | 138470 | 其他(消耗品) | Others (Consumtion) | 1471 | 457 |
| Consume | Consume_Tools | 138774 | 工具(消耗品) | Tool (Consumtion) | 65 | 53 |
| Consume | Consume_EXPCard | 63634 | 經驗值卡片 | EXP Card | 141 | 5 |
| Consume | Consume_Food | 63691 | 料理 | Food | 305 | 126 |
| Consume | Consume_Summon | 63771 | 召喚物 | Summon Item | 311 | 293 |
| Consume | Consume_SumStone | 89645 | 召喚石 | Summon Stone | 535 | 177 |
| Consume | Consume_Package | 273328 | 大禮包 | Package | 1075 | 848 |
| Consume | Consume_AmmoBox | 273329 | 彈藥箱 | Ammo Box | 12 | 0 |
| Consume | Consume_PointCard | 273330 | 點數卡 | Point Card | 46 | 19 |
| Consume | Consume_Farm | 276914 | 農場（消耗品） | Farm (Consumable) | 9 | 5 |
| Consume | Consume_Storybook | 112204 | 故事書 | Story Book | 21 | 0 |
| Consume | Consume_Quest | 273332 | 任務(消耗品) | Quest(Consumable) | 5 | 0 |
| Consume | Consume_EpScroll | 250762 | 劇集 | Episode  | 21 | 0 |
| Consume | Consume_Bless | 165714 | 祝福 | Blessing | 277 | 277 |
| Consume | Consume_RelicBox | 275938 | 遺物盒 | Relic Box | 4 | 1 |
| Consume | Consume_WingCoupon | 129046 | 背飾兌換券 | Back Coustume Coupon | 61 | 28 |
| Consume | Consume_Stance | 78837 | 戰鬥姿勢書本 | Stance Book | 280 | 179 |
| LCos | Costume_Weapon | 66719 | 武器服飾 | Weapon Costume | 2 | 0 |
| Acc | Acc_Ear | 55372 | 耳環 | Earring | 123 | 39 |
| Acc | Acc_None | 27203 | 沒有 | None | 2 | 0 |
| Acc | Acc_Necklace | 15336 | 項鍊 | Necklace | 196 | 114 |
| Acc | Acc_Ring | 55264 | 戒指 | Ring | 2791 | 2541 |
| Quest | Etc_Etc | 276936 | 一般道具 | General Item | 25 | 0 |
| Quest | Quest_item | 71079 | 任務類 | Quest | 1859 | 0 |
| Instant | Instant | 72935 | 實時 | Instant | 47 | 0 |
| Transfer | Transfer_Rod | 79189 | 權杖(卷軸) | Rod (Scroll) | 18 | 18 |
| Transfer | Transfer_Tool | 79192 | 槌子(卷軸) | Hammer (Scroll) | 10 | 10 |
| Transfer | Transfer_Pendant | 79198 | 墜鍊(卷軸) | Pendant (Scroll) | 17 | 17 |
| Transfer | Transfer_Rapier | 79201 | 西洋劍(卷軸) | Rapier (Scroll) | 15 | 15 |
| Transfer | Transfer_Dagger | 79204 | 匕首(卷軸) | Dagger (Scroll) | 27 | 27 |
| Transfer | Transfer_THSword | 79207 | 巨劍(卷軸) | Great Sword (Scroll) | 16 | 16 |
| Transfer | Transfer_Sword | 79210 | 長劍(卷軸) | Sword (Scroll) | 15 | 15 |
| Transfer | Transfer_Rifle | 79213 | 長槍(卷軸) | Rifle (Scroll) | 15 | 15 |
| Transfer | Transfer_Lute | 79216 | 樂器(卷軸) | Lute (Scroll) | 15 | 15 |
| Transfer | Transfer_Sabre | 79219 | 軍刀(卷軸) | Sabre (Scroll) | 15 | 15 |
| Transfer | Transfer_Polearm | 79222 | 斧戟(卷軸) | Polearm (Scroll) | 15 | 15 |
| Transfer | Transfer_Javelin | 79225 | 梭鏢(卷軸) | Javelin  (Scroll) | 15 | 15 |
| Transfer | Transfer_Pistol | 79228 | 手槍(卷軸) | Pistol (Scroll) | 15 | 15 |
| Transfer | Transfer_Shield | 79231 | 盾牌(卷軸) | Shield (Scroll) | 12 | 12 |
| Transfer | Transfer_Cannon | 79234 | 加農炮(卷軸) | Cannon (Scroll) | 15 | 15 |
| Transfer | Transfer_Staff | 79237 | 法杖(卷軸) | Staff (Scroll) | 14 | 14 |
| Transfer | Transfer_Crossbow | 79243 | 石弓(卷軸) | Crossbow (Scroll) | 15 | 15 |
| Transfer | Transfer_Shotgun | 79246 | 霰彈槍(卷軸) | Shotgun (Scroll) | 15 | 15 |
| Transfer | Transfer_Blunt | 79249 | 戰錘(卷軸) | Blunt (Scroll) | 14 | 14 |
| Transfer | Transfer_Knuckle | 79252 | 拳套(卷軸) | Knuckle (Scroll) | 15 | 15 |
| Transfer | Transfer_Legguard | 79255 | 護腿(卷軸) | Leg-Guards (Scroll) | 12 | 12 |
| Transfer | Transfer_Brac5 | 79258 | 特手(卷軸) | Special Bracelet (Scroll) | 15 | 15 |
| Transfer | Transfer_Brac1 | 79261 | 火手(卷軸) | Bracelet of Fire (Scroll) | 15 | 15 |
| Transfer | Transfer_Brac3 | 79264 | 電手(卷軸) | Lightning Bracelet (Scroll) | 15 | 15 |
| Transfer | Transfer_Brac2 | 79267 | 冰手(卷軸) | Ice Bracelet (Scroll) | 15 | 15 |
| Transfer | Transfer_Crescent | 79270 | 月刃(卷軸) | Crecent (Scroll) | 15 | 15 |
| Transfer | Transfer_Tonfa | 79273 | 拐棍(卷軸) | Tonfa (Scroll) | 15 | 15 |
| Transfer | Transfer_Book | 79286 | 魔法書(卷軸) | Magic Scroll (Scroll) | 18 | 18 |
| Transfer | Transfer_Cube | 79299 | 魔方(卷軸) | Cube (Scroll) | 11 | 11 |
| Transfer | Transfer_Rosario | 79325 | 吊鏈(卷軸) | Rosario (Scroll) | 10 | 10 |
| Transfer | Transfer_HeavyRifle | 79638 | 重型步槍(卷軸) | IBR-620 Large Caliber Rifle (Scroll) | 9 | 9 |
| Weapon | Weapon_None | 27203 | 沒有 | None | 1 | 0 |
| Weapon | Weapon_Sword | 16696 | 長劍 | Sword | 196 | 141 |
| Weapon | Weapon_Dagger | 1268 | 匕首 | Dagger | 254 | 170 |
| Weapon | Weapon_Shield | 1274 | 盾牌 | Shield | 129 | 103 |
| Weapon | Weapon_Rod | 1295 | 權杖 | Rod | 171 | 115 |
| Weapon | Weapon_Rod2 | 1295 | 權杖 | Rod | 0 | 0 |
| Weapon | Weapon_Rifle | 1283 | 長槍 | Rifle | 187 | 137 |
| Weapon | Weapon_Pistol | 1284 | 手槍 | Pistol | 162 | 116 |
| Weapon | Weapon_Sabre | 1271 | 軍刀 | Sabre | 177 | 127 |
| Weapon | Weapon_Rapier | 1267 | 西洋劍 | Rapier | 130 | 85 |
| Weapon | Weapon_Staff | 1289 | 法杖 | Staff | 111 | 66 |
| Weapon | Weapon_Polearm | 1272 | 斧戟 | Polearm | 210 | 159 |
| Weapon | Weapon_THSword | 1269 | 巨劍 | Great Sword | 211 | 160 |
| Weapon | Weapon_Brac1 | 1291 | 火炎手鐲 | Bracelet of Fire | 143 | 98 |
| Weapon | Weapon_Brac2 | 1293 | 冰寒手鐲 | Bracelet of Ice | 137 | 92 |
| Weapon | Weapon_Brac3 | 1292 | 雷電手鐲 | Bracelet of Lightning | 137 | 91 |
| Weapon | Weapon_Brac5 | 1290 | 特殊手鐲 | Special Bracelet | 76 | 36 |
| Weapon | Weapon_Knuckle | 1277 | 拳套 | Knuckle | 136 | 87 |
| Weapon | Weapon_Legguard | 1278 | 護腿 | Leg-Guards | 108 | 72 |
| Weapon | Weapon_Shotgun | 1287 | 霰彈槍 | Shotgun | 143 | 96 |
| Weapon | Weapon_Crossbow | 1286 | 石弓 | Crossbow | 91 | 47 |
| Weapon | Weapon_Cannon | 1285 | 加農炮 | Cannon | 102 | 59 |
| Weapon | Weapon_Blunt | 1276 | 戰錘 | Blunt | 112 | 71 |
| Weapon | Weapon_Javelin | 1273 | 梭鏢 | Javelin | 83 | 43 |
| Weapon | Weapon_ArmShield | 153327 | 暗盾牌 | Armshield | 7 | 2 |
| Weapon | Weapon_Lute | 1288 | 樂器 | Lute | 86 | 43 |
| Weapon | Weapon_Crescent | 1279 | 月刃 | Crescent | 60 | 22 |
| Weapon | Weapon_Tonfa | 1280 | 拐棍 | Tonfa | 60 | 20 |
| Weapon | Weapon_Tool | 1299 | 鐵錘 | Hammer | 39 | 18 |
| Weapon | Weapon_Pendant | 1302 | 墜鍊 | Pendant | 75 | 34 |
| Weapon | Weapon_Rosario | 1301 | 吊鏈 | Rosario | 35 | 16 |
| Weapon | Weapon_Book | 1294 | 魔法書 | Magic Scroll | 72 | 29 |
| Weapon | Weapon_Cube | 1296 | 魔方 | Cube | 38 | 15 |
| Weapon | Weapon_HeavyRifle | 16542 | 重型步槍 | Large Caliber Rifle | 28 | 11 |
| Weapon | Weapon_MainG | 1275 | 短劍 | Main-Gauche | 2 | 1 |
| Weapon | Weapon_Brac4 | 1290 | 特殊手鐲 | Special Bracelet | 9 | 9 |
| Relic | Relic_Ain | 89372 | 虛無 | Ein | 155 | 0 |
| Relic | Relic_Aur | 284078 | 無限光 | Aur | 155 | 0 |
| Relic | Relic_Soph | 284233 | 無限 | Sof | 155 | 0 |
