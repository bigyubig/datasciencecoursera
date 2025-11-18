/**
 * GridPlacer - 網格佈置管理器
 * 處理家具放置、旋轉、碰撞檢測
 */
class GridPlacer {
    constructor(gridWidth, gridHeight) {
        this.gridWidth = gridWidth;
        this.gridHeight = gridHeight;
        this.reset();
    }

    reset() {
        // 創建空網格
        this.grid = Array(this.gridHeight).fill(null).map(() =>
            Array(this.gridWidth).fill(null)
        );
        this.placements = [];
    }

    /**
     * 檢查指定位置是否可以放置物品
     */
    canPlace(x, y, w, h) {
        // 檢查邊界
        if (x < 0 || y < 0 || x + w > this.gridWidth || y + h > this.gridHeight) {
            return false;
        }

        // 檢查重疊
        for (let dy = 0; dy < h; dy++) {
            for (let dx = 0; dx < w; dx++) {
                if (this.grid[y + dy][x + dx] !== null) {
                    return false;
                }
            }
        }

        return true;
    }

    /**
     * 放置物品
     */
    place(x, y, w, h, placementId) {
        if (!this.canPlace(x, y, w, h)) {
            return false;
        }

        // 標記網格
        for (let dy = 0; dy < h; dy++) {
            for (let dx = 0; dx < w; dx++) {
                this.grid[y + dy][x + dx] = placementId;
            }
        }

        this.placements.push({
            id: placementId,
            x, y, w, h
        });

        return true;
    }

    /**
     * 移除物品
     */
    remove(placementId) {
        const placement = this.placements.find(p => p.id === placementId);
        if (!placement) return false;

        const { x, y, w, h } = placement;

        // 清除網格
        for (let dy = 0; dy < h; dy++) {
            for (let dx = 0; dx < w; dx++) {
                if (this.grid[y + dy][x + dx] === placementId) {
                    this.grid[y + dy][x + dx] = null;
                }
            }
        }

        this.placements = this.placements.filter(p => p.id !== placementId);
        return true;
    }

    /**
     * 旋轉物品尺寸 (90度)
     */
    rotate(w, h) {
        return { w: h, h: w };
    }

    /**
     * 獲取指定位置的物品 ID
     */
    getAt(x, y) {
        if (x < 0 || y < 0 || x >= this.gridWidth || y >= this.gridHeight) {
            return null;
        }
        return this.grid[y][x];
    }

    /**
     * 從現有放置數據載入網格
     */
    loadPlacements(placements) {
        this.reset();
        for (const p of placements) {
            this.place(p.x, p.y, p.w, p.h, p.id);
        }
    }

    /**
     * Debug: 打印網格狀態
     */
    printGrid() {
        console.log('Grid State:');
        for (let y = 0; y < this.gridHeight; y++) {
            console.log(this.grid[y].map(cell => cell === null ? '.' : 'X').join(' '));
        }
    }
}
