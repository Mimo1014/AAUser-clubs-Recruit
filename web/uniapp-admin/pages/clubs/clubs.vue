<template>
  <view class="clubs-page">
    <view class="header-actions">
      <button class="add-btn" @click="addClub">+ 添加社团</button>
    </view>

    <scroll-view
      scroll-y
      class="club-list"
      @scrolltolower="loadMore"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view class="club-card" v-for="club in clubs" :key="club.id" @click="editClub(club)">
        <view class="club-info">
          <text class="club-name">{{ club.name }}</text>
          <text class="club-desc">{{ club.description }}</text>
        </view>
        <view class="club-status" :class="`status-${club.status}`">
          {{ club.status === 'active' ? '招新中' : '已结束' }}
        </view>
      </view>

      <view v-if="clubs.length === 0" class="empty">
        <text class="empty-text">暂无社团</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getClubs } from '@/api/club'

export default {
  data() {
    return {
      clubs: [],
      refreshing: false
    }
  },
  onLoad() {
    this.loadClubs()
  },
  methods: {
    async loadClubs() {
      try {
        const res = await getClubs()
        if (res.success) {
          this.clubs = res.data.list || res.data
        }
      } catch (error) {
        console.error('加载社团失败:', error)
      } finally {
        this.refreshing = false
      }
    },

    onRefresh() {
      this.refreshing = true
      this.loadClubs()
    },

    loadMore() {
      // 分页加载逻辑
    },

    addClub() {
      uni.navigateTo({
        url: '/pages/club-form/club-form'
      })
    },

    editClub(club) {
      uni.navigateTo({
        url: `/pages/club-form/club-form?id=${club.id}`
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
  background-color: #f5f5f5;
}

.header-actions {
  padding: 20rpx;
  background-color: #ffffff;

  .add-btn {
    width: 100%;
    background-color: #409eff;
    color: #ffffff;
    border-radius: 8rpx;
  }
}

.club-list {
  flex: 1;
  padding: 20rpx;

  .club-card {
    background-color: #ffffff;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 20rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;

    .club-info {
      flex: 1;

      .club-name {
        font-size: 32rpx;
        font-weight: bold;
        color: #303133;
        display: block;
        margin-bottom: 8rpx;
      }

      .club-desc {
        font-size: 26rpx;
        color: #909399;
        display: block;
      }
    }

    .club-status {
      padding: 8rpx 16rpx;
      border-radius: 6rpx;
      font-size: 24rpx;

      &.status-active {
        background-color: #e1f3d8;
        color: #67c23a;
      }

      &.status-inactive {
        background-color: #f4f4f5;
        color: #909399;
      }
    }
  }

  .empty {
    text-align: center;
    padding: 120rpx 0;
    color: #909399;
  }
}
</style>



