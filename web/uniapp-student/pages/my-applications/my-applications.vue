<template>
  <view class="my-applications-page">
    <scroll-view 
      scroll-y 
      class="page-scroll"
      @scrolltolower="loadMore"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view 
        class="app-card" 
        v-for="app in applications" 
        :key="app.id"
        @click="viewDetail(app)"
      >
        <view class="app-header">
          <view class="club-info">
            <image 
              class="club-logo" 
              :src="(app.club && app.club.logo) || '/static/default-logo.png'" 
              mode="aspectFill"
            ></image>
            <view class="club-name">
              <text>{{ app.club && app.club.name }}</text>
              <text class="dept-name">{{ app.departmentName }}</text>
            </view>
          </view>
          <view :class="['status-tag', 'status-' + app.status]">
            {{ getStatusText(app.status) }}
          </view>
        </view>

        <view class="app-body">
          <view class="info-row">
            <text class="label">申请类型：</text>
            <text :class="['value', app.type === 'member' ? 'text-success' : 'text-warning']">
              {{ app.type === 'member' ? '社员' : '干事' }}
            </text>
          </view>
          <view class="info-row">
            <text class="label">申请时间：</text>
            <text class="value">{{ formatTime(app.createTime) }}</text>
          </view>
          <view class="info-row" v-if="app.reviewNote">
            <text class="label">审核备注：</text>
            <text class="value">{{ app.reviewNote }}</text>
          </view>
        </view>

        <view class="app-footer">
          <text class="link-text">查看详情 →</text>
        </view>
      </view>

      <!-- 加载状态 -->
      <view class="load-more" v-if="loading">
        <text>加载中...</text>
      </view>
      
      <view class="load-more" v-if="noMore && applications.length > 0">
        <text>没有更多了</text>
      </view>

      <!-- 空状态 -->
      <view class="empty-state" v-if="!loading && applications.length === 0">
        <text class="empty-icon">📋</text>
        <text class="empty-text">还没有申请记录</text>
        <button class="btn-goto" @click="goToClubs">去申请社团</button>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getMyApplications } from '@/api/application'

export default {
  data() {
    return {
      applications: [],
      currentPage: 1,
      pageSize: 20,
      loading: false,
      refreshing: false,
      noMore: false
    }
  },
  
  onShow() {
    // 每次显示时刷新列表
    this.onRefresh()
  },
  
  methods: {
    async loadApplications(refresh = false) {
      if (this.loading) return
      
      if (refresh) {
        this.currentPage = 1
        this.applications = []
        this.noMore = false
      }
      
      this.loading = true
      
      try {
        const res = await getMyApplications({
          page: this.currentPage,
          limit: this.pageSize
        })
        
        if (refresh) {
          this.applications = res.data.applications
        } else {
          this.applications = [...this.applications, ...res.data.applications]
        }
        
        if (res.data.applications.length < this.pageSize) {
          this.noMore = true
        }
      } catch (error) {
        console.error('加载申请列表失败:', error)
      } finally {
        this.loading = false
        this.refreshing = false
      }
    },
    
    loadMore() {
      if (this.loading || this.noMore) return
      this.currentPage++
      this.loadApplications()
    },
    
    onRefresh() {
      this.refreshing = true
      this.loadApplications(true)
    },
    
    getStatusText(status) {
      const map = {
        pending: '待审核',
        approved: '已通过',
        rejected: '已拒绝',
        interview: '面试通知'
      }
      return map[status] || status
    },
    
    formatTime(time) {
      const date = new Date(time)
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    },
    
    viewDetail(app) {
      // 显示详情弹窗或跳转到详情页
      uni.showModal({
        title: '申请详情',
        content: `社团：${app.club && app.club.name}\n部门：${app.departmentName}\n类型：${app.type === 'member' ? '社员' : '干事'}\n状态：${this.getStatusText(app.status)}${app.reviewNote ? '\n备注：' + app.reviewNote : ''}`,
        showCancel: false
      })
    },
    
    goToClubs() {
      uni.switchTab({
        url: '/pages/index/index'
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.my-applications-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.page-scroll {
  height: 100vh;
  padding: 20rpx 30rpx;
}

.app-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24rpx;
  padding-bottom: 24rpx;
  border-bottom: 1rpx solid #f0f0f0;
  
  .club-info {
    display: flex;
    align-items: center;
    flex: 1;
    
    .club-logo {
      width: 80rpx;
      height: 80rpx;
      border-radius: 50%;
      margin-right: 20rpx;
    }
    
    .club-name {
      flex: 1;
      
      text {
        display: block;
        
        &:first-child {
          font-size: 30rpx;
          font-weight: bold;
          color: #333;
          margin-bottom: 8rpx;
        }
      }
      
      .dept-name {
        font-size: 24rpx;
        color: #999;
      }
    }
  }
  
  .status-tag {
    padding: 8rpx 20rpx;
    border-radius: 6rpx;
    font-size: 24rpx;
    
    &.status-pending {
      background: #fdf6ec;
      color: #e6a23c;
    }
    
    &.status-approved {
      background: #f0f9ff;
      color: #67c23a;
    }
    
    &.status-rejected {
      background: #fef0f0;
      color: #f56c6c;
    }
    
    &.status-interview {
      background: #ecf5ff;
      color: #409eff;
    }
  }
}

.app-body {
  margin-bottom: 20rpx;
  
  .info-row {
    display: flex;
    margin-bottom: 16rpx;
    font-size: 26rpx;
    
    &:last-child {
      margin-bottom: 0;
    }
    
    .label {
      color: #999;
      min-width: 160rpx;
    }
    
    .value {
      flex: 1;
      color: #333;
      
      &.text-success {
        color: #67c23a;
      }
      
      &.text-warning {
        color: #e6a23c;
      }
    }
  }
}

.app-footer {
  text-align: right;
  padding-top: 20rpx;
  border-top: 1rpx solid #f0f0f0;
  
  .link-text {
    font-size: 26rpx;
    color: #409eff;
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
    display: block;
    color: #999;
    font-size: 28rpx;
    margin-bottom: 40rpx;
  }
  
  .btn-goto {
    width: 300rpx;
    height: 80rpx;
    line-height: 80rpx;
    background: #409eff;
    color: #fff;
    border-radius: 40rpx;
    font-size: 28rpx;
    border: none;
  }
}
</style>





