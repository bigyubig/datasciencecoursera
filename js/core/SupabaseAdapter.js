/**
 * SupabaseAdapter - 雲端資料介面層
 * 處理所有 Supabase 交互
 */
class SupabaseAdapter {
    constructor() {
        this.client = null;
        this.session = null;
        this.profile = null;
    }

    /**
     * 初始化 Supabase 客戶端
     */
    init(url, anonKey) {
        this.client = supabase.createClient(url, anonKey);
        console.log('✅ Supabase client initialized');
    }

    /**
     * 確保用戶已登入
     */
    async ensureSession() {
        const { data: { session }, error } = await this.client.auth.getSession();

        if (error || !session) {
            throw new Error('User not authenticated. Please login first.');
        }

        this.session = session;
        return session;
    }

    /**
     * 獲取用戶資料
     */
    async getProfile() {
        await this.ensureSession();

        const { data, error } = await this.client
            .from('profiles')
            .select('*')
            .eq('id', this.session.user.id)
            .single();

        if (error) throw error;

        this.profile = data;
        return data;
    }

    /**
     * 獲取世界資料（地塊、房屋、物品）
     */
    async getWorld() {
        const [plotsRes, housesRes, itemsRes] = await Promise.all([
            this.client.from('plots').select('*'),
            this.client.from('houses').select('*'),
            this.client.from('items').select('*'),
        ]);

        if (plotsRes.error) throw plotsRes.error;
        if (housesRes.error) throw housesRes.error;
        if (itemsRes.error) throw itemsRes.error;

        return {
            plots: plotsRes.data || [],
            houses: housesRes.data || [],
            items: itemsRes.data || [],
        };
    }

    /**
     * 獲取房屋內的家具擺設
     */
    async getHousePlacements(houseId) {
        const { data, error } = await this.client
            .from('placements')
            .select('*')
            .eq('house_id', houseId);

        if (error) throw error;
        return data || [];
    }

    /**
     * 獲取用戶的物品庫存
     */
    async getInventory() {
        await this.ensureSession();

        const { data, error } = await this.client
            .from('inventory')
            .select('*')
            .eq('owner_id', this.session.user.id);

        if (error) throw error;
        return data || [];
    }

    /**
     * 獲取喵幣餘額
     */
    async getMeowBalance() {
        const profile = await this.getProfile();
        return profile.meow_balance || 0;
    }

    /**
     * 創建充值請求（玩家端，僅建立待處理記錄）
     */
    async createTopup(amount) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('create_topup', { p_amount: amount });

        if (error) throw error;
        return data;
    }

    /**
     * 購買地塊
     */
    async buyPlot(plotId, houseName) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('buy_plot', {
                p_plot_id: plotId,
                p_house_name: houseName
            });

        if (error) throw error;
        return data;
    }

    /**
     * 購買官方商店物品
     */
    async buyItem(itemId, qty = 1) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('buy_item', {
                p_item_id: itemId,
                p_qty: qty
            });

        if (error) throw error;
        return data;
    }

    /**
     * 購買 UGC 物品（含創作者分潤）
     */
    async buyItemUGC(ugcItemId, qty = 1) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('buy_item_ugc', {
                p_ugc_item_id: ugcItemId,
                p_qty: qty
            });

        if (error) throw error;
        return data;
    }

    /**
     * 放置家具
     */
    async placeFurniture(houseId, itemId, x, y, rot) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('place_furniture', {
                p_house_id: houseId,
                p_item_id: itemId,
                p_x: x,
                p_y: y,
                p_rot: rot
            });

        if (error) throw error;
        return data;
    }

    /**
     * 移除家具
     */
    async removeFurniture(placementId) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('remove_furniture', {
                p_placement_id: placementId
            });

        if (error) throw error;
        return data;
    }

    /**
     * 提交 UGC 家具審核
     */
    async ugcSubmit(itemData) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('ugc_submit', {
                p_item_data: itemData
            });

        if (error) throw error;
        return data;
    }

    /**
     * 創建土地掛單
     */
    async createPlotListing(plotId, price, description) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('create_plot_listing', {
                p_plot_id: plotId,
                p_price: price,
                p_description: description
            });

        if (error) throw error;
        return data;
    }

    /**
     * 取消土地掛單
     */
    async cancelPlotListing(listingId) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('cancel_plot_listing', {
                p_listing_id: listingId
            });

        if (error) throw error;
        return data;
    }

    /**
     * 購買土地（從市場）
     */
    async buyPlotListing(listingId) {
        await this.ensureSession();

        const { data, error } = await this.client
            .rpc('buy_plot_listing', {
                p_listing_id: listingId
            });

        if (error) throw error;
        return data;
    }

    /**
     * 訂閱 Realtime 聊天頻道
     */
    subscribeToChatChannel(channelName, callback) {
        const channel = this.client
            .channel(channelName)
            .on('broadcast', { event: 'chat_message' }, callback)
            .subscribe();

        return channel;
    }

    /**
     * 發送聊天訊息
     */
    async sendChatMessage(channelName, message) {
        await this.ensureSession();

        const channel = this.client.channel(channelName);
        await channel.send({
            type: 'broadcast',
            event: 'chat_message',
            payload: {
                user_id: this.session.user.id,
                display_name: this.profile?.display_name || 'Anonymous',
                message: message,
                timestamp: Date.now(),
            }
        });
    }
}
