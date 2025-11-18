/**
 * DialogManager - 對話框管理器
 * 處理確認、輸入、訊息等對話框
 */
class DialogManager {
    constructor(scene) {
        this.scene = scene;
        this.activeDialog = null;
    }

    /**
     * 顯示訊息對話框
     */
    showMessage(title, message, callback) {
        this.close();

        const width = GAME_CONFIG.GAME_WIDTH;
        const height = GAME_CONFIG.GAME_HEIGHT;

        const container = this.scene.add.container(width / 2, height / 2);
        container.setScrollFactor(0);
        container.setDepth(2000);

        // 背景遮罩
        const overlay = this.scene.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(-width / 2, -height / 2, width, height);

        // 對話框背景
        const dialogBg = this.scene.add.graphics();
        dialogBg.fillStyle(0xffffff, 1);
        dialogBg.fillRoundedRect(-200, -150, 400, 300, 15);
        dialogBg.lineStyle(3, 0x667eea, 1);
        dialogBg.strokeRoundedRect(-200, -150, 400, 300, 15);

        // 標題
        const titleText = this.scene.add.text(0, -120, title, {
            fontSize: '24px',
            color: '#333',
            fontStyle: 'bold',
        });
        titleText.setOrigin(0.5);

        // 訊息
        const messageText = this.scene.add.text(0, -50, message, {
            fontSize: '16px',
            color: '#666',
            wordWrap: { width: 360 },
            align: 'center',
        });
        messageText.setOrigin(0.5);

        // 確認按鈕
        const btnBg = this.scene.add.graphics();
        btnBg.fillStyle(0x667eea, 1);
        btnBg.fillRoundedRect(-80, 80, 160, 45, 10);

        const btnText = this.scene.add.text(0, 102, '確定', {
            fontSize: '18px',
            color: '#ffffff',
            fontStyle: 'bold',
        });
        btnText.setOrigin(0.5);

        btnBg.setInteractive(
            new Phaser.Geom.Rectangle(-80, 80, 160, 45),
            Phaser.Geom.Rectangle.Contains
        );

        btnBg.on('pointerdown', () => {
            this.close();
            if (callback) callback();
        });

        btnBg.on('pointerover', () => {
            btnBg.clear();
            btnBg.fillStyle(0x764ba2, 1);
            btnBg.fillRoundedRect(-80, 80, 160, 45, 10);
        });

        btnBg.on('pointerout', () => {
            btnBg.clear();
            btnBg.fillStyle(0x667eea, 1);
            btnBg.fillRoundedRect(-80, 80, 160, 45, 10);
        });

        container.add([overlay, dialogBg, titleText, messageText, btnBg, btnText]);
        this.activeDialog = container;
    }

    /**
     * 顯示確認對話框
     */
    showConfirm(title, message, onConfirm, onCancel) {
        this.close();

        const width = GAME_CONFIG.GAME_WIDTH;
        const height = GAME_CONFIG.GAME_HEIGHT;

        const container = this.scene.add.container(width / 2, height / 2);
        container.setScrollFactor(0);
        container.setDepth(2000);

        // 背景遮罩
        const overlay = this.scene.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(-width / 2, -height / 2, width, height);

        // 對話框
        const dialogBg = this.scene.add.graphics();
        dialogBg.fillStyle(0xffffff, 1);
        dialogBg.fillRoundedRect(-200, -150, 400, 300, 15);
        dialogBg.lineStyle(3, 0x667eea, 1);
        dialogBg.strokeRoundedRect(-200, -150, 400, 300, 15);

        // 標題
        const titleText = this.scene.add.text(0, -120, title, {
            fontSize: '24px',
            color: '#333',
            fontStyle: 'bold',
        });
        titleText.setOrigin(0.5);

        // 訊息
        const messageText = this.scene.add.text(0, -50, message, {
            fontSize: '16px',
            color: '#666',
            wordWrap: { width: 360 },
            align: 'center',
        });
        messageText.setOrigin(0.5);

        // 確認按鈕
        const confirmBtn = this.createButton(-90, 80, '確認', 0x48bb78, () => {
            this.close();
            if (onConfirm) onConfirm();
        });

        // 取消按鈕
        const cancelBtn = this.createButton(90, 80, '取消', 0xf56565, () => {
            this.close();
            if (onCancel) onCancel();
        });

        container.add([overlay, dialogBg, titleText, messageText, ...confirmBtn, ...cancelBtn]);
        this.activeDialog = container;
    }

    /**
     * 創建按鈕
     */
    createButton(x, y, label, color, onClick) {
        const btnBg = this.scene.add.graphics();
        btnBg.fillStyle(color, 1);
        btnBg.fillRoundedRect(x - 70, y, 140, 45, 10);

        const btnText = this.scene.add.text(x, y + 22, label, {
            fontSize: '18px',
            color: '#ffffff',
            fontStyle: 'bold',
        });
        btnText.setOrigin(0.5);

        btnBg.setInteractive(
            new Phaser.Geom.Rectangle(x - 70, y, 140, 45),
            Phaser.Geom.Rectangle.Contains
        );

        btnBg.on('pointerdown', onClick);

        btnBg.on('pointerover', () => {
            btnBg.clear();
            btnBg.fillStyle(Phaser.Display.Color.GetColor(
                Phaser.Display.Color.IntegerToRGB(color).r * 0.8,
                Phaser.Display.Color.IntegerToRGB(color).g * 0.8,
                Phaser.Display.Color.IntegerToRGB(color).b * 0.8
            ), 1);
            btnBg.fillRoundedRect(x - 70, y, 140, 45, 10);
        });

        btnBg.on('pointerout', () => {
            btnBg.clear();
            btnBg.fillStyle(color, 1);
            btnBg.fillRoundedRect(x - 70, y, 140, 45, 10);
        });

        return [btnBg, btnText];
    }

    /**
     * 顯示輸入對話框（簡化版，實際可能需要 HTML input）
     */
    showInput(title, placeholder, onSubmit, onCancel) {
        // 簡化：直接使用 prompt（在實際項目中應該使用 HTML overlay）
        const result = prompt(title, placeholder);
        if (result !== null && result.trim() !== '') {
            if (onSubmit) onSubmit(result.trim());
        } else {
            if (onCancel) onCancel();
        }
    }

    /**
     * 關閉當前對話框
     */
    close() {
        if (this.activeDialog) {
            this.activeDialog.destroy();
            this.activeDialog = null;
        }
    }
}
