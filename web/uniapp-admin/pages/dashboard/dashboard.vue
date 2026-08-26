<template>
  <view class="dashboard-page">
    <!-- 欢迎区域 -->
    <view class="welcome-section">
      <view class="welcome-text">
        <text class="greeting">你好，{{ adminName }} 👋</text>
        <text class="subtitle">欢迎回到管理后台</text>
      </view>
      <view class="date-info">
        <text>{{ currentDate }}</text>
      </view>
    </view>

    <!-- 数据概览卡片 -->
    <view class="stats-grid">
      <view class="stat-card" v-for="item in stats" :key="item.key">
        <view class="stat-icon" :style="{ backgroundColor: item.color }">
          {{ item.icon }}
        </view>
        <view class="stat-content">
          <text class="stat-label">{{ item.label }}</text>
          <text class="stat-value">{{ item.value }}</text>
          <text class="stat-change" :class="item.trend">
            {{ item.change }}
          </text>
        </view>
      </view>
    </view>

    <!-- 快捷操作 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">快捷操作</text>
      </view>
      <view class="action-grid">
        <view
          class="action-item"
          v-for="action in quickActions"
          :key="action.name"
          @click="handleAction(action)"
        >
          <text class="action-icon">{{ action.icon }}</text>
          <text class="action-name">{{ action.name }}</text>
        </view>
      </view>
    </view>

    <!-- 待处理事项 -->
    <view class="section">
      <view class="section-header">
        <text class="section-title">待处理</text>
        <text class="section-more" @click="goToApplications">查看全部 →</text>
      </view>
      <view class="pending-list">
        <view
          class="pending-item"
          v-for="item in pendingItems"
          :key="item.id"
          @click="viewApplication(item)"
        >
          <view class="pending-info">
            <text class="pending-title">{{ item.studentName }} - {{ item.clubName }}</text>
            <text class="pending-time">{{ item.createTime }}</text>
          </view>
          <view class="pending-badge">
            <text class="badge-text">{{ item.type }}</text>
          </view>
        </view>
        
        <view v-if="pendingItems.length === 0" class="empty">
          <text class="empty-text">暂无待处理事项</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { useAdminStore } from '@/store/admin'
import { getOverview } from '@/api/statistics'
import { getApplications } from '@/api/application'

