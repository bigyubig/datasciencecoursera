/**
 * ProfileScene - 個人資料場景
 * 顯示用戶資料、喵幣歷史、擁有土地
 */
class ProfileScene extends Phaser.Scene {
    constructor() {
        super({ key: 'ProfileScene' });
    }

    init(data) {
        this.returnScene = data.returnScene || 'TownScene';
        this.profile = data.profile || null;
    }

    create() {
        console.log('👤 ProfileScene started');

        // 背景
        const bg = this.add.graphics();
        bg.fillStyle(0xf5f5f5, 1);
        bg.fillRect(0, 0, GAME_CONFIG.GAME_WIDTH, GAME_CONFIG.GAME_HEIGHT);

        // 標題
        const title = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, 30, '👤 個人資料', {
            fontSize: '32px',
            color: '#333',
            fontStyle: 'bold',
        });
        title.setOrigin(0.5);

        // 用戶資訊
        this.renderProfile();

        // 返回按鈕
        this.createBackButton();

        // 對話框
        this.dialogManager = new DialogManager(this);
    }

    /**
     * 渲染個人資料
     */
    renderProfile() {
        const startY = 100;

        if (!this.profile) {
            const text = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY, '📴 離線模式', {
                fontSize: '18px',
                color: '#999',
            });
            text.setOrigin(0.5);
            return;
        }

        // 頭像
        const avatar = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY, '👤', {
            fontSize: '64px',
        });
        avatar.setOrigin(0.5);

        // 暱稱
        const nameText = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY + 80, this.profile.display_name, {
            fontSize: '24px',
            color: '#333',
            fontStyle: 'bold',
        });
        nameText.setOrigin(0.5);

        // 喵幣餘額
        const balanceText = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY + 120, `🪙 喵幣: ${this.profile.meow_balance}`, {
            fontSize: '20px',
            color: '#f39c12',
        });
        balanceText.setOrigin(0.5);

        // 論壇連結
        const forumText = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY + 160, `論壇 ID: ${this.profile.forum_user_id}`, {
            fontSize: '14px',
            color: '#666',
        });
        forumText.setOrigin(0.5);

        // 統計資訊
        this.renderStats(startY + 220);
    }

    /**
     * 渲染統計資訊
     */
    async renderStats(startY) {
        const stats = [
            { label: '擁有地塊', value: 0, icon: '🏡' },
            { label: '家具數量', value: 0, icon: '🪑' },
            { label: '創作商品', value: 0, icon: '🎨' },
        ];

        if (window.supabaseAdapter && this.profile) {
            try {
                // 查詢地塊
                const { data: plots } = await window.supabaseAdapter.client
                    .from('plots')
                    .select('id')
                    .eq('owner_id', this.profile.id);
                stats[0].value = plots?.length || 0;

                // 查詢家具
                const { data: inventory } = await window.supabaseAdapter.client
                    .from('inventory')
                    .select('qty')
                    .eq('owner_id', this.profile.id);
                stats[1].value = inventory?.reduce((sum, i) => sum + i.qty, 0) || 0;

                // 查詢 UGC
                const { data: ugc } = await window.supabaseAdapter.client
                    .from('ugc_items')
                    .select('id')
                    .eq('creator_id', this.profile.id)
                    .eq('status', 'published');
                stats[2].value = ugc?.length || 0;
            } catch (error) {
                console.error('❌ Load stats error:', error);
            }
        }

        const startX = GAME_CONFIG.GAME_WIDTH / 2 - 300;

        stats.forEach((stat, index) => {
            const x = startX + index * 200;

            const container = this.add.container(x, startY);

            const bg = this.add.graphics();
            bg.fillStyle(0xffffff, 1);
            bg.fillRoundedRect(0, 0, 180, 100, 10);
            bg.lineStyle(2, 0xdddddd, 1);
            bg.strokeRoundedRect(0, 0, 180, 100, 10);

            const icon = this.add.text(90, 25, stat.icon, {
                fontSize: '32px',
            });
            icon.setOrigin(0.5);

            const valueText = this.add.text(90, 55, stat.value.toString(), {
                fontSize: '24px',
                color: '#667eea',
                fontStyle: 'bold',
            });
            valueText.setOrigin(0.5);

            const labelText = this.add.text(90, 80, stat.label, {
                fontSize: '14px',
                color: '#666',
            });
            labelText.setOrigin(0.5);

            container.add([bg, icon, valueText, labelText]);
        });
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
            this.scene.start(this.returnScene);
        });
    }
}
