/**
 * HUD - 遊戲 UI 顯示
 * 喵幣餘額、提示訊息等
 */
class HUD {
    constructor(scene) {
        this.scene = scene;
        this.container = null;
        this.meowBalanceText = null;
        this.helpText = null;
        this.init();
    }

    init() {
        const width = GAME_CONFIG.GAME_WIDTH;
        const height = GAME_CONFIG.GAME_HEIGHT;

        // 創建容器
        this.container = this.scene.add.container(0, 0);
        this.container.setScrollFactor(0);
        this.container.setDepth(1000);

        // 喵幣餘額面板
        const balanceBg = this.scene.add.graphics();
        balanceBg.fillStyle(0x000000, 0.6);
        balanceBg.fillRoundedRect(10, 10, 200, 50, 10);

        const coinIcon = this.scene.add.text(20, 20, '🪙', {
            fontSize: '24px',
        });

        this.meowBalanceText = this.scene.add.text(55, 25, '喵幣: 0', {
            fontSize: '18px',
            color: '#FFD700',
            fontStyle: 'bold',
        });

        // 幫助提示
        this.helpText = this.scene.add.text(width / 2, height - 30, '', {
            fontSize: '14px',
            color: '#ffffff',
            backgroundColor: '#000000',
            padding: { x: 10, y: 5 },
        });
        this.helpText.setOrigin(0.5);
        this.helpText.setScrollFactor(0);

        this.container.add([balanceBg, coinIcon, this.meowBalanceText]);
    }

    /**
     * 更新喵幣餘額
     */
    updateMeowBalance(balance) {
        this.meowBalanceText.setText(`喵幣: ${balance.toLocaleString()}`);

        // 彈跳動畫
        this.scene.tweens.add({
            targets: this.meowBalanceText,
            scale: { from: 1.2, to: 1 },
            duration: 300,
            ease: 'Back.easeOut',
        });
    }

    /**
     * 顯示幫助訊息
     */
    showHelp(message, duration = 3000) {
        this.helpText.setText(message);
        this.helpText.setVisible(true);

        if (duration > 0) {
            this.scene.time.delayedCall(duration, () => {
                this.helpText.setVisible(false);
            });
        }
    }

    /**
     * 隱藏幫助訊息
     */
    hideHelp() {
        this.helpText.setVisible(false);
    }

    /**
     * 銷毀
     */
    destroy() {
        if (this.container) {
            this.container.destroy();
        }
        if (this.helpText) {
            this.helpText.destroy();
        }
    }
}
