<template>
  <view class="messages-page">
    <!-- 操作栏 -->
    <view class="action-bar" v-if="unreadCount > 0">
      <text>{{ unreadCount }} 条未读</text>
      <button class="btn-read-all" size="mini" @click="handleMarkAllRead">全部标为已读</button>
    </view>

    <scroll-view 
      scroll-y 
      class="message-list"
      @scrolltolower="loadMore"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view 
        :class="['message-item', { 'unread': !msg.isRead }]" 
        v-for="msg in messages" 
        :key="msg.id"
        @click="viewMessage(msg)"
      >
        <view class="message-icon">
          <text>{{ getMessageIcon(msg.type) }}</text>
        </view>
        <view class="message-content">
          <view class="message-header">
            <text class="message-title">{{ msg.title }}</text>
            <text class="message-time">{{ formatTime(msg.createTime) }}</text>
          </view>
          <text class="message-text">{{ msg.content }}</text>
        </view>
        <view class="message-badge" v-if="!msg.isRead"></view>
      </view>

      <!-- 加载状态 -->
      <view class="load-more" v-if="loading">
        <text>加载中...</text>
      </view>
      
      <view class="load-more" v-if="noMore && messages.length > 0">
        <text>没有更多了</text>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="!loading && messages.length === 0">
        <text class="empty-icon">📬</text>
        <text class="empty-text">暂无消息</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getMessageList, markAsRead, markAllAsRead } from '@/api/message'
import { useUserStore } from '@/store/user'

export default {
  data() {
    return {
      messages: [],
      currentPage: 1,
      pageSize: 20,
      loading: false,
      refreshing: false,
      noMore: false,
      unreadCount: 0
    }
  },
  
  onShow() {
    this.onRefresh()
  },
  
  methods: {
    async loadMessages(refresh = false) {
      if (this.loading) return
      
      if (refresh) {
        this.currentPage = 1
        this.messages = []
        this.noMore = false
      }
      
      this.loading = true
      
      try {
        const res = await getMessageList({
          page: this.currentPage,
          limit: this.pageSize
        })
        
        if (refresh) {
          this.messages = res.data.messages
        } else {
          this.messages = [...this.messages, ...res.data.messages]
        }
        
        // 统计未读数量
        this.unreadCount = this.messages.filter(m => !m.isRead).length
        
        if (res.data.messages.length < this.pageSize) {
          this.noMore = true
        }
      } catch (error) {
        console.error('加载消息列表失败:', error)
      } finally {
        this.loading = false
        this.refreshing = false
      }
    },
    
    loadMore() {
      if (this.loading || this.noMore) return
      this.currentPage++
      this.loadMessages()
    },
    
    onRefresh() {
      this.refreshing = true
      this.loadMessages(true)
    },
    
    getMessageIcon(type) {
      const map = {
        approval: '✅',
        interview: '📋',
        system: '📢'
      }
      return map[type] || '💬'
    },
    
    formatTime(time) {
      const date = new Date(time)
      const now = new Date()
      const diff = now - date
      
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
      
      return `${date.getMonth() + 1}-${date.getDate()}`
    },
    
    async viewMessage(msg) {
      // 标记为已读
      if (!msg.isRead) {
        try {
          await markAsRead(msg.id)
          msg.isRead = true
          this.unreadCount--
          
          // 更新store
          const userStore = useUserStore()
          userStore.fetchUnreadCount()
        } catch (error) {
          console.error('标记已读失败:', error)
        }
      }
      
      // 显示详情
      uni.showModal({
        title: msg.title,
        content: msg.content,
        showCancel: false
      })
    },
    
    async handleMarkAllRead() {
      try {
        await markAllAsRead()
        
        this.messages.forEach(m => {
          m.isRead = true
        })
        this.unreadCount = 0
        
        // 更新store
        const userStore = useUserStore()
        userStore.fetchUnreadCount()
        
        uni.showToast({
          title: '已全部标为已读',
          icon: 'success'
        })
      } catch (error) {
        console.error('标记全部已读失败:', error)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.messages-page {
  min-height: 100vh;
  background: #f5f7fa;
  display: flex;
  flex-direction: column;
}

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 30rpx;
  background: #fff;
  font-size: 26rpx;
  color: #666;
  
  .btn-read-all {
    background: #409eff;
    color: #fff;
    border: none;
  }
}

.message-list {
  flex: 1;
}

.message-item {
  display: flex;
  align-items: flex-start;
  padding: 30rpx;
  background: #fff;
  margin-bottom: 2rpx;
  position: relative;
  
  &.unread {
    background: #f0f9ff;
  }
  
  .message-icon {
    width: 80rpx;
    height: 80rpx;
    border-radius: 50%;
    background: #ecf5ff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 40rpx;
    margin-right: 20rpx;
    flex-shrink: 0;
  }
  
  .message-content {
    flex: 1;
    min-width: 0;
    
    .message-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12rpx;
      
      .message-title {
        font-size: 30rpx;
        font-weight: bold;
        color: #333;
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      
      .message-time {
        font-size: 24rpx;
        color: #999;
        margin-left: 20rpx;
        flex-shrink: 0;
      }
    }
    
    .message-text {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      font-size: 26rpx;
      color: #666;
      line-height: 1.6;
    }
  }
  
  .message-badge {
    position: absolute;
    top: 30rpx;
    right: 30rpx;
    width: 16rpx;
    height: 16rpx;
    background: #f56c6c;
    border-radius: 50%;
  }
}

.load-more {
  text-align: center;
  padding: 30rpx 0;
  color: #999;
  font-size: 26rpx;
}

.empty-state {
  text-align: center;
  padding: 200rpx 0;
  
  .empty-icon {
    display: block;
    font-size: 120rpx;
    margin-bottom: 30rpx;
  }
  
  .empty-text {
    color: #999;
    font-size: 28rpx;
  }
}
</style>





