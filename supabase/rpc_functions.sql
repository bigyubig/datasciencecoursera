-- ============================================
-- DNAXCAT Town - RPC Functions v1.3
-- MeowCoin Edition
-- ============================================

-- ============================================
-- 1. 創建充值請求（玩家）
-- ============================================
CREATE OR REPLACE FUNCTION create_topup(p_amount INTEGER)
RETURNS JSON AS $$
DECLARE
    v_topup_id UUID;
BEGIN
    -- 建立充值記錄
    INSERT INTO meow_topups (user_id, amount, status)
    VALUES (auth.uid(), p_amount, 'pending')
    RETURNING id INTO v_topup_id;

    RETURN json_build_object(
        'id', v_topup_id,
        'status', 'pending'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 2. 結算充值（管理員）
-- ============================================
CREATE OR REPLACE FUNCTION admin_settle_topup(p_topup_id UUID, p_approve BOOLEAN)
RETURNS JSON AS $$
DECLARE
    v_topup RECORD;
    v_new_balance INTEGER;
BEGIN
    -- 檢查權限（簡化：實際應檢查 admin role）
    -- IF NOT is_admin(auth.uid()) THEN
    --     RAISE EXCEPTION 'Unauthorized';
    -- END IF;

    -- 獲取充值記錄
    SELECT * INTO v_topup FROM meow_topups WHERE id = p_topup_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Topup not found';
    END IF;

    IF v_topup.status != 'pending' THEN
        RAISE EXCEPTION 'Topup already processed';
    END IF;

    IF p_approve THEN
        -- 更新用戶餘額
        UPDATE profiles
        SET meow_balance = meow_balance + v_topup.amount
        WHERE id = v_topup.user_id
        RETURNING meow_balance INTO v_new_balance;

        -- 記錄流水
        INSERT INTO meow_ledger (user_id, delta, balance_after, type, reference_id, description)
        VALUES (
            v_topup.user_id,
            v_topup.amount,
            v_new_balance,
            'topup',
            p_topup_id,
            '官方充值'
        );

        -- 更新充值狀態
        UPDATE meow_topups
        SET status = 'settled',
            settled_by = auth.uid(),
            settled_at = NOW()
        WHERE id = p_topup_id;
    ELSE
        -- 拒絕充值
        UPDATE meow_topups
        SET status = 'rejected',
            settled_by = auth.uid(),
            settled_at = NOW()
        WHERE id = p_topup_id;
    END IF;

    RETURN json_build_object(
        'success', true,
        'new_balance', v_new_balance
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 3. 購買地塊
-- ============================================
CREATE OR REPLACE FUNCTION buy_plot(p_plot_id TEXT, p_house_name TEXT)
RETURNS JSON AS $$
DECLARE
    v_plot RECORD;
    v_user_balance INTEGER;
    v_new_balance INTEGER;
    v_house_id UUID;
BEGIN
    -- 獲取地塊資訊
    SELECT * INTO v_plot FROM plots WHERE id = p_plot_id FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Plot not found';
    END IF;

    IF v_plot.owner_id IS NOT NULL THEN
        RAISE EXCEPTION 'Plot already owned';
    END IF;

    -- 檢查餘額
    SELECT meow_balance INTO v_user_balance FROM profiles WHERE id = auth.uid();

    IF v_user_balance < v_plot.price THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    -- 扣除餘額
    UPDATE profiles
    SET meow_balance = meow_balance - v_plot.price
    WHERE id = auth.uid()
    RETURNING meow_balance INTO v_new_balance;

    -- 記錄流水
    INSERT INTO meow_ledger (user_id, delta, balance_after, type, reference_id, description)
    VALUES (
        auth.uid(),
        -v_plot.price,
        v_new_balance,
        'buy_plot',
        v_plot.id::UUID,
        '購買地塊 ' || p_plot_id
    );

    -- 創建房屋
    INSERT INTO houses (owner_id, name, x, y)
    VALUES (auth.uid(), p_house_name, v_plot.x + 1, v_plot.y + 1)
    RETURNING id INTO v_house_id;

    -- 更新地塊所有權
    UPDATE plots
    SET owner_id = auth.uid(),
        house_id = v_house_id
    WHERE id = p_plot_id;

    RETURN json_build_object(
        'house', json_build_object(
            'id', v_house_id,
            'name', p_house_name,
            'owner_id', auth.uid()
        ),
        'meow_balance', v_new_balance
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 4. 購買物品（官方商店）
-- ============================================
CREATE OR REPLACE FUNCTION buy_item(p_item_id TEXT, p_qty INTEGER DEFAULT 1)
RETURNS JSON AS $$
DECLARE
    v_item RECORD;
    v_user_balance INTEGER;
    v_new_balance INTEGER;
    v_total_price INTEGER;
BEGIN
    -- 獲取物品資訊
    SELECT * INTO v_item FROM items WHERE id = p_item_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Item not found';
    END IF;

    v_total_price := v_item.price * p_qty;

    -- 檢查餘額
    SELECT meow_balance INTO v_user_balance FROM profiles WHERE id = auth.uid();

    IF v_user_balance < v_total_price THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    -- 扣除餘額
    UPDATE profiles
    SET meow_balance = meow_balance - v_total_price
    WHERE id = auth.uid()
    RETURNING meow_balance INTO v_new_balance;

    -- 記錄流水
    INSERT INTO meow_ledger (user_id, delta, balance_after, type, reference_id, description)
    VALUES (
        auth.uid(),
        -v_total_price,
        v_new_balance,
        'buy_item',
        NULL,
        '購買物品 ' || v_item.name || ' x' || p_qty
    );

    -- 加入庫存
    INSERT INTO inventory (owner_id, item_id, qty)
    VALUES (auth.uid(), p_item_id, p_qty)
    ON CONFLICT (owner_id, item_id)
    DO UPDATE SET qty = inventory.qty + p_qty;

    RETURN json_build_object(
        'meow_balance', v_new_balance,
        'inventory', (SELECT json_agg(inventory) FROM inventory WHERE owner_id = auth.uid())
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 5. 購買 UGC 物品（含創作者分潤）
-- ============================================
CREATE OR REPLACE FUNCTION buy_item_ugc(p_ugc_item_id UUID, p_qty INTEGER DEFAULT 1)
RETURNS JSON AS $$
DECLARE
    v_ugc_item RECORD;
    v_item_id TEXT;
    v_user_balance INTEGER;
    v_new_balance INTEGER;
    v_creator_balance INTEGER;
    v_total_price INTEGER;
    v_royalty INTEGER;
    v_platform_revenue INTEGER;
BEGIN
    -- 獲取 UGC 物品資訊
    SELECT * INTO v_ugc_item FROM ugc_items WHERE id = p_ugc_item_id;

    IF NOT FOUND OR v_ugc_item.status != 'published' THEN
        RAISE EXCEPTION 'UGC item not found or not published';
    END IF;

    -- 找到對應的 item_id
    SELECT id INTO v_item_id FROM items WHERE ugc_item_id = p_ugc_item_id;

    v_total_price := v_ugc_item.price * p_qty;
    v_royalty := FLOOR(v_total_price * 0.01); -- 1% 分潤
    v_platform_revenue := v_total_price - v_royalty;

    -- 檢查買家餘額
    SELECT meow_balance INTO v_user_balance FROM profiles WHERE id = auth.uid();

    IF v_user_balance < v_total_price THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    -- 扣除買家餘額
    UPDATE profiles
    SET meow_balance = meow_balance - v_total_price
    WHERE id = auth.uid()
    RETURNING meow_balance INTO v_new_balance;

    -- 買家流水
    INSERT INTO meow_ledger (user_id, delta, balance_after, type, reference_id, description)
    VALUES (
        auth.uid(),
        -v_total_price,
        v_new_balance,
        'buy_item',
        p_ugc_item_id,
        '購買 UGC 物品 ' || v_ugc_item.name || ' x' || p_qty
    );

    -- 創作者分潤
    IF v_royalty > 0 THEN
        UPDATE profiles
        SET meow_balance = meow_balance + v_royalty
        WHERE id = v_ugc_item.creator_id
        RETURNING meow_balance INTO v_creator_balance;

        -- 創作者流水
        INSERT INTO meow_ledger (user_id, delta, balance_after, type, reference_id, description)
        VALUES (
            v_ugc_item.creator_id,
            v_royalty,
            v_creator_balance,
            'ugc_royalty',
            p_ugc_item_id,
            'UGC 分潤: ' || v_ugc_item.name || ' x' || p_qty
        );
    END IF;

    -- 更新銷量
    UPDATE ugc_items
    SET sales_count = sales_count + p_qty
    WHERE id = p_ugc_item_id;

    -- 加入買家庫存
    INSERT INTO inventory (owner_id, item_id, qty)
    VALUES (auth.uid(), v_item_id, p_qty)
    ON CONFLICT (owner_id, item_id)
    DO UPDATE SET qty = inventory.qty + p_qty;

    RETURN json_build_object(
        'meow_balance', v_new_balance,
        'inventory', (SELECT json_agg(inventory) FROM inventory WHERE owner_id = auth.uid())
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. 放置家具
-- ============================================
CREATE OR REPLACE FUNCTION place_furniture(
    p_house_id UUID,
    p_item_id TEXT,
    p_x INTEGER,
    p_y INTEGER,
    p_rot INTEGER DEFAULT 0
)
RETURNS JSON AS $$
DECLARE
    v_house RECORD;
    v_item RECORD;
    v_inventory_qty INTEGER;
    v_placement_id UUID;
    v_w INTEGER;
    v_h INTEGER;
BEGIN
    -- 檢查房屋
    SELECT * INTO v_house FROM houses WHERE id = p_house_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'House not found';
    END IF;

    IF v_house.owner_id != auth.uid() THEN
        RAISE EXCEPTION 'Not your house';
    END IF;

    -- 檢查物品
    SELECT * INTO v_item FROM items WHERE id = p_item_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Item not found';
    END IF;

    -- 檢查庫存
    SELECT qty INTO v_inventory_qty FROM inventory
    WHERE owner_id = auth.uid() AND item_id = p_item_id;

    IF v_inventory_qty IS NULL OR v_inventory_qty <= 0 THEN
        RAISE EXCEPTION 'Item not in inventory';
    END IF;

    -- 計算旋轉後的尺寸
    IF p_rot = 90 OR p_rot = 270 THEN
        v_w := v_item.h;
        v_h := v_item.w;
    ELSE
        v_w := v_item.w;
        v_h := v_item.h;
    END IF;

    -- 創建擺設
    INSERT INTO placements (house_id, owner_id, item_id, x, y, w, h, rot)
    VALUES (p_house_id, auth.uid(), p_item_id, p_x, p_y, v_w, v_h, p_rot)
    RETURNING id INTO v_placement_id;

    -- 扣除庫存
    UPDATE inventory
    SET qty = qty - 1
    WHERE owner_id = auth.uid() AND item_id = p_item_id;

    RETURN json_build_object(
        'id', v_placement_id,
        'house_id', p_house_id,
        'item_id', p_item_id,
        'x', p_x,
        'y', p_y,
        'w', v_w,
        'h', v_h,
        'rot', p_rot
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 7. 移除家具
-- ============================================
CREATE OR REPLACE FUNCTION remove_furniture(p_placement_id UUID)
RETURNS JSON AS $$
DECLARE
    v_placement RECORD;
BEGIN
    -- 獲取擺設
    SELECT * INTO v_placement FROM placements WHERE id = p_placement_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Placement not found';
    END IF;

    IF v_placement.owner_id != auth.uid() THEN
        RAISE EXCEPTION 'Not your placement';
    END IF;

    -- 歸還庫存
    INSERT INTO inventory (owner_id, item_id, qty)
    VALUES (auth.uid(), v_placement.item_id, 1)
    ON CONFLICT (owner_id, item_id)
    DO UPDATE SET qty = inventory.qty + 1;

    -- 刪除擺設
    DELETE FROM placements WHERE id = p_placement_id;

    RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 8. 提交 UGC 審核
-- ============================================
CREATE OR REPLACE FUNCTION ugc_submit(p_item_data JSON)
RETURNS JSON AS $$
DECLARE
    v_ugc_id UUID;
BEGIN
    INSERT INTO ugc_items (
        creator_id,
        name,
        w,
        h,
        price,
        status,
        image_url
    ) VALUES (
        auth.uid(),
        p_item_data->>'name',
        (p_item_data->>'w')::INTEGER,
        (p_item_data->>'h')::INTEGER,
        (p_item_data->>'price')::INTEGER,
        'pending',
        p_item_data->>'image_url'
    )
    RETURNING id INTO v_ugc_id;

    RETURN json_build_object(
        'id', v_ugc_id,
        'status', 'pending'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 9. 審核 UGC（管理員）
-- ============================================
CREATE OR REPLACE FUNCTION admin_ugc_review(
    p_ugc_item_id UUID,
    p_approve BOOLEAN,
    p_reject_reason TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    v_ugc_item RECORD;
    v_item_id TEXT;
BEGIN
    -- 檢查權限（簡化）
    -- IF NOT is_admin(auth.uid()) THEN
    --     RAISE EXCEPTION 'Unauthorized';
    -- END IF;

    SELECT * INTO v_ugc_item FROM ugc_items WHERE id = p_ugc_item_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'UGC item not found';
    END IF;

    IF p_approve THEN
        -- 審核通過
        UPDATE ugc_items
        SET status = 'published',
            reviewed_by = auth.uid(),
            reviewed_at = NOW()
        WHERE id = p_ugc_item_id;

        -- 同步到 items 表
        v_item_id := 'ugc_' || p_ugc_item_id::TEXT;

        INSERT INTO items (id, name, w, h, price, source, ugc_item_id, description)
        VALUES (
            v_item_id,
            v_ugc_item.name,
            v_ugc_item.w,
            v_ugc_item.h,
            v_ugc_item.price,
            'ugc',
            p_ugc_item_id,
            'UGC 創作'
        );

        RETURN json_build_object('status', 'published', 'item_id', v_item_id);
    ELSE
        -- 退回
        UPDATE ugc_items
        SET status = 'rejected',
            reject_reason = p_reject_reason,
            reviewed_by = auth.uid(),
            reviewed_at = NOW()
        WHERE id = p_ugc_item_id;

        RETURN json_build_object('status', 'rejected');
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 10. 創建土地掛單
-- ============================================
CREATE OR REPLACE FUNCTION create_plot_listing(
    p_plot_id TEXT,
    p_price INTEGER,
    p_description TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    v_plot RECORD;
    v_listing_id UUID;
BEGIN
    -- 檢查地塊
    SELECT * INTO v_plot FROM plots WHERE id = p_plot_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Plot not found';
    END IF;

    IF v_plot.owner_id != auth.uid() THEN
        RAISE EXCEPTION 'Not your plot';
    END IF;

    -- 檢查是否已有掛單
    IF EXISTS (SELECT 1 FROM plot_listings WHERE plot_id = p_plot_id AND status = 'active') THEN
        RAISE EXCEPTION 'Plot already listed';
    END IF;

    -- 創建掛單
    INSERT INTO plot_listings (plot_id, seller_id, price, description, status)
    VALUES (p_plot_id, auth.uid(), p_price, p_description, 'active')
    RETURNING id INTO v_listing_id;

    RETURN json_build_object('id', v_listing_id, 'status', 'active');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 11. 取消土地掛單
-- ============================================
CREATE OR REPLACE FUNCTION cancel_plot_listing(p_listing_id UUID)
RETURNS JSON AS $$
DECLARE
    v_listing RECORD;
BEGIN
    SELECT * INTO v_listing FROM plot_listings WHERE id = p_listing_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Listing not found';
    END IF;

    IF v_listing.seller_id != auth.uid() THEN
        RAISE EXCEPTION 'Not your listing';
    END IF;

    UPDATE plot_listings
    SET status = 'cancelled'
    WHERE id = p_listing_id;

    RETURN json_build_object('success', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 12. 購買土地（過戶）
-- ============================================
CREATE OR REPLACE FUNCTION buy_plot_listing(p_listing_id UUID)
RETURNS JSON AS $$
DECLARE
    v_listing RECORD;
    v_plot RECORD;
    v_buyer_balance INTEGER;
    v_seller_balance INTEGER;
    v_buyer_new_balance INTEGER;
    v_seller_new_balance INTEGER;
    v_trade_id UUID;
BEGIN
    -- 獲取掛單
    SELECT * INTO v_listing FROM plot_listings WHERE id = p_listing_id FOR UPDATE;

    IF NOT FOUND OR v_listing.status != 'active' THEN
        RAISE EXCEPTION 'Listing not found or not active';
    END IF;

    IF v_listing.seller_id = auth.uid() THEN
        RAISE EXCEPTION 'Cannot buy own listing';
    END IF;

    -- 獲取地塊
    SELECT * INTO v_plot FROM plots WHERE id = v_listing.plot_id FOR UPDATE;

    -- 檢查買家餘額
    SELECT meow_balance INTO v_buyer_balance FROM profiles WHERE id = auth.uid();

    IF v_buyer_balance < v_listing.price THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    -- 扣除買家餘額
    UPDATE profiles
    SET meow_balance = meow_balance - v_listing.price
    WHERE id = auth.uid()
    RETURNING meow_balance INTO v_buyer_new_balance;

    -- 買家流水
    INSERT INTO meow_ledger (user_id, delta, balance_after, type, reference_id, description)
    VALUES (
        auth.uid(),
        -v_listing.price,
        v_buyer_new_balance,
        'plot_purchase',
        p_listing_id,
        '購買地塊 ' || v_listing.plot_id
    );

    -- 增加賣家餘額
    UPDATE profiles
    SET meow_balance = meow_balance + v_listing.price
    WHERE id = v_listing.seller_id
    RETURNING meow_balance INTO v_seller_new_balance;

    -- 賣家流水
    INSERT INTO meow_ledger (user_id, delta, balance_after, type, reference_id, description)
    VALUES (
        v_listing.seller_id,
        v_listing.price,
        v_seller_new_balance,
        'plot_sale',
        p_listing_id,
        '出售地塊 ' || v_listing.plot_id
    );

    -- 過戶地塊
    UPDATE plots
    SET owner_id = auth.uid()
    WHERE id = v_listing.plot_id;

    -- 過戶房屋
    UPDATE houses
    SET owner_id = auth.uid()
    WHERE id = v_plot.house_id;

    -- 過戶擺設
    UPDATE placements
    SET owner_id = auth.uid()
    WHERE house_id = v_plot.house_id;

    -- 更新掛單狀態
    UPDATE plot_listings
    SET status = 'sold'
    WHERE id = p_listing_id;

    -- 記錄交易歷史
    INSERT INTO plot_trades (listing_id, plot_id, seller_id, buyer_id, price)
    VALUES (p_listing_id, v_listing.plot_id, v_listing.seller_id, auth.uid(), v_listing.price)
    RETURNING id INTO v_trade_id;

    RETURN json_build_object(
        'trade_id', v_trade_id,
        'meow_balance', v_buyer_new_balance
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;
