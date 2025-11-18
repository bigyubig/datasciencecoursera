# Changelog

All notable changes to DNAXCAT Town will be documented in this file.

## [1.3.0] - 2024-01-XX

### Added
- 🏘️ **小鎮系統**：12 個地塊，WASD 移動，E 鍵購地
- 🏠 **室內佈置**：12×8 格網，紅/綠格提示，旋轉功能
- 🪙 **喵幣系統**：唯一消費貨幣，僅官方結算，完整流水帳
- 🛍️ **商店系統**：官方家具 + UGC 創作
- 🎨 **UGC 創作**：玩家上傳家具，官方審核，1% 分潤
- 🏪 **土地市場**：上架/購買土地，完整過戶（地塊+房屋+擺設）
- 💬 **聊天系統**：Realtime 聊天泡泡，節流限制
- 👤 **個人資料**：用戶資料、統計、交易歷史
- 🔐 **論壇 SSO**：共用帳號系統（待實作）
- 📊 **管理後台**：充值結算、UGC 審核（待實作）

### Technical
- Phaser 3 遊戲引擎
- Supabase 雲端後端
- RLS 安全策略
- RPC 函數防竄改
- Realtime 聊天

### Database
- 11 張資料表
- 12 個 RPC 函數
- 完整索引與觸發器
- 交易安全（ACID）

### Documentation
- 完整 README
- 資料庫架構文檔
- RPC API 文檔
- 部署指南

## [1.0.0] - Initial Prototype

### Added
- 基礎 Phaser 3 雛形
- localStorage 存檔
- 簡單家具佈置

---

Format based on [Keep a Changelog](https://keepachangelog.com/)
