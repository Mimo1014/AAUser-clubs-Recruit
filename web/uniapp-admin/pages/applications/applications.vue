<template>
  <view class="applications-page">
    <!-- 筛选栏 -->
    <view class="filter-bar">
      <scroll-view scroll-x class="tabs">
        <view
          class="tab-item"
          :class="{ active: currentStatus === item.value }"
          v-for="item in statusTabs"
          :key="item.value"
          @click="changeStatus(item.value)"
        >
          {{ item.label }}
        </view>
      </scroll-view>
    </view>

    <!-- 申请列表 -->
    <scroll-view
      scroll-y
      class="list-scroll"
      @scrolltolower="loadMore"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
    >
      <view class="application-list">
        <view
          class="app-card"
          v-for="app in applications"
          :key="app.id"
          @click="viewDetail(app)"
        >
          <view class="app-header">
            <view class="student-info">
              <text class="student-name">{{ app.studentName }}</text>
              <text class="club-name">{{ app.clubName }} - {{ app.departmentName }}</text>
            </view>
            <view class="app-type" :class="`type-${app.type}`">
              {{ app.type === 'member' ? '社员' : '干事' }}
            </view>
          </view>

          <view class="app-content">
            <view class="info-row">
              <text class="label">学号：</text>
              <text class="value">{{ app.studentId }}</text>
            </view>
            <view class="info-row">
              <text class="label">联系方式：</text>
              <text class="value">{{ app.phone }}</text>
            </view>
            <view class="info-row">
              <text class="label">申请时间：</text>
              <text class="value">{{ formatTime(app.createTime) }}</text>
            </view>
          </view>

          <view class="app-footer">
            <view class="status-tag" :class="`status-${app.status}`">
              {{ getStatusText(app.status) }}
            </view>
            <view class="actions" v-if="app.status === 'pending'">
              <button class="btn btn-approve" size="mini" @click.stop="handleApprove(app)">
                通过
              </button>
              <button class="btn btn-reject" size="mini" @click.stop="handleReject(app)">
                拒绝
              </button>
            </view>
          </view>
        </view>

        <view v-if="applications.length === 0 && !loading" class="empty">
          <text class="empty-icon">📭</text>
          <text class="empty-text">暂无申请记录</text>
        </view>

        <view v-if="loading" class="loading">
          <text>加载中...</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getApplications, reviewApplication } from '@/api/application'

export default {
  data() {
    return {
      currentStatus: 'all',
      statusTabs: [
        { label: '全部', value: 'all' },
        { label: '待审核', value: 'pending' },
        { label: '已通过', value: 'approved' },
        { label: '已拒绝', value: 'rejected' }
      ],
      applications: [],
      page: 1,
      pageSize: 10,
      total: 0,
      loading: false,
      refreshing: false
    }
  },
  onLoad() {
    this.loadApplications()
  },
  methods: {
    async loadApplications() {
      if (this.loading) return
      
      this.loading = true
      try {
        const params = {
          page: this.page,
          pageSize: this.pageSize
        }
        if (this.currentStatus !== 'all') {
          params.status = this.currentStatus
        }

        const res = await getApplications(params)
        if (res.success) {
          if (this.page === 1) {
            this.applications = res.data.list
          } else {
            this.applications = [...this.applications, ...res.data.list]
          }
          this.total = res.data.total
        }
      } catch (error) {
        console.error('加载申请列表失败:', error)
      } finally {
        this.loading = false
        this.refreshing = false
      }
    },

    changeStatus(status) {
      this.currentStatus = status
      this.page = 1
      this.applications = []
      this.loadApplications()
    },

    onRefresh() {
      this.refreshing = true
      this.page = 1
      this.loadApplications()
    },

    loadMore() {
      if (this.applications.length < this.total) {
        this.page++
        this.loadApplications()
      }
    },

    viewDetail(app) {
      uni.navigateTo({
        url: `/pages/application-detail/application-detail?id=${app.id}`
      })
    },

    handleApprove(app) {
      uni.showModal({
        title: '确认操作',
        content: '确定通过该申请吗？',
        success: async (res) => {
          if (res.confirm) {
            await this.reviewApp(app.id, 'approved')
          }
        }
      })
    },

    handleReject(app) {
      uni.showModal({
        title: '确认操作',
        content: '确定拒绝该申请吗？',
        success: async (res) => {
          if (res.confirm) {
            await this.reviewApp(app.id, 'rejected')
          }
        }
      })
    },

    async reviewApp(id, status) {
      try {
        const res = await reviewApplication(id, { status })
        if (res.success) {
          uni.showToast({
            title: '操作成功',
            icon: 'success'
          })
          this.page = 1
          this.loadApplications()
        }
      } catch (error) {
        console.error('审核失败:', error)
      }
    },

    getStatusText(status) {
      const statusMap = {
        pending: '待审核',
        approved: '已通过',
        rejected: '已拒绝',
        interview: '面试中'
      }
      return statusMap[status] || status
    },

    formatTime(time) {
      const date = new Date(time)
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    }
  }
}
</script>

