/**
 * DNAXCAT Town - Game Configuration
 * Version: 1.3
 */

const GAME_CONFIG = {
    // Supabase Configuration (環境變數，實際使用時需替換)
    SUPABASE_URL: 'YOUR_SUPABASE_URL',
    SUPABASE_ANON_KEY: 'YOUR_SUPABASE_ANON_KEY',

    // Game Settings
    GAME_WIDTH: 1200,
    GAME_HEIGHT: 800,

    // Town Settings
    TOWN: {
        TILE_SIZE: 32,
        WORLD_WIDTH: 40,
        WORLD_HEIGHT: 30,
        PLAYER_SPEED: 160,
    },

    // House Settings
    HOUSE: {
        GRID_WIDTH: 12,
        GRID_HEIGHT: 8,
        TILE_SIZE: 64,
    },

    // Plot Pricing
    PLOT_PRICE: 100, // 100 喵幣

    // Chat Settings
    CHAT: {
        BUBBLE_DURATION: 3000,
        THROTTLE_MS: 1000,
        MAX_LENGTH: 100,
    },

    // UGC Settings
    UGC: {
        CREATOR_ROYALTY_PERCENT: 1, // 1% 分潤給創作者
        MAX_FILE_SIZE_MB: 5,
    },

    // Colors
    COLORS: {
        PRIMARY: 0x667eea,
        SECONDARY: 0x764ba2,
        SUCCESS: 0x48bb78,
        ERROR: 0xf56565,
        WARNING: 0xed8936,
        GRID_VALID: 0x48bb78,
        GRID_INVALID: 0xf56565,
    },
};

// Default Items (Official Store)
const DEFAULT_ITEMS = [
    {
        id: 'chair_1',
        name: '木椅',
        w: 1,
        h: 1,
        price: 10,
        source: 'official',
        sprite: 'chair',
        description: '簡單的木製椅子',
    },
    {
        id: 'table_1',
        name: '木桌',
        w: 2,
        h: 1,
        price: 25,
        source: 'official',
        sprite: 'table',
        description: '方形木製桌子',
    },
    {
        id: 'bed_1',
        name: '單人床',
        w: 2,
        h: 1,
        price: 50,
        source: 'official',
        sprite: 'bed',
        description: '舒適的單人床',
    },
    {
        id: 'sofa_1',
        name: '沙發',
        w: 2,
        h: 1,
        price: 80,
        source: 'official',
        sprite: 'sofa',
        description: '舒適的雙人沙發',
    },
    {
        id: 'bookshelf_1',
        name: '書架',
        w: 1,
        h: 2,
        price: 60,
        source: 'official',
        sprite: 'bookshelf',
        description: '高書架',
    },
    {
        id: 'plant_1',
        name: '盆栽',
        w: 1,
        h: 1,
        price: 15,
        source: 'official',
        sprite: 'plant',
        description: '綠色小盆栽',
    },
    {
        id: 'rug_1',
        name: '地毯',
        w: 3,
        h: 2,
        price: 40,
        source: 'official',
        sprite: 'rug',
        description: '柔軟的地毯',
    },
    {
        id: 'lamp_1',
        name: '檯燈',
        w: 1,
        h: 1,
        price: 20,
        source: 'official',
        sprite: 'lamp',
        description: '溫暖的照明',
    },
];
