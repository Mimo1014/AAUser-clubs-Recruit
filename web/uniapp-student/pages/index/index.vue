<template>
  <view class="clubs-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input">
        <text class="search-icon">🔍</text>
        <input 
          v-model="keyword" 
          placeholder="搜索社团名称"
          @confirm="loadClubs"
        />
      </view>
      <button class="search-btn" @click="loadClubs">搜索</button>
    </view>

    <!-- 社团列表 -->
    <scroll-view 
      class="club-list" 
      scroll-y 
      @scrolltolower="loadMore"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view 
        class="club-card" 
        v-for="club in clubs" 
        :key="club.id"
        @click="goToDetail(club.id)"
      >
        <!-- 横幅图 -->
        <view class="club-banner">
          <image 
            :src="club.bannerImage || '/static/default-banner.jpg'" 
            mode="aspectFill"
          ></image>
        </view>
        
        <!-- 内容 -->
        <view class="club-content">
          <!-- Logo -->
          <view class="club-logo">
            <image 
              :src="club.logo || '/static/default-logo.png'" 
              mode="aspectFill"
            ></image>
          </view>
          
          <view class="club-info">
            <text class="club-name">{{ club.name }}</text>
            <text class="club-desc">{{ club.description }}</text>
            <view class="club-footer">
              <text class="tag">{{ (club.departments && club.departments.length) || 0 }} 个部门</text>
              <text class="link-text">了解详情 →</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 加载状态 -->
      <view class="load-more" v-if="loading">
        <text>加载中...</text>
      </view>
      
      <view class="load-more" v-if="noMore && clubs.length > 0">
        <text>没有更多了</text>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="!loading && clubs.length === 0">
        <text class="empty-icon">📚</text>
        <text class="empty-text">暂无社团</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getClubList } from '@/api/club'
import { useUserStore } from '@/store/user'

export default {
  data() {
    return {
      keyword: '',
      clubs: [],
      currentPage: 1,
      pageSize: 10,
      loading: false,
      refreshing: false,
      noMore: false
    }
  },
  
  onLoad() {
    this.loadClubs()
  },
  
  onShow() {
    // 每次显示时刷新未读消息数
    const userStore = useUserStore()
    if (userStore.isLoggedIn) {
      userStore.fetchUnreadCount()
    }
  },
  
  methods: {
    async loadClubs(refresh = false) {
      if (this.loading) return
      
      if (refresh) {
        this.currentPage = 1
        this.clubs = []
        this.noMore = false
      }
      
      this.loading = true
      
      try {
        const res = await getClubList({
          page: this.currentPage,
          limit: this.pageSize,
          keyword: this.keyword,
          status: 'active'
        })
        
        if (refresh) {
          this.clubs = res.data.clubs
        } else {
          this.clubs = [...this.clubs, ...res.data.clubs]
        }
        
        // 判断是否还有更多
        if (res.data.clubs.length < this.pageSize) {
          this.noMore = true
        }
      } catch (error) {
        console.error('加载社团列表失败:', error)
      } finally {
        this.loading = false
        this.refreshing = false
      }
    },
    
    loadMore() {
      if (this.loading || this.noMore) return
      this.currentPage++
      this.loadClubs()
    },
    
    onRefresh() {
      this.refreshing = true
      this.loadClubs(true)
    },
    
    goToDetail(id) {
      uni.navigateTo({
        url: `/pages/club-detail/club-detail?id=${id}`
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.clubs-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f5f7fa;
}

.search-bar {
  display: flex;
  align-items: center;
  padding: 20rpx 30rpx;
  background: #fff;
  
  .search-input {
    flex: 1;
    display: flex;
    align-items: center;
    height: 70rpx;
    padding: 0 24rpx;
    background: #f5f7fa;
    border-radius: 35rpx;
    margin-right: 20rpx;
    
    .search-icon {
      margin-right: 16rpx;
      font-size: 32rpx;
    }
    
    input {
      flex: 1;
      font-size: 28rpx;
    }
  }
  
  .search-btn {
    padding: 0 32rpx;
    height: 70rpx;
    line-height: 70rpx;
    background: #409eff;
    color: #fff;
    border-radius: 35rpx;
    font-size: 28rpx;
    border: none;
  }
}

.club-list {
  flex: 1;
  padding: 20rpx 30rpx;
}

.club-card {
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  margin-bottom: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.club-banner {
  width: 100%;
  height: 300rpx;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  
  image {
    width: 100%;
    height: 100%;
  }
}

.club-content {
  padding: 20rpx;
  position: relative;
}

.club-logo {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  overflow: hidden;
  border: 6rpx solid #fff;
  background: #fff;
  margin-top: -80rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.1);
  
  image {
    width: 100%;
    height: 100%;
  }
}

.club-info {
  .club-name {
    display: block;
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 16rpx;
  }
  
  .club-desc {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    font-size: 28rpx;
    color: #666;
    line-height: 1.6;
    margin-bottom: 20rpx;
    min-height: 90rpx;
  }
  
  .club-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 20rpx;
    border-top: 1rpx solid #f0f0f0;
    
    .tag {
      font-size: 24rpx;
      color: #409eff;
      background: #ecf5ff;
      padding: 8rpx 16rpx;
      border-radius: 6rpx;
    }
    
    .link-text {
      font-size: 26rpx;
      color: #409eff;
    }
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





