/**
 * HouseScene - 室內場景
 * 12x8 格網佈置，[1][2][3] 選家具，左鍵放置/右鍵刪除/R 旋轉/B 返回
 */
class HouseScene extends Phaser.Scene {
    constructor() {
        super({ key: 'HouseScene' });
    }

    init(data) {
        this.house = data.house;
        this.returnScene = data.returnScene || 'TownScene';
        this.meowBalance = data.meowBalance || 0;
    }

    create() {
        console.log('🏠 HouseScene started:', this.house.name);

        const gridWidth = GAME_CONFIG.HOUSE.GRID_WIDTH;
        const gridHeight = GAME_CONFIG.HOUSE.GRID_HEIGHT;
        const tileSize = GAME_CONFIG.HOUSE.TILE_SIZE;

        // 計算居中偏移
        const offsetX = (GAME_CONFIG.GAME_WIDTH - gridWidth * tileSize) / 2;
        const offsetY = 100;

        this.offsetX = offsetX;
        this.offsetY = offsetY;
        this.tileSize = tileSize;

        // 初始化 GridPlacer
        this.gridPlacer = new GridPlacer(gridWidth, gridHeight);

        // 繪製背景
        this.drawBackground();

        // 繪製網格
        this.drawGrid();

        // 初始化家具列表
        this.initFurnitureList();

        // 初始化控制
        this.initControls();

        // 創建 HUD
        this.hud = new HUD(this);
        this.hud.updateMeowBalance(this.meowBalance);
        this.hud.showHelp('[1-8]: 選家具 | 左鍵: 放置 | 右鍵: 刪除 | R: 旋轉 | B: 返回', 5000);

        // 放置物品容器
        this.placementSprites = new Map();

        // 選中的家具
        this.selectedItemId = null;
        this.selectedItem = null;
        this.currentRotation = 0;

        // 預覽 sprite
        this.previewSprite = null;
        this.previewGridSprites = [];

        // 庫存（離線模式下全部家具可用）
        this.inventory = DEFAULT_ITEMS.map(item => ({
            item_id: item.id,
            qty: 999,
        }));

        // 載入現有擺設
        this.loadPlacements();
    }

    /**
     * 繪製背景
     */
    drawBackground() {
        const bg = this.add.graphics();
        bg.fillStyle(0xf5f5dc, 1); // 米色地板
        bg.fillRect(0, 0, GAME_CONFIG.GAME_WIDTH, GAME_CONFIG.GAME_HEIGHT);

        // 標題
        const title = this.add.text(GAME_CONFIG.GAME_WIDTH / 2, 30, this.house.name, {
            fontSize: '28px',
            color: '#333',
            fontStyle: 'bold',
        });
        title.setOrigin(0.5);
    }

    /**
     * 繪製網格
     */
    drawGrid() {
        const gridWidth = GAME_CONFIG.HOUSE.GRID_WIDTH;
        const gridHeight = GAME_CONFIG.HOUSE.GRID_HEIGHT;

        this.gridGraphics = this.add.graphics();
        this.gridGraphics.lineStyle(1, 0xcccccc, 0.5);

        for (let y = 0; y <= gridHeight; y++) {
            this.gridGraphics.lineBetween(
                this.offsetX,
                this.offsetY + y * this.tileSize,
                this.offsetX + gridWidth * this.tileSize,
                this.offsetY + y * this.tileSize
            );
        }

        for (let x = 0; x <= gridWidth; x++) {
            this.gridGraphics.lineBetween(
                this.offsetX + x * this.tileSize,
                this.offsetY,
                this.offsetX + x * this.tileSize,
                this.offsetY + gridHeight * this.tileSize
            );
        }
    }

    /**
     * 初始化家具列表 UI
     */
    initFurnitureList() {
        const startX = 50;
        const startY = 100;
        const itemHeight = 60;

        this.add.text(startX, startY - 30, '家具列表', {
            fontSize: '18px',
            color: '#333',
            fontStyle: 'bold',
        });

        DEFAULT_ITEMS.slice(0, 8).forEach((item, index) => {
            const y = startY + index * itemHeight;

            // 背景
            const bg = this.add.graphics();
            bg.fillStyle(0xffffff, 1);
            bg.fillRoundedRect(startX - 10, y - 25, 180, 50, 5);
            bg.lineStyle(2, 0xcccccc, 1);
            bg.strokeRoundedRect(startX - 10, y - 25, 180, 50, 5);

            // 按鍵提示
            const keyText = this.add.text(startX, y, `[${index + 1}]`, {
                fontSize: '16px',
                color: '#667eea',
                fontStyle: 'bold',
            });

            // 家具名稱
            const nameText = this.add.text(startX + 40, y - 8, item.name, {
                fontSize: '14px',
                color: '#333',
            });

            // 價格
            const priceText = this.add.text(startX + 40, y + 8, `${item.price} 🪙`, {
                fontSize: '12px',
                color: '#666',
            });

            // 尺寸
            const sizeText = this.add.text(startX + 130, y, `${item.w}x${item.h}`, {
                fontSize: '12px',
                color: '#999',
            });
        });
    }

