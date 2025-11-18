/**
 * TownScene - 小鎮場景
 * WASD 移動、E 購地、Enter 聊天、點擊房屋進入室內
 */
class TownScene extends Phaser.Scene {
    constructor() {
        super({ key: 'TownScene' });
    }

    init(data) {
        this.profile = data.profile || null;
        this.offlineMode = data.offlineMode || false;
        this.meowBalance = this.profile?.meow_balance || 1000; // 離線模式預設餘額
    }

    create() {
        console.log('🏘️ TownScene started');

        // 初始化鍵盤
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = {
            up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
            down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
            left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
            right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        };
        this.eKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
        this.enterKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

        // 創建世界
        this.createWorld();

        // 創建玩家
        this.createPlayer();

        // 創建 HUD
        this.hud = new HUD(this);
        this.hud.updateMeowBalance(this.meowBalance);
        this.hud.showHelp('WASD: 移動 | E: 購地 | Enter: 聊天 | 點擊房屋: 進入', 5000);

        // 創建對話框管理器
        this.dialogManager = new DialogManager(this);

        // 相機跟隨
        this.cameras.main.startFollow(this.player);
        this.cameras.main.setBounds(0, 0,
            GAME_CONFIG.TOWN.WORLD_WIDTH * GAME_CONFIG.TOWN.TILE_SIZE,
            GAME_CONFIG.TOWN.WORLD_HEIGHT * GAME_CONFIG.TOWN.TILE_SIZE
        );

        // 初始化聊天（如果有 Supabase）
        if (!this.offlineMode && window.supabaseAdapter) {
            this.chatManager = new ChatManager(this, window.supabaseAdapter);
            this.chatManager.init('town_chat');
        }

        // 載入世界資料
        this.loadWorldData();
    }

