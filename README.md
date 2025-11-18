# 🏘️ DNAXCAT Town - MeowCoin Edition v1.3

> 輕量 2D 建鎮社交遊戲 | 喵幣經濟系統 | UGC 家具創作 | 土地交易市場

## 📋 目錄

- [產品定位](#產品定位)
- [核心特色](#核心特色)
- [技術架構](#技術架構)
- [快速開始](#快速開始)
- [部署指南](#部署指南)
- [遊戲玩法](#遊戲玩法)
- [開發指南](#開發指南)
- [API 文檔](#api-文檔)

---

## 🎯 產品定位

**願景**：輕量 2D 建鎮社交遊戲，玩家購地→蓋屋→室內佈置→展示與聊天。

### 差異化特色

✅ **論壇共用帳號（SSO）**：與論壇帳號同步，暱稱/頭像聯動
✅ **喵幣唯一貨幣**：僅能透過聯繫官方購買，由後台結算入帳
✅ **UGC 家具商城**：玩家上傳自製家具→官方審核→上架販售
✅ **創作者分潤**：每次 UGC 銷售，創作者獲得 **1% 喵幣分潤**
✅ **土地市場**：玩家可上架轉售地塊，自訂售價與介紹，成交後地塊、房屋、室內擺設一併過戶

---

## ⚡ 核心特色

### 🪙 喵幣系統
- **唯一消費貨幣**
- **無前端充值**（防止竄改）
- **僅官方結算**（工單申請）
- **完整流水帳**（可稽核）

### 🎨 UGC 創作
- 玩家上傳自製家具
- 官方審核後上架
- **1% 分潤**自動入帳
- 創作者中心管理

### 🏪 土地交易
- 地塊自由上架
- 自訂價格與描述
- **完整過戶**（含房屋＋擺設）
- 交易歷史記錄

---

## 🛠️ 技術架構

### 前端
- **引擎**：Phaser 3 (Canvas/WebGL)
- **CDN**：無需打包，直接運行
- **場景**：
  - `BootScene` - 啟動與資源載入
  - `TownScene` - 小鎮（購地、移動、聊天）
  - `HouseScene` - 室內（12×8 格佈置）
  - `ShopScene` - 商店（官方＋UGC）
  - `CreatorScene` - 創作者中心
  - `MarketScene` - 土地市場
  - `ProfileScene` - 個人資料

### 後端
- **雲端**：Supabase（PostgreSQL + Realtime + Auth）
- **安全**：RLS（Row Level Security）
- **交易**：RPC 函數（防止前端竄改）
- **聊天**：Supabase Realtime Channels

### 架構圖
```
┌─────────────────────────────────────────┐
│         Phaser 3 遊戲前端               │
│  (TownScene | HouseScene | ShopScene)   │
└──────────────┬──────────────────────────┘
               │
               │ SupabaseAdapter
               ▼
┌─────────────────────────────────────────┐
│          Supabase 後端                  │
│  ┌───────────┬───────────┬───────────┐  │
│  │ PostgreSQL│ Realtime  │   Auth    │  │
│  │  + RLS    │ (Chat)    │   (SSO)   │  │
│  └───────────┴───────────┴───────────┘  │
└─────────────────────────────────────────┘
```

---

## 🚀 快速開始

### 本地開發（離線模式）

1. **Clone 專案**
```bash
git clone <repository-url>
cd datasciencecoursera
```

2. **安裝依賴**（可選）
```bash
npm install
```

3. **啟動本地伺服器**
```bash
# 使用 http-server
npm run dev

# 或使用 Python
python3 -m http.server 8080

# 或使用 PHP
php -S localhost:8080
```

4. **開啟瀏覽器**
```
http://localhost:8080
```

5. **離線模式遊玩**
- 預設會以離線模式啟動
- 所有資料存於 `localStorage`
- 初始喵幣：1000

---

## 🔧 部署指南

### 第一步：設置 Supabase

1. **建立 Supabase 專案**
   - 前往 [supabase.com](https://supabase.com)
   - 建立新專案

2. **執行資料庫腳本**
   ```sql
   -- 1. 執行 schema.sql
   -- 複製 supabase/schema.sql 內容到 Supabase SQL Editor

   -- 2. 執行 rpc_functions.sql
   -- 複製 supabase/rpc_functions.sql 內容到 Supabase SQL Editor
   ```

3. **設置論壇 SSO（可選）**
   - 前往 `Authentication > Providers`
   - 設置 OAuth 提供者（如 Google, GitHub）
   - 或整合自訂論壇登入

4. **獲取專案資訊**
   - Project URL: `https://xxx.supabase.co`
   - Anon Key: `eyJhbG...`

### 第二步：配置前端

1. **編輯 `js/config.js`**
   ```javascript
   const GAME_CONFIG = {
       SUPABASE_URL: 'https://your-project.supabase.co',
       SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
       // ... 其他設定
   };
   ```

2. **測試連線**
   - 重新整理頁面
   - 檢查 Console 是否顯示 `✅ Supabase client initialized`

### 第三步：部署前端

#### 使用 Vercel（推薦）

1. **安裝 Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **部署**
   ```bash
   vercel
   ```

3. **環境變數**（可選）
   - 在 Vercel Dashboard 設置環境變數
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`

#### 使用 Netlify

1. **建立 `netlify.toml`**
   ```toml
   [build]
     publish = "."

   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

2. **部署**
   ```bash
   netlify deploy --prod
   ```

#### 使用 GitHub Pages

1. **建立 `.github/workflows/deploy.yml`**
   ```yaml
   name: Deploy to GitHub Pages
   on:
     push:
       branches: [ main ]
   jobs:
     deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v2
         - uses: peaceiris/actions-gh-pages@v3
           with:
             github_token: ${{ secrets.GITHUB_TOKEN }}
             publish_dir: .
   ```

---

## 🎮 遊戲玩法

### 小鎮場景（TownScene）

**移動**
- `W` `A` `S` `D` 或方向鍵移動

**購地**
- 走到空地上
- 按 `E` 鍵購買（100 喵幣）
- 為房屋命名

**聊天**
- 按 `Enter` 打開聊天
- 輸入訊息（最多 100 字元）
- 訊息顯示為泡泡（3 秒）

**進入房屋**
- 點擊任何房屋圖示
- 進入室內佈置模式

### 室內場景（HouseScene）

**選擇家具**
- 按 `1` - `8` 選擇左側家具
- 紅/綠格提示是否可放置

**放置家具**
- 移動滑鼠到目標格子
- **左鍵點擊**放置

**移除家具**
- 移動滑鼠到家具上
- **右鍵點擊**移除（歸還庫存）

**旋轉家具**
- 選擇家具後
- 按 `R` 鍵旋轉 90°

**返回小鎮**
- 按 `B` 鍵返回

### 商店場景（ShopScene）

**瀏覽商品**
- 官方商店：預設家具
- UGC 創作：玩家上傳

**購買**
- 點擊「購買」按鈕
- 確認扣除喵幣
- 加入庫存

**如何取得喵幣**
- 點擊「如何取得喵幣？」
- 前往論壇開立工單
- 官方審核後結算入帳

### 創作者中心（CreatorScene）

**上傳作品**
1. 點擊「+ 上傳新作品」
2. 輸入家具資訊：
   - 名稱
   - 尺寸（格數）
   - 建議售價
3. 上傳圖片（PNG, 最大 5MB）
4. 提交審核

**查看狀態**
- 草稿：尚未提交
- 審核中：等待官方審核
- 已上架：可在商店購買
- 已退回：需修改後重新提交

**分潤收益**
- 每次銷售自動獲得 **1% 喵幣**
- 即時入帳，可在個人資料查看

### 土地市場（MarketScene）

**上架土地**（從 TownScene）
1. 在自己的地塊上
2. 開啟選單→「上架土地」
3. 設定售價與描述

**購買土地**
1. 瀏覽市場掛單
2. 點擊「購買」
3. 確認交易
4. **完整過戶**：
   - 地塊所有權
   - 房屋所有權
   - 所有室內擺設

**取消掛單**
- 前往「我的掛單」
- 點擊「取消掛單」

---

## 👨‍💻 開發指南

### 專案結構

```
datasciencecoursera/
├── index.html              # 主入口
├── package.json            # 專案設定
├── README.md               # 文檔
│
├── js/
│   ├── config.js           # 遊戲設定
│   ├── main.js             # Phaser 初始化
│   │
│   ├── core/               # 核心模組
│   │   ├── GridPlacer.js   # 網格佈置
│   │   ├── SupabaseAdapter.js  # 雲端介面
│   │   └── ChatManager.js  # 聊天系統
│   │
│   ├── ui/                 # UI 組件
│   │   ├── HUD.js          # 遊戲 HUD
│   │   └── DialogManager.js # 對話框
│   │
│   └── scenes/             # 遊戲場景
│       ├── BootScene.js
│       ├── TownScene.js
│       ├── HouseScene.js
│       ├── ShopScene.js
│       ├── CreatorScene.js
│       ├── MarketScene.js
│       └── ProfileScene.js
│
└── supabase/               # 資料庫
    ├── schema.sql          # 資料表定義
    └── rpc_functions.sql   # RPC 函數
```

### 核心模組

#### GridPlacer（網格佈置）

```javascript
const placer = new GridPlacer(12, 8); // 12×8 網格

// 檢查是否可放置
if (placer.canPlace(x, y, w, h)) {
    placer.place(x, y, w, h, placementId);
}

// 移除
placer.remove(placementId);

// 旋轉
const { w, h } = placer.rotate(itemW, itemH);
```

#### SupabaseAdapter（雲端介面）

```javascript
const adapter = new SupabaseAdapter();
adapter.init(url, anonKey);

// 獲取用戶資料
const profile = await adapter.getProfile();

// 購買地塊
const result = await adapter.buyPlot(plotId, houseName);

// 購買物品
const result = await adapter.buyItem(itemId, qty);

// 購買 UGC（含分潤）
const result = await adapter.buyItemUGC(ugcItemId, qty);

// 放置家具
const placement = await adapter.placeFurniture(houseId, itemId, x, y, rot);

// 創建土地掛單
await adapter.createPlotListing(plotId, price, description);

// 購買土地
await adapter.buyPlotListing(listingId);
```

### 新增家具

1. **編輯 `js/config.js`**
   ```javascript
   const DEFAULT_ITEMS = [
       // ... 現有項目
       {
           id: 'new_item',
           name: '新家具',
           w: 2,
           h: 1,
           price: 30,
           source: 'official',
           sprite: 'new_sprite',
           description: '新家具描述',
       }
   ];
   ```

2. **創建圖片資源**
   - 方法 1：修改 `BootScene.js` 的 `createPlaceholderAssets()`
   - 方法 2：載入實際圖片檔案

3. **同步到資料庫**
   ```sql
   INSERT INTO items (id, name, w, h, price, source, sprite, description)
   VALUES ('new_item', '新家具', 2, 1, 30, 'official', 'new_sprite', '新家具描述');
   ```

### 新增場景

1. **創建場景檔案** `js/scenes/NewScene.js`
   ```javascript
   class NewScene extends Phaser.Scene {
       constructor() {
           super({ key: 'NewScene' });
       }

       init(data) {
           // 接收參數
       }

       create() {
           // 場景邏輯
       }
   }
   ```

2. **註冊場景** 在 `js/main.js`
   ```javascript
   const config = {
       // ...
       scene: [
           BootScene,
           TownScene,
           NewScene, // 新增
           // ...
       ]
   };
   ```

3. **切換場景**
   ```javascript
   this.scene.start('NewScene', { param: value });
   ```

---

## 📚 API 文檔

### RPC 函數

#### 1. `create_topup(p_amount INTEGER)`
創建充值請求（玩家）

**參數**：
- `p_amount`: 充值金額

**返回**：
```json
{
    "id": "uuid",
    "status": "pending"
}
```

#### 2. `admin_settle_topup(p_topup_id UUID, p_approve BOOLEAN)`
結算充值（管理員）

#### 3. `buy_plot(p_plot_id TEXT, p_house_name TEXT)`
購買地塊

**返回**：
```json
{
    "house": {
        "id": "uuid",
        "name": "我的小屋",
        "owner_id": "uuid"
    },
    "meow_balance": 900
}
```

#### 4. `buy_item(p_item_id TEXT, p_qty INTEGER)`
購買官方物品

#### 5. `buy_item_ugc(p_ugc_item_id UUID, p_qty INTEGER)`
購買 UGC 物品（含 1% 分潤）

#### 6. `place_furniture(...)`
放置家具

#### 7. `remove_furniture(p_placement_id UUID)`
移除家具

#### 8. `ugc_submit(p_item_data JSON)`
提交 UGC 審核

#### 9. `admin_ugc_review(...)`
審核 UGC（管理員）

#### 10. `create_plot_listing(...)`
創建土地掛單

#### 11. `cancel_plot_listing(p_listing_id UUID)`
取消土地掛單

#### 12. `buy_plot_listing(p_listing_id UUID)`
購買土地（完整過戶）

**返回**：
```json
{
    "trade_id": "uuid",
    "meow_balance": 800
}
```

---

## 🧪 測試

### 手動測試檢查表

- [ ] **離線模式**：無 Supabase 配置時能正常遊玩
- [ ] **登入**：Supabase Auth 正常運作
- [ ] **購地**：扣除喵幣、創建房屋、更新地塊
- [ ] **室內佈置**：
  - [ ] 紅/綠格提示
  - [ ] 放置家具不重疊
  - [ ] 旋轉功能
  - [ ] 移除歸還庫存
- [ ] **商店**：
  - [ ] 官方商品顯示
  - [ ] UGC 商品顯示
  - [ ] 購買扣除喵幣
  - [ ] 庫存增加
- [ ] **UGC**：
  - [ ] 上傳提交
  - [ ] 審核流程
  - [ ] 1% 分潤入帳
- [ ] **土地市場**：
  - [ ] 上架掛單
  - [ ] 瀏覽掛單
  - [ ] 購買過戶（地塊＋房屋＋擺設）
  - [ ] 交易歷史
- [ ] **聊天**：
  - [ ] Realtime 同步
  - [ ] 節流限制
  - [ ] 泡泡顯示

### E2E 測試場景

```javascript
// 完整流程測試
1. 登入
2. 查看喵幣餘額
3. 購買地塊
4. 進入室內
5. 購買家具
6. 佈置家具
7. 返回小鎮
8. 上架土地
9. 另一帳號購買土地
10. 驗證過戶完成
```

---

## 🐛 已知問題

1. **圖片資源**：目前使用色塊佔位符，需替換為實際美術資源
2. **檔案上傳**：UGC 圖片上傳需整合 Supabase Storage
3. **管理後台**：管理員功能需要獨立後台介面
4. **權限檢查**：`admin_*` 函數需加入實際 admin role 檢查

---

## 📝 TODO

- [ ] 整合 Supabase Storage（UGC 圖片上傳）
- [ ] 建立管理後台（充值結算、UGC 審核）
- [ ] 替換美術資源（角色、家具、地塊）
- [ ] 實作論壇 SSO（OAuth 或自訂）
- [ ] 加入音效與背景音樂
- [ ] 行動裝置優化
- [ ] 多語言支援
- [ ] 成就系統
- [ ] 排行榜

---

## 🤝 貢獻

歡迎提交 Issue 和 Pull Request！

---

## 📄 授權

MIT License

---

## 📞 聯絡

如有問題請開立 GitHub Issue 或聯絡開發團隊。

---

**祝你在 DNAXCAT Town 玩得愉快！🎉**
