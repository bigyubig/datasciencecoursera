-- ============================================
-- DNAXCAT Town - Database Schema v1.3
-- MeowCoin Edition
-- ============================================

-- 啟用 UUID 擴充
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. 用戶資料表 (profiles)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    forum_user_id TEXT UNIQUE NOT NULL, -- 論壇帳號 ID (SSO)
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    meow_balance INTEGER NOT NULL DEFAULT 0, -- 喵幣餘額（僅能由 RPC 修改）
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT meow_balance_positive CHECK (meow_balance >= 0)
);

-- RLS 政策
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
    ON profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile (except balance)"
    ON profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

-- ============================================
-- 2. 喵幣充值記錄 (meow_topups)
-- ============================================
CREATE TABLE IF NOT EXISTS meow_topups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL CHECK (amount > 0),
    status TEXT NOT NULL DEFAULT 'pending', -- pending | settled | rejected
    settled_by UUID REFERENCES auth.users(id), -- 結算管理員
    settled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_status CHECK (status IN ('pending', 'settled', 'rejected'))
);

-- RLS 政策
ALTER TABLE meow_topups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own topups"
    ON meow_topups FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create topup requests"
    ON meow_topups FOR INSERT
    WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- ============================================
-- 3. 喵幣流水帳 (meow_ledger)
-- ============================================
CREATE TABLE IF NOT EXISTS meow_ledger (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    delta INTEGER NOT NULL, -- 正數=入帳，負數=支出
    balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
    type TEXT NOT NULL, -- topup | buy_plot | buy_item | ugc_royalty | plot_sale | plot_purchase
    reference_id UUID, -- 關聯交易 ID
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_type CHECK (type IN (
        'topup', 'buy_plot', 'buy_item', 'ugc_royalty',
        'plot_sale', 'plot_purchase', 'system_adjust'
    ))
);

-- 索引
CREATE INDEX idx_meow_ledger_user_id ON meow_ledger(user_id);
CREATE INDEX idx_meow_ledger_created_at ON meow_ledger(created_at DESC);

-- RLS 政策
ALTER TABLE meow_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own ledger"
    ON meow_ledger FOR SELECT
    USING (auth.uid() = user_id);

-- ============================================
-- 4. 物品表 (items)
-- ============================================
CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    w INTEGER NOT NULL CHECK (w > 0), -- 寬度（格）
    h INTEGER NOT NULL CHECK (h > 0), -- 高度（格）
    price INTEGER NOT NULL CHECK (price >= 0),
    source TEXT NOT NULL DEFAULT 'official', -- official | ugc
    ugc_item_id UUID REFERENCES ugc_items(id), -- 若為 UGC，關聯到 ugc_items
    sprite TEXT, -- sprite 名稱
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_source CHECK (source IN ('official', 'ugc'))
);

-- RLS 政策
ALTER TABLE items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read items"
    ON items FOR SELECT
    USING (true);

-- ============================================
-- 5. UGC 家具表 (ugc_items)
-- ============================================
CREATE TABLE IF NOT EXISTS ugc_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    w INTEGER NOT NULL CHECK (w > 0),
    h INTEGER NOT NULL CHECK (h > 0),
    price INTEGER NOT NULL CHECK (price >= 0),
    status TEXT NOT NULL DEFAULT 'draft', -- draft | pending | published | rejected
    reject_reason TEXT,
    image_url TEXT,
    sales_count INTEGER NOT NULL DEFAULT 0,
    reviewed_by UUID REFERENCES auth.users(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_status CHECK (status IN ('draft', 'pending', 'published', 'rejected'))
);

-- 索引
CREATE INDEX idx_ugc_items_creator_id ON ugc_items(creator_id);
CREATE INDEX idx_ugc_items_status ON ugc_items(status);

-- RLS 政策
ALTER TABLE ugc_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read published UGC items"
    ON ugc_items FOR SELECT
    USING (status = 'published' OR auth.uid() = creator_id);

CREATE POLICY "Users can create UGC items"
    ON ugc_items FOR INSERT
    WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "Users can update own UGC items (if not published)"
    ON ugc_items FOR UPDATE
    USING (auth.uid() = creator_id AND status != 'published')
    WITH CHECK (auth.uid() = creator_id);