export default {
  data() {
    return {
      stats: [
        { key: 'total', label: '总申请', value: 0, icon: '📝', color: '#409eff', change: '+12%', trend: 'up' },
        { key: 'pending', label: '待审核', value: 0, icon: '⏳', color: '#e6a23c', change: '8条', trend: 'up' },
        { key: 'passed', label: '已通过', value: 0, icon: '✅', color: '#67c23a', change: '+5%', trend: 'up' },
        { key: 'clubs', label: '社团数', value: 0, icon: '🏢', color: '#909399', change: '12个', trend: 'normal' }
      ],
      quickActions: [
        { name: '审核申请', icon: '✏️', action: 'applications' },
        { name: '社团管理', icon: '🏢', action: 'clubs' },
        { name: '用户管理', icon: '👥', action: 'users' },
        { name: '数据统计', icon: '📊', action: 'statistics' }
      ],
      pendingItems: [],
      currentDate: ''
    }
  },
  computed: {
    adminName() {
      const adminStore = useAdminStore()
      return adminStore.admin?.username || '管理员'
    }
  },
  onLoad() {
    this.initDate()
    this.loadData()
  },
  onPullDownRefresh() {
    this.loadData()
    setTimeout(() => {
      uni.stopPullDownRefresh()
    }, 1000)
  },
  methods: {
    initDate() {
      const now = new Date()
      const days = ['日', '一', '二', '三', '四', '五', '六']
      const month = now.getMonth() + 1
      const date = now.getDate()
      const day = days[now.getDay()]
      this.currentDate = `${month}月${date}日 星期${day}`
    },

    async loadData() {
      try {
        // 加载概览数据
        const overviewRes = await getOverview()
        if (overviewRes.success) {
          this.updateStats(overviewRes.data)
        }

        // 加载待处理申请
        const appsRes = await getApplications({
          status: 'pending',
          page: 1,
          pageSize: 5
        })
        if (appsRes.success) {
          this.pendingItems = appsRes.data.list.map(item => ({
            id: item.id,
            studentName: item.studentName,
            clubName: item.clubName,
            type: item.type === 'member' ? '社员' : '干事',
            createTime: this.formatTime(item.createTime)
          }))
        }
      } catch (error) {
        console.error('加载数据失败:', error)
      }
    },

    updateStats(data) {
      this.stats.forEach(stat => {
        if (data[stat.key] !== undefined) {
          stat.value = data[stat.key]
        }
      })
    },

    formatTime(time) {
      const now = new Date()
      const target = new Date(time)
      const diff = now - target
      const minute = 1000 * 60
      const hour = minute * 60
      const day = hour * 24

      if (diff < minute) {
        return '刚刚'
      } else if (diff < hour) {
        return Math.floor(diff / minute) + '分钟前'
      } else if (diff < day) {
        return Math.floor(diff / hour) + '小时前'
      } else if (diff < day * 7) {
        return Math.floor(diff / day) + '天前'
      } else {
        return target.toLocaleDateString()
      }
    },

    handleAction(action) {
      const routes = {
        applications: '/pages/applications/applications',
        clubs: '/pages/clubs/clubs',
        users: '/pages/users/users',
        statistics: '/pages/statistics/statistics'
      }

      if (routes[action.action]) {
        uni.navigateTo({
          url: routes[action.action]
        })
      }
    },

    goToApplications() {
      uni.switchTab({
        url: '/pages/applications/applications'
      })
    },

    viewApplication(item) {
      uni.navigateTo({
        url: `/pages/application-detail/application-detail?id=${item.id}`
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.dashboard-page {
  min-height: 100vh;
  background-color: #f5f5f5;
  padding-bottom: 20rpx;
}

.welcome-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 30rpx 40rpx;
  color: #ffffff;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;

  .welcome-text {
    .greeting {
      font-size: 40rpx;
      font-weight: bold;
      display: block;
      margin-bottom: 12rpx;
    }

    .subtitle {
      font-size: 26rpx;
      opacity: 0.9;
      display: block;
    }
  }

  .date-info {
    font-size: 24rpx;
    opacity: 0.8;
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
  padding: 20rpx;
  margin-top: -40rpx;
}

.stat-card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  gap: 20rpx;

  .stat-icon {
    width: 80rpx;
    height: 80rpx;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 36rpx;
  }

  .stat-content {
    flex: 1;

    .stat-label {
      font-size: 24rpx;
      color: #909399;
      display: block;
      margin-bottom: 8rpx;
    }

    .stat-value {
      font-size: 36rpx;
      font-weight: bold;
      color: #303133;
      display: block;
      margin-bottom: 4rpx;
    }

    .stat-change {
      font-size: 22rpx;
      
      &.up {
        color: #67c23a;
      }

      &.down {
        color: #f56c6c;
      }

      &.normal {
        color: #909399;
      }
    }
  }
}

.section {
  margin: 20rpx;
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;

  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20rpx;

    .section-title {
      font-size: 32rpx;
      font-weight: bold;
      color: #303133;
    }

    .section-more {
      font-size: 26rpx;
      color: #409eff;
    }
  }
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20rpx;

  .action-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12rpx;
    padding: 20rpx 0;

    .action-icon {
      font-size: 48rpx;
    }

    .action-name {
      font-size: 24rpx;
      color: #606266;
    }
  }
}

.pending-list {
  .pending-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 24rpx 0;
    border-bottom: 1rpx solid #f0f0f0;

    &:last-child {
      border-bottom: none;
    }

    .pending-info {
      flex: 1;

      .pending-title {
        font-size: 28rpx;
        color: #303133;
        display: block;
        margin-bottom: 8rpx;
      }

      .pending-time {
        font-size: 24rpx;
        color: #909399;
        display: block;
      }
    }

    .pending-badge {
      .badge-text {
        background-color: #fdf6ec;
        color: #e6a23c;
        padding: 8rpx 16rpx;
        border-radius: 6rpx;
        font-size: 24rpx;
      }
    }
  }

  .empty {
    padding: 60rpx 0;
    text-align: center;

    .empty-text {
      font-size: 28rpx;
      color: #909399;
    }
  }
}
</style>