<style lang="scss" scoped>
.applications-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
}

.filter-bar {
  background-color: #ffffff;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #e4e7ed;

  .tabs {
    white-space: nowrap;
    padding: 0 20rpx;

    .tab-item {
      display: inline-block;
      padding: 12rpx 32rpx;
      margin-right: 20rpx;
      border-radius: 40rpx;
      font-size: 28rpx;
      color: #606266;
      background-color: #f5f7fa;
      transition: all 0.3s;

      &.active {
        background-color: #409eff;
        color: #ffffff;
      }
    }
  }
}

.list-scroll {
  flex: 1;
}

.application-list {
  padding: 20rpx;

  .app-card {
    background-color: #ffffff;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 20rpx;
    box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);

    .app-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 16rpx;

      .student-info {
        flex: 1;

        .student-name {
          font-size: 32rpx;
          font-weight: bold;
          color: #303133;
          display: block;
          margin-bottom: 8rpx;
        }

        .club-name {
          font-size: 26rpx;
          color: #909399;
          display: block;
        }
      }

      .app-type {
        padding: 8rpx 16rpx;
        border-radius: 6rpx;
        font-size: 24rpx;

        &.type-member {
          background-color: #e1f3d8;
          color: #67c23a;
        }

        &.type-officer {
          background-color: #fdf6ec;
          color: #e6a23c;
        }
      }
    }

    .app-content {
      margin-bottom: 16rpx;

      .info-row {
        display: flex;
        margin-bottom: 12rpx;
        font-size: 26rpx;

        .label {
          color: #909399;
          width: 160rpx;
        }

        .value {
          flex: 1;
          color: #606266;
        }
      }
    }

    .app-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 16rpx;
      border-top: 1rpx solid #f0f0f0;

      .status-tag {
        padding: 8rpx 16rpx;
        border-radius: 6rpx;
        font-size: 24rpx;

        &.status-pending {
          background-color: #fdf6ec;
          color: #e6a23c;
        }

        &.status-approved {
          background-color: #e1f3d8;
          color: #67c23a;
        }

        &.status-rejected {
          background-color: #f4f4f5;
          color: #909399;
        }
      }

      .actions {
        display: flex;
        gap: 12rpx;

        .btn {
          padding: 8rpx 24rpx;
          font-size: 24rpx;
          border-radius: 6rpx;
          border: none;

          &.btn-approve {
            background-color: #67c23a;
            color: #ffffff;
          }

          &.btn-reject {
            background-color: #f56c6c;
            color: #ffffff;
          }
        }
      }
    }
  }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 120rpx 0;

    .empty-icon {
      font-size: 120rpx;
      margin-bottom: 20rpx;
    }

    .empty-text {
      font-size: 28rpx;
      color: #909399;
    }
  }

  .loading {
    text-align: center;
    padding: 40rpx 0;
    font-size: 28rpx;
    color: #909399;
  }
}
</style>