-- ============================================
-- 6. 地塊表 (plots)
-- ============================================
CREATE TABLE IF NOT EXISTS plots (
    id TEXT PRIMARY KEY,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    w INTEGER NOT NULL CHECK (w > 0),
    h INTEGER NOT NULL CHECK (h > 0),
    price INTEGER NOT NULL CHECK (price >= 0),
    owner_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    house_id UUID, -- 關聯到 houses
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_plots_owner_id ON plots(owner_id);

-- RLS 政策
ALTER TABLE plots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read plots"
    ON plots FOR SELECT
    USING (true);

-- ============================================
-- 7. 房屋表 (houses)
-- ============================================
CREATE TABLE IF NOT EXISTS houses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    x INTEGER NOT NULL,
    y INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_houses_owner_id ON houses(owner_id);

-- RLS 政策
ALTER TABLE houses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read houses"
    ON houses FOR SELECT
    USING (true);

-- ============================================
-- 8. 庫存表 (inventory)
-- ============================================
CREATE TABLE IF NOT EXISTS inventory (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    qty INTEGER NOT NULL DEFAULT 1 CHECK (qty >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE(owner_id, item_id)
);

-- 索引
CREATE INDEX idx_inventory_owner_id ON inventory(owner_id);

-- RLS 政策
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own inventory"
    ON inventory FOR SELECT
    USING (auth.uid() = owner_id);

-- ============================================
-- 9. 家具擺設表 (placements)
-- ============================================
CREATE TABLE IF NOT EXISTS placements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    house_id UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    x INTEGER NOT NULL CHECK (x >= 0),
    y INTEGER NOT NULL CHECK (y >= 0),
    w INTEGER NOT NULL CHECK (w > 0),
    h INTEGER NOT NULL CHECK (h > 0),
    rot INTEGER NOT NULL DEFAULT 0, -- 旋轉角度
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_placements_house_id ON placements(house_id);
CREATE INDEX idx_placements_owner_id ON placements(owner_id);

-- RLS 政策
ALTER TABLE placements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read placements"
    ON placements FOR SELECT
    USING (true);

-- ============================================
-- 10. 土地掛單表 (plot_listings)
-- ============================================
CREATE TABLE IF NOT EXISTS plot_listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    plot_id TEXT NOT NULL REFERENCES plots(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    price INTEGER NOT NULL CHECK (price > 0),
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active', -- active | sold | cancelled
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_status CHECK (status IN ('active', 'sold', 'cancelled'))
);

-- 索引
CREATE INDEX idx_plot_listings_status ON plot_listings(status);
CREATE INDEX idx_plot_listings_seller_id ON plot_listings(seller_id);

-- RLS 政策
ALTER TABLE plot_listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active listings"
    ON plot_listings FOR SELECT
    USING (true);

-- ============================================
-- 11. 土地交易歷史 (plot_trades)
-- ============================================
CREATE TABLE IF NOT EXISTS plot_trades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    listing_id UUID NOT NULL REFERENCES plot_listings(id),
    plot_id TEXT NOT NULL REFERENCES plots(id),
    seller_id UUID NOT NULL REFERENCES profiles(id),
    buyer_id UUID NOT NULL REFERENCES profiles(id),
    price INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 索引
CREATE INDEX idx_plot_trades_plot_id ON plot_trades(plot_id);
CREATE INDEX idx_plot_trades_seller_id ON plot_trades(seller_id);
CREATE INDEX idx_plot_trades_buyer_id ON plot_trades(buyer_id);

-- RLS 政策
ALTER TABLE plot_trades ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read trade history"
    ON plot_trades FOR SELECT
    USING (true);

-- ============================================
-- 觸發器：更新 updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_plots_updated_at BEFORE UPDATE ON plots
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_houses_updated_at BEFORE UPDATE ON houses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ugc_items_updated_at BEFORE UPDATE ON ugc_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_plot_listings_updated_at BEFORE UPDATE ON plot_listings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 初始資料：官方家具
-- ============================================
INSERT INTO items (id, name, w, h, price, source, sprite, description) VALUES
    ('chair_1', '木椅', 1, 1, 10, 'official', 'chair', '簡單的木製椅子'),
    ('table_1', '木桌', 2, 1, 25, 'official', 'table', '方形木製桌子'),
    ('bed_1', '單人床', 2, 1, 50, 'official', 'bed', '舒適的單人床'),
    ('sofa_1', '沙發', 2, 1, 80, 'official', 'sofa', '舒適的雙人沙發'),
    ('bookshelf_1', '書架', 1, 2, 60, 'official', 'bookshelf', '高書架'),
    ('plant_1', '盆栽', 1, 1, 15, 'official', 'plant', '綠色小盆栽'),
    ('rug_1', '地毯', 3, 2, 40, 'official', 'rug', '柔軟的地毯'),
    ('lamp_1', '檯燈', 1, 1, 20, 'official', 'lamp', '溫暖的照明')
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- 初始資料：地塊
-- ============================================
INSERT INTO plots (id, x, y, w, h, price) VALUES
    ('plot_1', 2, 2, 3, 3, 100),
    ('plot_2', 6, 2, 3, 3, 100),
    ('plot_3', 10, 2, 3, 3, 100),
    ('plot_4', 14, 2, 3, 3, 100),
    ('plot_5', 2, 6, 3, 3, 100),
    ('plot_6', 6, 6, 3, 3, 100),
    ('plot_7', 10, 6, 3, 3, 100),
    ('plot_8', 14, 6, 3, 3, 100),
    ('plot_9', 2, 10, 3, 3, 100),
    ('plot_10', 6, 10, 3, 3, 100),
    ('plot_11', 10, 10, 3, 3, 100),
    ('plot_12', 14, 10, 3, 3, 100)
ON CONFLICT (id) DO NOTHING;

COMMIT;