    /**
     * 創建世界地圖
     */
    createWorld() {
        const tileSize = GAME_CONFIG.TOWN.TILE_SIZE;
        const worldWidth = GAME_CONFIG.TOWN.WORLD_WIDTH;
        const worldHeight = GAME_CONFIG.TOWN.WORLD_HEIGHT;

        // 背景（草地）
        const bg = this.add.graphics();
        bg.fillStyle(0x90ee90, 1);
        bg.fillRect(0, 0, worldWidth * tileSize, worldHeight * tileSize);

        // 地塊網格
        this.plots = [];
        this.plotSprites = new Map();

        // 創建 5x4 的地塊區域（每塊 3x3 格，中心留空道路）
        const plotsData = [
            // 第一排
            { id: 'plot_1', x: 2, y: 2, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_2', x: 6, y: 2, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_3', x: 10, y: 2, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_4', x: 14, y: 2, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            // 第二排
            { id: 'plot_5', x: 2, y: 6, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_6', x: 6, y: 6, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_7', x: 10, y: 6, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_8', x: 14, y: 6, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            // 第三排
            { id: 'plot_9', x: 2, y: 10, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_10', x: 6, y: 10, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_11', x: 10, y: 10, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
            { id: 'plot_12', x: 14, y: 10, w: 3, h: 3, price: GAME_CONFIG.PLOT_PRICE, owner_id: null },
        ];

        this.plots = plotsData;

        // 渲染地塊
        this.renderPlots();

        // 房屋群組
        this.houses = [];
        this.houseSprites = new Map();
    }

    /**
     * 渲染地塊
     */
    renderPlots() {
        const tileSize = GAME_CONFIG.TOWN.TILE_SIZE;

        this.plots.forEach(plot => {
            const px = plot.x * tileSize;
            const py = plot.y * tileSize;
            const pw = plot.w * tileSize;
            const ph = plot.h * tileSize;

            // 移除舊的 sprite
            if (this.plotSprites.has(plot.id)) {
                this.plotSprites.get(plot.id).destroy();
            }

            // 建立地塊 sprite
            const plotSprite = this.add.sprite(
                px + pw / 2,
                py + ph / 2,
                plot.owner_id ? 'plot_owned' : 'plot_empty'
            );
            plotSprite.setDisplaySize(pw, ph);
            plotSprite.setInteractive();
            plotSprite.setData('plot', plot);

            // 點擊地塊提示
            plotSprite.on('pointerover', () => {
                if (!plot.owner_id) {
                    this.hud.showHelp(`空地 - ${plot.price} 喵幣 | 按 E 購買`, 0);
                } else {
                    this.hud.showHelp('已售出', 0);
                }
            });

            plotSprite.on('pointerout', () => {
                this.hud.hideHelp();
            });

            this.plotSprites.set(plot.id, plotSprite);
        });
    }

    /**
     * 創建玩家
     */
    createPlayer() {
        const tileSize = GAME_CONFIG.TOWN.TILE_SIZE;
        this.player = this.physics.add.sprite(
            10 * tileSize,
            15 * tileSize,
            'player'
        );
        this.player.setCollideWorldBounds(true);

        // 記錄出生點/返回點
        this.spawnPoint = { x: this.player.x, y: this.player.y };
    }

    /**
     * 載入世界資料（從 Supabase）
     */
    async loadWorldData() {
        if (this.offlineMode) {
            console.log('📴 Offline mode - using local data');
            return;
        }

        try {
            const worldData = await window.supabaseAdapter.getWorld();

            // 更新地塊
            worldData.plots.forEach(serverPlot => {
                const localPlot = this.plots.find(p => p.id === serverPlot.id);
                if (localPlot) {
                    localPlot.owner_id = serverPlot.owner_id;
                    localPlot.house_id = serverPlot.house_id;
                }
            });

            // 更新房屋
            this.houses = worldData.houses || [];
            this.renderHouses();

            // 重新渲染地塊
            this.renderPlots();

            console.log('✅ World data loaded:', worldData);
        } catch (error) {
            console.error('❌ Failed to load world data:', error);
        }
    }

    /**
     * 渲染房屋
     */
    renderHouses() {
        const tileSize = GAME_CONFIG.TOWN.TILE_SIZE;

        this.houses.forEach(house => {
            if (this.houseSprites.has(house.id)) {
                return; // 已存在
            }

            const houseSprite = this.add.sprite(
                house.x * tileSize,
                house.y * tileSize,
                'house'
            );
            houseSprite.setInteractive();
            houseSprite.setData('house', house);

            houseSprite.on('pointerdown', () => {
                this.enterHouse(house);
            });

            houseSprite.on('pointerover', () => {
                this.hud.showHelp(`${house.name} | 點擊進入`, 0);
            });

            houseSprite.on('pointerout', () => {
                this.hud.hideHelp();
            });

            this.houseSprites.set(house.id, houseSprite);
        });
    }

    /**
     * 進入房屋
     */
    enterHouse(house) {
        console.log('🏠 Entering house:', house.name);
        this.scene.start('HouseScene', { house, returnScene: 'TownScene', meowBalance: this.meowBalance });
    }

    update() {
        if (!this.player) return;

        // WASD 移動
        const speed = GAME_CONFIG.TOWN.PLAYER_SPEED;
        let velocityX = 0;
        let velocityY = 0;

        if (this.wasd.left.isDown || this.cursors.left.isDown) {
            velocityX = -speed;
        } else if (this.wasd.right.isDown || this.cursors.right.isDown) {
            velocityX = speed;
        }

        if (this.wasd.up.isDown || this.cursors.up.isDown) {
            velocityY = -speed;
        } else if (this.wasd.down.isDown || this.cursors.down.isDown) {
            velocityY = speed;
        }

        this.player.setVelocity(velocityX, velocityY);

        // E 鍵購地
        if (Phaser.Input.Keyboard.JustDown(this.eKey)) {
            this.tryBuyPlot();
        }

        // Enter 鍵聊天
        if (Phaser.Input.Keyboard.JustDown(this.enterKey)) {
            this.openChat();
        }
    }

    /**
     * 嘗試購買地塊
     */
    tryBuyPlot() {
        const tileSize = GAME_CONFIG.TOWN.TILE_SIZE;
        const playerGridX = Math.floor(this.player.x / tileSize);
        const playerGridY = Math.floor(this.player.y / tileSize);

        // 尋找玩家所在的地塊
        const plot = this.plots.find(p => {
            return playerGridX >= p.x && playerGridX < p.x + p.w &&
                   playerGridY >= p.y && playerGridY < p.y + p.h;
        });

        if (!plot) {
            this.hud.showHelp('❌ 請站在空地上按 E 購買', 2000);
            return;
        }

        if (plot.owner_id) {
            this.hud.showHelp('❌ 此地塊已被購買', 2000);
            return;
        }

        if (this.meowBalance < plot.price) {
            this.dialogManager.showMessage(
                '餘額不足',
                `購買地塊需要 ${plot.price} 喵幣\n\n如何取得喵幣？請聯繫官方申請充值。`,
                null
            );
            return;
        }

        // 確認購買
        this.dialogManager.showConfirm(
            '購買地塊',
            `確定花費 ${plot.price} 喵幣購買此地塊嗎？`,
            () => this.confirmBuyPlot(plot),
            null
        );
    }

    /**
     * 確認購買地塊
     */
    async confirmBuyPlot(plot) {
        try {
            if (this.offlineMode) {
                // 離線模式
                this.meowBalance -= plot.price;
                plot.owner_id = 'offline_user';

                // 創建房屋
                const house = {
                    id: 'house_' + Date.now(),
                    owner_id: 'offline_user',
                    name: '我的小屋',
                    x: plot.x + 1,
                    y: plot.y + 1,
                };
                this.houses.push(house);
                plot.house_id = house.id;

                this.renderPlots();
                this.renderHouses();
                this.hud.updateMeowBalance(this.meowBalance);
                this.hud.showHelp('✅ 購地成功！點擊房屋進入室內佈置', 3000);
            } else {
                // 線上模式
                const houseName = prompt('為你的新房取個名字：', '我的小屋') || '我的小屋';

                const result = await window.supabaseAdapter.buyPlot(plot.id, houseName);

                this.meowBalance = result.meow_balance;
                this.hud.updateMeowBalance(this.meowBalance);

                // 重新載入世界
                await this.loadWorldData();

                this.hud.showHelp('✅ 購地成功！', 3000);
            }
        } catch (error) {
            console.error('❌ Buy plot error:', error);
            this.dialogManager.showMessage('購買失敗', error.message, null);
        }
    }

    /**
     * 開啟聊天
     */
    openChat() {
        if (this.offlineMode) {
            this.hud.showHelp('📴 離線模式無法使用聊天', 2000);
            return;
        }

        this.dialogManager.showInput(
            '發送訊息',
            '輸入訊息...',
            async (message) => {
                try {
                    await this.chatManager.sendMessage(message);
                    this.hud.showHelp('✅ 訊息已發送', 2000);
                } catch (error) {
                    this.hud.showHelp('❌ ' + error.message, 2000);
                }
            },
            null
        );
    }
}
