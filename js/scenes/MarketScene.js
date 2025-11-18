/**
 * MarketScene - 土地交易市場
 * 查看掛單、購買土地、管理自己的掛單
 */
class MarketScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MarketScene' });
    }

    init(data) {
        this.returnScene = data.returnScene || 'TownScene';
        this.meowBalance = data.meowBalance || 0;
        this.profile = data.profile || null;
    }

    create() {
        console.log('🏪 MarketScene started');

        // 背景
        const bg = this.add.graphics();
        bg.fillStyle(0xf0f8ff, 1);
        bg.fillRect(0, 0, GAME_CONFIG.GAME_WIDTH, GAME_CONFIG.GAME_HEIGHT);

        // 標題
        const title = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, 30, '🏪 土地交易市場', {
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

        // 掛單列表
        this.currentTab = 'market';
        this.listings = [];
        this.myListings = [];
        this.loadListings();

        // 返回按鈕
        this.createBackButton();
    }

    /**
     * 創建分類標籤
     */
    createTabs() {
        const tabs = [
            { key: 'market', label: '市場掛單' },
            { key: 'my_listings', label: '我的掛單' },
        ];

        const startX = 100;
        const tabWidth = 150;

        tabs.forEach((tab, index) => {
            const x = startX + index * (tabWidth + 20);
            const y = 80;

            const isActive = tab.key === this.currentTab;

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
                this.currentTab = tab.key;
                this.scene.restart();
            });
        });
    }

    /**
     * 載入掛單
     */
    async loadListings() {
        if (!window.supabaseAdapter || !this.profile) {
            this.hud.showHelp('📴 離線模式無法使用土地市場', 3000);
            return;
        }

        try {
            if (this.currentTab === 'market') {
                // 載入市場掛單（排除自己的）
                const { data, error } = await window.supabaseAdapter.client
                    .from('plot_listings')
                    .select(`
                        *,
                        plot:plots(*),
                        seller:profiles(display_name)
                    `)
                    .eq('status', 'active')
                    .neq('seller_id', this.profile.id)
                    .order('created_at', { ascending: false });

                if (error) throw error;
                this.listings = data || [];
                this.renderMarketListings();
            } else {
                // 載入我的掛單
                const { data, error } = await window.supabaseAdapter.client
                    .from('plot_listings')
                    .select(`
                        *,
                        plot:plots(*)
                    `)
                    .eq('seller_id', this.profile.id)
                    .order('created_at', { ascending: false });

                if (error) throw error;
                this.myListings = data || [];
                this.renderMyListings();
            }
        } catch (error) {
            console.error('❌ Load listings error:', error);
            this.dialogManager.showMessage('載入失敗', error.message, null);
        }
    }

    /**
     * 渲染市場掛單
     */
    renderMarketListings() {
        const startX = 100;
        const startY = 150;
        const itemWidth = 350;
        const itemHeight = 150;
        const cols = 3;

        if (this.listings.length === 0) {
            const emptyText = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY + 100, '暫無掛單', {
                fontSize: '18px',
                color: '#999',
            });
            emptyText.setOrigin(0.5);
            return;
        }

        this.listings.forEach((listing, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);

            const x = startX + col * (itemWidth + 20);
            const y = startY + row * (itemHeight + 20);

            this.createListingCard(listing, x, y, itemWidth, itemHeight, 'market');
        });
    }

    /**
     * 渲染我的掛單
     */
    renderMyListings() {
        const startX = 100;
        const startY = 150;
        const itemWidth = 350;
        const itemHeight = 150;
        const cols = 3;

        if (this.myListings.length === 0) {
            const emptyText = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY + 100,
                '你還沒有掛單\n前往小鎮上架你的土地吧！', {
                fontSize: '18px',
                color: '#999',
                align: 'center',
            });
            emptyText.setOrigin(0.5);
            return;
        }

        this.myListings.forEach((listing, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);

            const x = startX + col * (itemWidth + 20);
            const y = startY + row * (itemHeight + 20);

            this.createListingCard(listing, x, y, itemWidth, itemHeight, 'my');
        });
    }

    /**
     * 創建掛單卡片
     */
    createListingCard(listing, x, y, width, height, type) {
        const container = this.add.container(x, y);

        // 背景
        const bg = this.add.graphics();
        bg.fillStyle(0xffffff, 1);
        bg.fillRoundedRect(0, 0, width, height, 10);
        bg.lineStyle(2, 0xdddddd, 1);
        bg.strokeRoundedRect(0, 0, width, height, 10);

        // 圖示
        const icon = this.add.text(width / 2, 30, '🏡', {
            fontSize: '32px',
        });
        icon.setOrigin(0.5);

        // 地塊資訊
        const plotInfo = this.add.text(width / 2, 65,
            `地塊 #${listing.plot?.id || 'N/A'} (${listing.plot?.w}x${listing.plot?.h})`, {
            fontSize: '16px',
            color: '#333',
            fontStyle: 'bold',
        });
        plotInfo.setOrigin(0.5);

        // 價格
        const priceText = this.add.text(width / 2, 90, `🪙 ${listing.price}`, {
            fontSize: '20px',
            color: '#f39c12',
            fontStyle: 'bold',
        });
        priceText.setOrigin(0.5);

        // 描述
        if (listing.description) {
            const descText = this.add.text(width / 2, 110, listing.description.substring(0, 30) + '...', {
                fontSize: '12px',
                color: '#666',
            });
            descText.setOrigin(0.5);
        }

        // 賣家（僅市場頁）
        if (type === 'market' && listing.seller) {
            const sellerText = this.add.text(10, 10, `賣家: ${listing.seller.display_name}`, {
                fontSize: '12px',
                color: '#999',
            });
        }

        // 按鈕
        if (type === 'market') {
            // 購買按鈕
            const canBuy = this.meowBalance >= listing.price;

            const btnBg = this.add.graphics();
            btnBg.fillStyle(canBuy ? 0x48bb78 : 0xcccccc, 1);
            btnBg.fillRoundedRect(width / 2 - 60, height - 40, 120, 35, 8);

            const btnText = this.add.text(width / 2, height - 22, '購買', {
                fontSize: '16px',
                color: '#ffffff',
                fontStyle: 'bold',
            });
            btnText.setOrigin(0.5);

            if (canBuy) {
                btnBg.setInteractive(
                    new Phaser.Geom.Rectangle(width / 2 - 60, height - 40, 120, 35),
                    Phaser.Geom.Rectangle.Contains
                );

                btnBg.on('pointerdown', () => {
                    this.buyListing(listing);
                });
            }

            container.add([btnBg, btnText]);
        } else {
            // 取消掛單按鈕
            const cancelBg = this.add.graphics();
            cancelBg.fillStyle(0xe74c3c, 1);
            cancelBg.fillRoundedRect(width / 2 - 60, height - 40, 120, 35, 8);

            const cancelText = this.add.text(width / 2, height - 22, '取消掛單', {
                fontSize: '16px',
                color: '#ffffff',
                fontStyle: 'bold',
            });
            cancelText.setOrigin(0.5);

            cancelBg.setInteractive(
                new Phaser.Geom.Rectangle(width / 2 - 60, height - 40, 120, 35),
                Phaser.Geom.Rectangle.Contains
            );

            cancelBg.on('pointerdown', () => {
                this.cancelListing(listing);
            });

            container.add([cancelBg, cancelText]);
        }

        container.add([bg, icon, plotInfo, priceText]);
    }

    /**
     * 購買掛單
     */
    buyListing(listing) {
        this.dialogManager.showConfirm(
            '確認購買',
            `確定花費 ${listing.price} 喵幣購買此地塊嗎？\n\n${listing.description || ''}`,
            async () => {
                try {
                    const result = await window.supabaseAdapter.buyPlotListing(listing.id);

                    this.meowBalance = result.meow_balance;
                    this.hud.updateMeowBalance(this.meowBalance);

                    this.dialogManager.showMessage(
                        '購買成功',
                        '恭喜！地塊已成功過戶到你的名下。\n包含房屋和所有室內擺設。',
                        () => {
                            this.loadListings();
                        }
                    );
                } catch (error) {
                    console.error('❌ Buy listing error:', error);
                    this.dialogManager.showMessage('購買失敗', error.message, null);
                }
            },
            null
        );
    }

    /**
     * 取消掛單
     */
    cancelListing(listing) {
        this.dialogManager.showConfirm(
            '取消掛單',
            '確定要取消此掛單嗎？',
            async () => {
                try {
                    await window.supabaseAdapter.cancelPlotListing(listing.id);

                    this.dialogManager.showMessage('已取消', '掛單已成功取消', () => {
                        this.loadListings();
                    });
                } catch (error) {
                    console.error('❌ Cancel listing error:', error);
                    this.dialogManager.showMessage('取消失敗', error.message, null);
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
}
