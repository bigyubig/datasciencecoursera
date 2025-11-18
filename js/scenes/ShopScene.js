/**
 * ShopScene - 商店場景
 * 顯示官方＆UGC家具，購買消耗喵幣
 */
class ShopScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ShopScene' });
    }

    init(data) {
        this.returnScene = data.returnScene || 'TownScene';
        this.meowBalance = data.meowBalance || 0;
    }

    create() {
        console.log('🛍️ ShopScene started');

        // 背景
        const bg = this.add.graphics();
        bg.fillStyle(0xf0f0f0, 1);
        bg.fillRect(0, 0, GAME_CONFIG.GAME_WIDTH, GAME_CONFIG.GAME_HEIGHT);

        // 標題
        const title = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, 30, '🛍️ 家具商店', {
            fontSize: '32px',
            color: '#333',
            fontStyle: 'bold',
        });
        title.setOrigin(0.5);

        // HUD
        this.hud = new HUD(this);
        this.hud.updateMeowBalance(this.meowBalance);

        // 對話框
        this.dialogManager = new DialogManager(this);

        // 分類標籤
        this.createTabs();

        // 商品列表
        this.currentCategory = 'official';
        this.items = [];
        this.loadItems();

        // 返回按鈕
        this.createBackButton();

        // 如何取得喵幣
        this.createHelpButton();
    }

    /**
     * 創建分類標籤
     */
    createTabs() {
        const tabs = [
            { key: 'official', label: '官方商店' },
            { key: 'ugc', label: 'UGC 創作' },
        ];

        const startX = 100;
        const tabWidth = 150;

        tabs.forEach((tab, index) => {
            const x = startX + index * (tabWidth + 20);
            const y = 80;

            const isActive = tab.key === this.currentCategory;

            const bg = this.add.graphics();
            bg.fillStyle(isActive ? 0x667eea : 0xcccccc, 1);
            bg.fillRoundedRect(x, y, tabWidth, 40, 10);

            const text = this.add.text(x + tabWidth / 2, y + 20, tab.label, {
                fontSize: '16px',
                color: isActive ? '#ffffff' : '#666666',
                fontStyle: 'bold',
            });
            text.setOrigin(0.5);

            bg.setInteractive(
                new Phaser.Geom.Rectangle(x, y, tabWidth, 40),
                Phaser.Geom.Rectangle.Contains
            );

            bg.on('pointerdown', () => {
                this.currentCategory = tab.key;
                this.scene.restart();
            });
        });
    }

    /**
     * 載入商品
     */
    async loadItems() {
        if (this.currentCategory === 'official') {
            this.items = DEFAULT_ITEMS;
        } else {
            // UGC 商品（從 Supabase）
            if (window.supabaseAdapter) {
                try {
                    const { data } = await window.supabaseAdapter.client
                        .from('ugc_items')
                        .select('*')
                        .eq('status', 'published');

                    this.items = data || [];
                } catch (error) {
                    console.error('❌ Load UGC items error:', error);
                    this.items = [];
                }
            } else {
                this.items = [];
            }
        }

        this.renderItems();
    }

    /**
     * 渲染商品列表
     */
    renderItems() {
        const startX = 100;
        const startY = 150;
        const itemWidth = 250;
        const itemHeight = 120;
        const cols = 4;

        this.items.forEach((item, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);

            const x = startX + col * (itemWidth + 20);
            const y = startY + row * (itemHeight + 20);

            this.createItemCard(item, x, y, itemWidth, itemHeight);
        });
    }

    /**
     * 創建商品卡片
     */
    createItemCard(item, x, y, width, height) {
        const container = this.add.container(x, y);

        // 背景
        const bg = this.add.graphics();
        bg.fillStyle(0xffffff, 1);
        bg.fillRoundedRect(0, 0, width, height, 10);
        bg.lineStyle(2, 0xdddddd, 1);
        bg.strokeRoundedRect(0, 0, width, height, 10);

        // 縮圖（簡化：使用文字代替）
        const thumbnail = this.add.text(width / 2, 30, item.sprite || '📦', {
            fontSize: '32px',
        });
        thumbnail.setOrigin(0.5);

        // 名稱
        const nameText = this.add.text(width / 2, 65, item.name, {
            fontSize: '16px',
            color: '#333',
            fontStyle: 'bold',
        });
        nameText.setOrigin(0.5);

        // 尺寸
        const sizeText = this.add.text(10, 85, `尺寸: ${item.w}x${item.h}`, {
            fontSize: '12px',
            color: '#666',
        });

        // 價格
        const priceText = this.add.text(10, 100, `🪙 ${item.price}`, {
            fontSize: '14px',
            color: '#f39c12',
            fontStyle: 'bold',
        });

        // UGC 標章
        if (item.source === 'ugc') {
            const badge = this.add.text(width - 10, 10, '🎨 UGC', {
                fontSize: '12px',
                color: '#ffffff',
                backgroundColor: '#667eea',
                padding: { x: 5, y: 2 },
            });
            badge.setOrigin(1, 0);
            container.add(badge);
        }

        // 購買按鈕
        const btnBg = this.add.graphics();
        const canBuy = this.meowBalance >= item.price;

        btnBg.fillStyle(canBuy ? 0x48bb78 : 0xcccccc, 1);
        btnBg.fillRoundedRect(width - 80, height - 35, 70, 30, 5);

        const btnText = this.add.text(width - 45, height - 20, '購買', {
            fontSize: '14px',
            color: '#ffffff',
            fontStyle: 'bold',
        });
        btnText.setOrigin(0.5);

        if (canBuy) {
            btnBg.setInteractive(
                new Phaser.Geom.Rectangle(width - 80, height - 35, 70, 30),
                Phaser.Geom.Rectangle.Contains
            );

            btnBg.on('pointerdown', () => {
                this.buyItem(item);
            });
        }

        container.add([bg, thumbnail, nameText, sizeText, priceText, btnBg, btnText]);
    }

    /**
     * 購買商品
     */
    buyItem(item) {
        this.dialogManager.showConfirm(
            '確認購買',
            `確定花費 ${item.price} 喵幣購買 ${item.name} 嗎？`,
            async () => {
                try {
                    if (window.supabaseAdapter) {
                        // 線上模式
                        if (item.source === 'ugc') {
                            const result = await window.supabaseAdapter.buyItemUGC(item.id, 1);
                            this.meowBalance = result.meow_balance;
                        } else {
                            const result = await window.supabaseAdapter.buyItem(item.id, 1);
                            this.meowBalance = result.meow_balance;
                        }
                    } else {
                        // 離線模式
                        this.meowBalance -= item.price;
                    }

                    this.hud.updateMeowBalance(this.meowBalance);
                    this.dialogManager.showMessage('購買成功', `${item.name} 已加入你的庫存！`, null);
                } catch (error) {
                    console.error('❌ Buy item error:', error);
                    this.dialogManager.showMessage('購買失敗', error.message, null);
                }
            },
            null
        );
    }

    /**
     * 創建返回按鈕
     */
    createBackButton() {
        const btn = this.add.text(GAME_CONFIG.GAME_WIDTH - 100, 30, '← 返回', {
            fontSize: '18px',
            color: '#667eea',
            fontStyle: 'bold',
        });
        btn.setInteractive();
        btn.on('pointerdown', () => {
            this.scene.start(this.returnScene, { meowBalance: this.meowBalance });
        });
    }

    /**
     * 創建幫助按鈕
     */
    createHelpButton() {
        const btn = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, GAME_CONFIG.GAME_HEIGHT - 50, '如何取得喵幣？', {
            fontSize: '16px',
            color: '#3498db',
            fontStyle: 'bold',
        });
        btn.setOrigin(0.5);
        btn.setInteractive();

        btn.on('pointerdown', () => {
            this.dialogManager.showMessage(
                '取得喵幣',
                '喵幣僅能透過聯繫官方購買。\n\n請前往論壇開立工單，說明充值金額。\n官方審核通過後將為您結算入帳。',
                null
            );
        });
    }
}
