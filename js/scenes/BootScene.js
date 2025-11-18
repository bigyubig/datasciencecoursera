/**
 * BootScene - 啟動場景
 * 載入資源、初始化 Supabase
 */
class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // 顯示載入進度
        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        const progressBar = this.add.graphics();
        const progressBox = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.8);
        progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

        const loadingText = this.make.text({
            x: width / 2,
            y: height / 2 - 50,
            text: 'Loading DNAXCAT Town...',
            style: {
                font: '20px Arial',
                fill: '#ffffff'
            }
        });
        loadingText.setOrigin(0.5, 0.5);

        const percentText = this.make.text({
            x: width / 2,
            y: height / 2,
            text: '0%',
            style: {
                font: '18px Arial',
                fill: '#ffffff'
            }
        });
        percentText.setOrigin(0.5, 0.5);

        this.load.on('progress', (value) => {
            percentText.setText(parseInt(value * 100) + '%');
            progressBar.clear();
            progressBar.fillStyle(0xffffff, 1);
            progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
            loadingText.destroy();
            percentText.destroy();
        });

        // 載入圖片資源（使用佔位符顏色方塊）
        this.createPlaceholderAssets();
    }

    /**
     * 創建佔位符資源（實際項目中應替換為真實圖片）
     */
    createPlaceholderAssets() {
        const graphics = this.add.graphics();

        // 玩家
        graphics.fillStyle(0x4a90e2);
        graphics.fillCircle(16, 16, 12);
        graphics.generateTexture('player', 32, 32);
        graphics.clear();

        // 地塊（空）
        graphics.lineStyle(2, 0xcccccc, 1);
        graphics.strokeRect(0, 0, 32, 32);
        graphics.generateTexture('plot_empty', 32, 32);
        graphics.clear();

        // 地塊（已購買）
        graphics.fillStyle(0x90ee90, 0.5);
        graphics.fillRect(0, 0, 32, 32);
        graphics.lineStyle(2, 0x228b22, 1);
        graphics.strokeRect(0, 0, 32, 32);
        graphics.generateTexture('plot_owned', 32, 32);
        graphics.clear();

        // 房屋
        graphics.fillStyle(0xd2691e);
        graphics.fillRect(8, 16, 16, 12);
        graphics.fillStyle(0x8b4513);
        graphics.fillTriangle(4, 16, 16, 4, 28, 16);
        graphics.generateTexture('house', 32, 32);
        graphics.clear();

        // 家具 - 椅子
        graphics.fillStyle(0x8b4513);
        graphics.fillRect(12, 12, 40, 40);
        graphics.generateTexture('chair', 64, 64);
        graphics.clear();

        // 家具 - 桌子
        graphics.fillStyle(0xa0522d);
        graphics.fillRect(0, 16, 128, 32);
        graphics.generateTexture('table', 128, 64);
        graphics.clear();

        // 家具 - 床
        graphics.fillStyle(0xffffff);
        graphics.fillRect(0, 16, 128, 32);
        graphics.fillStyle(0xff69b4);
        graphics.fillRect(0, 16, 128, 16);
        graphics.generateTexture('bed', 128, 64);
        graphics.clear();

        // 家具 - 沙發
        graphics.fillStyle(0x4169e1);
        graphics.fillRect(0, 16, 128, 32);
        graphics.generateTexture('sofa', 128, 64);
        graphics.clear();

        // 家具 - 書架
        graphics.fillStyle(0x654321);
        graphics.fillRect(12, 0, 40, 128);
        graphics.generateTexture('bookshelf', 64, 128);
        graphics.clear();

        // 家具 - 盆栽
        graphics.fillStyle(0x8b4513);
        graphics.fillRect(20, 40, 24, 24);
        graphics.fillStyle(0x228b22);
        graphics.fillCircle(32, 24, 16);
        graphics.generateTexture('plant', 64, 64);
        graphics.clear();

        // 家具 - 地毯
        graphics.fillStyle(0xdc143c);
        graphics.fillRect(0, 0, 192, 128);
        graphics.generateTexture('rug', 192, 128);
        graphics.clear();

        // 家具 - 檯燈
        graphics.fillStyle(0xffd700);
        graphics.fillCircle(32, 16, 12);
        graphics.fillStyle(0x696969);
        graphics.fillRect(28, 28, 8, 36);
        graphics.generateTexture('lamp', 64, 64);
        graphics.clear();

        // 網格（有效）
        graphics.fillStyle(GAME_CONFIG.COLORS.GRID_VALID, 0.3);
        graphics.fillRect(0, 0, 64, 64);
        graphics.lineStyle(2, GAME_CONFIG.COLORS.GRID_VALID, 1);
        graphics.strokeRect(0, 0, 64, 64);
        graphics.generateTexture('grid_valid', 64, 64);
        graphics.clear();

        // 網格（無效）
        graphics.fillStyle(GAME_CONFIG.COLORS.GRID_INVALID, 0.3);
        graphics.fillRect(0, 0, 64, 64);
        graphics.lineStyle(2, GAME_CONFIG.COLORS.GRID_INVALID, 1);
        graphics.strokeRect(0, 0, 64, 64);
        graphics.generateTexture('grid_invalid', 64, 64);
        graphics.clear();

        graphics.destroy();
    }

    async create() {
        // 初始化 Supabase
        try {
            window.supabaseAdapter = new SupabaseAdapter();
            window.supabaseAdapter.init(
                GAME_CONFIG.SUPABASE_URL,
                GAME_CONFIG.SUPABASE_ANON_KEY
            );

            // 檢查是否已登入（開發模式下跳過）
            if (GAME_CONFIG.SUPABASE_URL === 'YOUR_SUPABASE_URL') {
                console.warn('⚠️ Supabase not configured. Running in offline mode.');
                this.scene.start('TownScene', { offlineMode: true });
            } else {
                await window.supabaseAdapter.ensureSession();
                const profile = await window.supabaseAdapter.getProfile();
                console.log('✅ Logged in as:', profile.display_name);
                this.scene.start('TownScene', { profile });
            }
        } catch (error) {
            console.error('❌ Boot error:', error);
            // 開發模式：允許離線遊玩
            this.scene.start('TownScene', { offlineMode: true });
        }
    }
}
