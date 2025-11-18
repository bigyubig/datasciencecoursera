/**
 * CreatorScene - UGC 創作者中心
 * 上傳家具、設定價格、查看審核狀態
 */
class CreatorScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CreatorScene' });
    }

    init(data) {
        this.returnScene = data.returnScene || 'TownScene';
        this.profile = data.profile || null;
    }

    create() {
        console.log('🎨 CreatorScene started');

        // 背景
        const bg = this.add.graphics();
        bg.fillStyle(0xfafafa, 1);
        bg.fillRect(0, 0, GAME_CONFIG.GAME_WIDTH, GAME_CONFIG.GAME_HEIGHT);

        // 標題
        const title = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, 30, '🎨 創作者中心', {
            fontSize: '32px',
            color: '#333',
            fontStyle: 'bold',
        });
        title.setOrigin(0.5);

        // 對話框
        this.dialogManager = new DialogManager(this);

        // 創建上傳按鈕
        this.createUploadButton();

        // 我的創作列表
        this.myCreations = [];
        this.loadMyCreations();

        // 返回按鈕
        this.createBackButton();

        // 說明
        this.createInstructions();
    }

    /**
     * 創建上傳按鈕
     */
    createUploadButton() {
        const btn = this.add.graphics();
        btn.fillStyle(0x667eea, 1);
        btn.fillRoundedRect(GAME_CONFIG.GAME_WIDTH / 2 - 100, 80, 200, 50, 10);

        const text = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, 105, '+ 上傳新作品', {
            fontSize: '18px',
            color: '#ffffff',
            fontStyle: 'bold',
        });
        text.setOrigin(0.5);

        btn.setInteractive(
            new Phaser.Geom.Rectangle(GAME_CONFIG.GAME_WIDTH / 2 - 100, 80, 200, 50),
            Phaser.Geom.Rectangle.Contains
        );

        btn.on('pointerdown', () => {
            this.uploadNewItem();
        });
    }

    /**
     * 上傳新作品
     */
    uploadNewItem() {
        this.dialogManager.showMessage(
            '上傳 UGC 家具',
            '此功能需要整合檔案上傳系統。\n\n請準備：\n• 家具圖片（PNG, 最大 5MB）\n• 家具名稱\n• 占格尺寸（寬x高）\n• 建議售價\n\n提交後將進入審核流程。',
            () => {
                // 實際實作應該開啟檔案上傳表單
                this.showUploadForm();
            }
        );
    }

    /**
     * 顯示上傳表單（簡化版）
     */
    showUploadForm() {
        const name = prompt('家具名稱：', '我的家具');
        if (!name) return;

        const width = parseInt(prompt('寬度（格）：', '2'));
        const height = parseInt(prompt('高度（格）：', '1'));
        const price = parseInt(prompt('建議售價（喵幣）：', '50'));

        if (isNaN(width) || isNaN(height) || isNaN(price)) {
            this.dialogManager.showMessage('輸入錯誤', '請輸入有效的數字', null);
            return;
        }

        // 提交審核
        this.submitForReview({
            name,
            w: width,
            h: height,
            price,
        });
    }

    /**
     * 提交審核
     */
    async submitForReview(itemData) {
        try {
            if (!window.supabaseAdapter || !this.profile) {
                this.dialogManager.showMessage(
                    '離線模式',
                    '此功能需要登入才能使用',
                    null
                );
                return;
            }

            await window.supabaseAdapter.ugcSubmit({
                id: 'ugc_' + Date.now(),
                creator_id: this.profile.id,
                name: itemData.name,
                w: itemData.w,
                h: itemData.h,
                price: itemData.price,
                status: 'pending',
                created_at: new Date().toISOString(),
            });

            this.dialogManager.showMessage(
                '提交成功',
                '你的作品已送交審核！\n\n審核通過後將自動上架到商店，並開始獲得 1% 的銷售分潤。',
                () => {
                    this.loadMyCreations();
                }
            );
        } catch (error) {
            console.error('❌ Submit UGC error:', error);
            this.dialogManager.showMessage('提交失敗', error.message, null);
        }
    }

    /**
     * 載入我的創作
     */
    async loadMyCreations() {
        if (!window.supabaseAdapter || !this.profile) {
            return;
        }

        try {
            const { data, error } = await window.supabaseAdapter.client
                .from('ugc_items')
                .select('*')
                .eq('creator_id', this.profile.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            this.myCreations = data || [];
            this.renderMyCreations();
        } catch (error) {
            console.error('❌ Load creations error:', error);
        }
    }

    /**
     * 渲染我的創作列表
     */
    renderMyCreations() {
        const startX = 100;
        const startY = 200;
        const itemHeight = 80;

        const titleText = this.add.text(startX, startY - 30, '我的創作', {
            fontSize: '20px',
            color: '#333',
            fontStyle: 'bold',
        });

        if (this.myCreations.length === 0) {
            const emptyText = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, startY + 50, '尚無創作\n快來上傳你的第一個作品吧！', {
                fontSize: '16px',
                color: '#999',
                align: 'center',
            });
            emptyText.setOrigin(0.5);
            return;
        }

        this.myCreations.forEach((item, index) => {
            const y = startY + index * itemHeight;

            // 背景
            const bg = this.add.graphics();
            bg.fillStyle(0xffffff, 1);
            bg.fillRoundedRect(startX, y, 1000, 70, 10);
            bg.lineStyle(2, 0xdddddd, 1);
            bg.strokeRoundedRect(startX, y, 1000, 70, 10);

            // 名稱
            const nameText = this.add.text(startX + 20, y + 15, item.name, {
                fontSize: '18px',
                color: '#333',
                fontStyle: 'bold',
            });

            // 尺寸
            const sizeText = this.add.text(startX + 20, y + 40, `尺寸: ${item.w}x${item.h}`, {
                fontSize: '14px',
                color: '#666',
            });

            // 價格
            const priceText = this.add.text(startX + 300, y + 25, `🪙 ${item.price}`, {
                fontSize: '16px',
                color: '#f39c12',
            });

            // 狀態
            const statusConfig = {
                draft: { text: '草稿', color: '#999' },
                pending: { text: '審核中', color: '#3498db' },
                published: { text: '已上架', color: '#27ae60' },
                rejected: { text: '已退回', color: '#e74c3c' },
            };

            const status = statusConfig[item.status] || statusConfig.draft;

            const statusText = this.add.text(startX + 500, y + 25, status.text, {
                fontSize: '14px',
                color: '#ffffff',
                backgroundColor: status.color,
                padding: { x: 10, y: 5 },
            });

            // 銷量（如果已上架）
            if (item.status === 'published') {
                const salesText = this.add.text(startX + 650, y + 25, `銷量: ${item.sales_count || 0}`, {
                    fontSize: '14px',
                    color: '#666',
                });
            }

            // 退回原因（如果被退回）
            if (item.status === 'rejected' && item.reject_reason) {
                const reasonText = this.add.text(startX + 650, y + 25, `原因: ${item.reject_reason}`, {
                    fontSize: '12px',
                    color: '#e74c3c',
                });
            }
        });
    }

    /**
     * 創建說明
     */
    createInstructions() {
        const text = this.add.text(100, GAME_CONFIG.GAME_HEIGHT - 120,
            '💡 提示：\n' +
            '• UGC 家具需經過官方審核才能上架\n' +
            '• 每次銷售你將獲得 1% 的喵幣分潤\n' +
            '• 請確保上傳的內容符合社區規範',
            {
                fontSize: '14px',
                color: '#666',
                lineSpacing: 8,
            }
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
            this.scene.start(this.returnScene);
        });
    }
}
