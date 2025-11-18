/**
 * DNAXCAT Town - Main Entry Point
 * Version: 1.3 (MeowCoin Edition)
 */

const config = {
    type: Phaser.AUTO,
    width: GAME_CONFIG.GAME_WIDTH,
    height: GAME_CONFIG.GAME_HEIGHT,
    parent: 'game-container',
    backgroundColor: '#2d3561',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false,
        }
    },
    scene: [
        BootScene,
        TownScene,
        HouseScene,
        ShopScene,
        ProfileScene,
        CreatorScene,
        MarketScene,
    ],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    }
};

// 等待 DOM 載入完成
window.addEventListener('DOMContentLoaded', () => {
    // 隱藏載入畫面
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
        setTimeout(() => {
            loadingEl.style.display = 'none';
        }, 500);
    }

    // 啟動遊戲
    const game = new Phaser.Game(config);

    console.log(`
    ╔═══════════════════════════════════════╗
    ║   DNAXCAT Town - MeowCoin Edition    ║
    ║            Version 1.3               ║
    ║                                      ║
    ║   🏘️  建鎮社交遊戲                    ║
    ║   🪙  喵幣經濟系統                     ║
    ║   🎨  UGC 家具創作                    ║
    ║   🏪  土地交易市場                     ║
    ╚═══════════════════════════════════════╝
    `);

    // 全域參考（用於除錯）
    window.game = game;
});
