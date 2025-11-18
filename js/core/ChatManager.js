/**
 * ChatManager - 聊天系統管理器
 * 處理聊天泡泡、節流、過濾
 */
class ChatManager {
    constructor(scene, supabaseAdapter) {
        this.scene = scene;
        this.adapter = supabaseAdapter;
        this.lastMessageTime = 0;
        this.activeBubbles = new Map();
        this.channel = null;
    }

    /**
     * 初始化聊天頻道
     */
    async init(channelName) {
        this.channel = this.adapter.subscribeToChatChannel(
            channelName,
            (payload) => this.onMessageReceived(payload)
        );
    }

    /**
     * 發送訊息（含節流）
     */
    async sendMessage(message) {
        const now = Date.now();
        const throttleMs = GAME_CONFIG.CHAT.THROTTLE_MS;

        if (now - this.lastMessageTime < throttleMs) {
            const remainingMs = throttleMs - (now - this.lastMessageTime);
            throw new Error(`請等待 ${Math.ceil(remainingMs / 1000)} 秒後再發送訊息`);
        }

        // 過濾訊息
        const filtered = this.filterMessage(message);
        if (!filtered) {
            throw new Error('訊息包含不當內容');
        }

        await this.adapter.sendChatMessage(this.channel.topic, filtered);
        this.lastMessageTime = now;
    }

    /**
     * 過濾訊息內容
     */
    filterMessage(message) {
        if (!message || message.trim().length === 0) {
            return null;
        }

        // 長度限制
        const maxLength = GAME_CONFIG.CHAT.MAX_LENGTH;
        let filtered = message.trim().substring(0, maxLength);

        // 簡單的髒話過濾（示例）
        const badWords = ['垃圾', '白痴', '笨蛋'];
        badWords.forEach(word => {
            filtered = filtered.replace(new RegExp(word, 'gi'), '***');
        });

        return filtered;
    }

    /**
     * 收到訊息時的處理
     */
    onMessageReceived(payload) {
        const { user_id, display_name, message } = payload.payload;

        // 尋找對應的玩家 sprite
        const player = this.scene.players?.get(user_id);
        if (player) {
            this.showChatBubble(player, message, display_name);
        }
    }

    /**
     * 顯示聊天泡泡
     */
    showChatBubble(player, message, displayName) {
        // 移除舊的泡泡
        if (this.activeBubbles.has(player)) {
            this.activeBubbles.get(player).destroy();
        }

        // 創建泡泡背景
        const bubbleWidth = Math.min(200, message.length * 10 + 40);
        const bubbleHeight = 60;
        const bubbleX = player.x;
        const bubbleY = player.y - 50;

        const bubble = this.scene.add.graphics();
        bubble.fillStyle(0xffffff, 0.9);
        bubble.fillRoundedRect(
            bubbleX - bubbleWidth / 2,
            bubbleY - bubbleHeight / 2,
            bubbleWidth,
            bubbleHeight,
            10
        );
        bubble.lineStyle(2, 0x666666, 1);
        bubble.strokeRoundedRect(
            bubbleX - bubbleWidth / 2,
            bubbleY - bubbleHeight / 2,
            bubbleWidth,
            bubbleHeight,
            10
        );

        // 創建文字
        const nameText = this.scene.add.text(bubbleX, bubbleY - 15, displayName, {
            fontSize: '12px',
            color: '#666',
            fontStyle: 'bold',
        });
        nameText.setOrigin(0.5);

        const messageText = this.scene.add.text(bubbleX, bubbleY + 5, message, {
            fontSize: '14px',
            color: '#000',
            wordWrap: { width: bubbleWidth - 20 },
        });
        messageText.setOrigin(0.5);

        // 組合為容器
        const container = this.scene.add.container(0, 0, [bubble, nameText, messageText]);
        this.activeBubbles.set(player, container);

        // 自動消失
        this.scene.time.delayedCall(GAME_CONFIG.CHAT.BUBBLE_DURATION, () => {
            container.destroy();
            this.activeBubbles.delete(player);
        });
    }

    /**
     * 清理
     */
    destroy() {
        if (this.channel) {
            this.channel.unsubscribe();
        }
        this.activeBubbles.forEach(bubble => bubble.destroy());
        this.activeBubbles.clear();
    }
}
