# 貢獻指南

感謝你考慮為 DNAXCAT Town 做出貢獻！

## 🤝 如何貢獻

### 回報 Bug

1. 檢查 [Issues](../../issues) 是否已有相同問題
2. 如果沒有，開立新 Issue
3. 使用清晰的標題和描述
4. 提供重現步驟
5. 附上截圖（如適用）
6. 說明環境資訊（瀏覽器、作業系統）

### 建議新功能

1. 開立 Issue 並標記為 `enhancement`
2. 清楚描述功能需求
3. 說明使用場景
4. 討論可行性

### 提交 Pull Request

1. **Fork 專案**
   ```bash
   git clone https://github.com/your-username/datasciencecoursera.git
   cd datasciencecoursera
   ```

2. **建立分支**
   ```bash
   git checkout -b feature/your-feature-name
   # 或
   git checkout -b fix/bug-description
   ```

3. **進行修改**
   - 遵循程式碼風格
   - 添加必要的測試
   - 更新文檔

4. **提交變更**
   ```bash
   git add .
   git commit -m "feat: add new feature"
   # 或
   git commit -m "fix: resolve bug"
   ```

5. **推送分支**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **開立 Pull Request**
   - 清楚描述變更內容
   - 關聯相關 Issue
   - 等待審核

## 📝 程式碼風格

### JavaScript

```javascript
// ✅ Good
class MyScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MyScene' });
    }

    create() {
        this.player = this.add.sprite(100, 100, 'player');
    }
}

// ❌ Bad
class MyScene extends Phaser.Scene{
    constructor(){
        super({key:'MyScene'})
    }
    create(){
        this.player=this.add.sprite(100,100,'player')
    }
}
```

### 命名規範

- **Class**: PascalCase (`TownScene`, `GridPlacer`)
- **Function/Method**: camelCase (`buyPlot`, `placeFurniture`)
- **Constant**: UPPER_SNAKE_CASE (`GAME_CONFIG`, `DEFAULT_ITEMS`)
- **Variable**: camelCase (`meowBalance`, `playerSprite`)

### 註解

```javascript
/**
 * 購買地塊
 * @param {string} plotId - 地塊 ID
 * @param {string} houseName - 房屋名稱
 * @returns {Promise<object>} 包含房屋資訊與餘額
 */
async buyPlot(plotId, houseName) {
    // 實作...
}
```

## 🧪 測試

在提交 PR 前，請確保：

- [ ] 離線模式正常運作
- [ ] 所有場景可正常切換
- [ ] 沒有 Console 錯誤
- [ ] UI 元素正確顯示
- [ ] 交互功能正常

## 📋 Commit 訊息規範

使用 [Conventional Commits](https://www.conventionalcommits.org/)：

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Type:**
- `feat`: 新功能
- `fix`: Bug 修復
- `docs`: 文檔變更
- `style`: 格式調整（不影響功能）
- `refactor`: 重構
- `test`: 測試相關
- `chore`: 建置/工具變更

**Examples:**
```
feat(shop): add filter by price
fix(house): resolve grid collision bug
docs(readme): update deployment guide
refactor(core): simplify GridPlacer logic
```

## 🎨 設計原則

1. **效能優先**：保持 60 FPS
2. **安全第一**：關鍵操作走 RPC
3. **用戶體驗**：清晰的提示與回饋
4. **程式碼品質**：可讀、可維護、可擴展

## 📞 取得協助

- 開立 [Discussion](../../discussions)
- 加入 Discord 伺服器（待建立）
- Email 開發團隊

---

再次感謝你的貢獻！🎉