    /**
     * 初始化控制
     */
    initControls() {
        // 數字鍵 1-8 選擇家具
        for (let i = 1; i <= 8; i++) {
            const key = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[`DIGIT${i}`]);
            key.on('down', () => this.selectFurniture(i - 1));
        }

        // R 鍵旋轉
        this.rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
        this.rKey.on('down', () => this.rotateFurniture());

        // B 鍵返回
        this.bKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
        this.bKey.on('down', () => this.returnToTown());

        // 滑鼠事件
        this.input.on('pointermove', (pointer) => this.onPointerMove(pointer));
        this.input.on('pointerdown', (pointer) => this.onPointerDown(pointer));
    }

    /**
     * 選擇家具
     */
    selectFurniture(index) {
        if (index >= DEFAULT_ITEMS.length) return;

        const item = DEFAULT_ITEMS[index];
        this.selectedItemId = item.id;
        this.selectedItem = item;
        this.currentRotation = 0;

        this.hud.showHelp(`已選擇: ${item.name} (${item.w}x${item.h})`, 2000);
        console.log('✅ Selected:', item.name);
    }

    /**
     * 旋轉家具
     */
    rotateFurniture() {
        if (!this.selectedItem) {
            this.hud.showHelp('❌ 請先選擇家具', 2000);
            return;
        }

        this.currentRotation = (this.currentRotation + 90) % 360;
        this.hud.showHelp(`旋轉: ${this.currentRotation}°`, 1000);
    }

    /**
     * 滑鼠移動（顯示預覽）
     */
    onPointerMove(pointer) {
        if (!this.selectedItem) {
            this.clearPreview();
            return;
        }

        const gridX = Math.floor((pointer.x - this.offsetX) / this.tileSize);
        const gridY = Math.floor((pointer.y - this.offsetY) / this.tileSize);

        if (gridX < 0 || gridY < 0 ||
            gridX >= GAME_CONFIG.HOUSE.GRID_WIDTH ||
            gridY >= GAME_CONFIG.HOUSE.GRID_HEIGHT) {
            this.clearPreview();
            return;
        }

        // 計算旋轉後的尺寸
        let { w, h } = this.selectedItem;
        if (this.currentRotation === 90 || this.currentRotation === 270) {
            [w, h] = [h, w];
        }

        // 檢查是否可放置
        const canPlace = this.gridPlacer.canPlace(gridX, gridY, w, h);

        // 顯示預覽
        this.showPreview(gridX, gridY, w, h, canPlace);
    }

    /**
     * 顯示預覽
     */
    showPreview(gridX, gridY, w, h, canPlace) {
        this.clearPreview();

        const color = canPlace ? 'grid_valid' : 'grid_invalid';

        for (let dy = 0; dy < h; dy++) {
            for (let dx = 0; dx < w; dx++) {
                const sprite = this.add.sprite(
                    this.offsetX + (gridX + dx) * this.tileSize + this.tileSize / 2,
                    this.offsetY + (gridY + dy) * this.tileSize + this.tileSize / 2,
                    color
                );
                sprite.setDisplaySize(this.tileSize, this.tileSize);
                sprite.setAlpha(0.5);
                this.previewGridSprites.push(sprite);
            }
        }

        // 家具預覽
        this.previewSprite = this.add.sprite(
            this.offsetX + gridX * this.tileSize + (w * this.tileSize) / 2,
            this.offsetY + gridY * this.tileSize + (h * this.tileSize) / 2,
            this.selectedItem.sprite
        );
        this.previewSprite.setDisplaySize(w * this.tileSize, h * this.tileSize);
        this.previewSprite.setAlpha(canPlace ? 0.7 : 0.4);
        this.previewSprite.setAngle(this.currentRotation);
    }

    /**
     * 清除預覽
     */
    clearPreview() {
        if (this.previewSprite) {
            this.previewSprite.destroy();
            this.previewSprite = null;
        }
        this.previewGridSprites.forEach(s => s.destroy());
        this.previewGridSprites = [];
    }

    /**
     * 滑鼠點擊
     */
    onPointerDown(pointer) {
        const gridX = Math.floor((pointer.x - this.offsetX) / this.tileSize);
        const gridY = Math.floor((pointer.y - this.offsetY) / this.tileSize);

        if (gridX < 0 || gridY < 0 ||
            gridX >= GAME_CONFIG.HOUSE.GRID_WIDTH ||
            gridY >= GAME_CONFIG.HOUSE.GRID_HEIGHT) {
            return;
        }

        if (pointer.leftButtonDown()) {
            this.placeFurniture(gridX, gridY);
        } else if (pointer.rightButtonDown()) {
            this.removeFurniture(gridX, gridY);
        }
    }

    /**
     * 放置家具
     */
    placeFurniture(gridX, gridY) {
        if (!this.selectedItem) {
            this.hud.showHelp('❌ 請先選擇家具', 2000);
            return;
        }

        // 計算旋轉後的尺寸
        let { w, h } = this.selectedItem;
        if (this.currentRotation === 90 || this.currentRotation === 270) {
            [w, h] = [h, w];
        }

        // 檢查是否可放置
        if (!this.gridPlacer.canPlace(gridX, gridY, w, h)) {
            this.hud.showHelp('❌ 此處無法放置', 2000);
            return;
        }

        // 檢查庫存（簡化：離線模式無限）
        // 實際線上模式應檢查 inventory

        // 創建放置記錄
        const placementId = 'placement_' + Date.now();
        const placement = {
            id: placementId,
            house_id: this.house.id,
            owner_id: this.house.owner_id,
            item_id: this.selectedItem.id,
            x: gridX,
            y: gridY,
            w: w,
            h: h,
            rot: this.currentRotation,
        };

        // 更新 grid
        this.gridPlacer.place(gridX, gridY, w, h, placementId);

        // 繪製家具 sprite
        const sprite = this.add.sprite(
            this.offsetX + gridX * this.tileSize + (w * this.tileSize) / 2,
            this.offsetY + gridY * this.tileSize + (h * this.tileSize) / 2,
            this.selectedItem.sprite
        );
        sprite.setDisplaySize(w * this.tileSize, h * this.tileSize);
        sprite.setAngle(this.currentRotation);
        sprite.setData('placement', placement);

        this.placementSprites.set(placementId, sprite);

        this.hud.showHelp(`✅ 已放置: ${this.selectedItem.name}`, 1500);
        console.log('✅ Placed:', placement);

        // 儲存（離線模式存 localStorage，線上模式呼叫 RPC）
        this.savePlacement(placement);
    }

    /**
     * 移除家具
     */
    removeFurniture(gridX, gridY) {
        const placementId = this.gridPlacer.getAt(gridX, gridY);

        if (!placementId) {
            this.hud.showHelp('❌ 此處沒有家具', 2000);
            return;
        }

        // 移除 grid
        this.gridPlacer.remove(placementId);

        // 移除 sprite
        const sprite = this.placementSprites.get(placementId);
        if (sprite) {
            sprite.destroy();
            this.placementSprites.delete(placementId);
        }

        this.hud.showHelp('✅ 已移除', 1500);

        // 刪除儲存
        this.deletePlacement(placementId);
    }

    /**
     * 載入現有擺設
     */
    async loadPlacements() {
        try {
            let placements = [];

            if (window.supabaseAdapter && !this.scene.settings.data.offlineMode) {
                // 線上模式
                placements = await window.supabaseAdapter.getHousePlacements(this.house.id);
            } else {
                // 離線模式（localStorage）
                const key = `house_${this.house.id}_placements`;
                const stored = localStorage.getItem(key);
                if (stored) {
                    placements = JSON.parse(stored);
                }
            }

            console.log('📦 Loaded placements:', placements.length);

            placements.forEach(p => {
                const item = DEFAULT_ITEMS.find(i => i.id === p.item_id);
                if (!item) return;

                // 更新 grid
                this.gridPlacer.place(p.x, p.y, p.w, p.h, p.id);

                // 繪製 sprite
                const sprite = this.add.sprite(
                    this.offsetX + p.x * this.tileSize + (p.w * this.tileSize) / 2,
                    this.offsetY + p.y * this.tileSize + (p.h * this.tileSize) / 2,
                    item.sprite
                );
                sprite.setDisplaySize(p.w * this.tileSize, p.h * this.tileSize);
                sprite.setAngle(p.rot || 0);
                sprite.setData('placement', p);

                this.placementSprites.set(p.id, sprite);
            });
        } catch (error) {
            console.error('❌ Failed to load placements:', error);
        }
    }

    /**
     * 儲存擺設
     */
    async savePlacement(placement) {
        try {
            if (window.supabaseAdapter && !this.scene.settings.data.offlineMode) {
                // 線上模式
                await window.supabaseAdapter.placeFurniture(
                    placement.house_id,
                    placement.item_id,
                    placement.x,
                    placement.y,
                    placement.rot
                );
            } else {
                // 離線模式
                const key = `house_${this.house.id}_placements`;
                const stored = localStorage.getItem(key);
                let placements = stored ? JSON.parse(stored) : [];
                placements.push(placement);
                localStorage.setItem(key, JSON.stringify(placements));
            }
        } catch (error) {
            console.error('❌ Save placement error:', error);
        }
    }

    /**
     * 刪除擺設
     */
    async deletePlacement(placementId) {
        try {
            if (window.supabaseAdapter && !this.scene.settings.data.offlineMode) {
                // 線上模式
                await window.supabaseAdapter.removeFurniture(placementId);
            } else {
                // 離線模式
                const key = `house_${this.house.id}_placements`;
                const stored = localStorage.getItem(key);
                if (stored) {
                    let placements = JSON.parse(stored);
                    placements = placements.filter(p => p.id !== placementId);
                    localStorage.setItem(key, JSON.stringify(placements));
                }
            }
        } catch (error) {
            console.error('❌ Delete placement error:', error);
        }
    }

    /**
     * 返回小鎮
     */
    returnToTown() {
        console.log('🏘️ Returning to town');
        this.scene.start(this.returnScene, { meowBalance: this.meowBalance });
    }
}
