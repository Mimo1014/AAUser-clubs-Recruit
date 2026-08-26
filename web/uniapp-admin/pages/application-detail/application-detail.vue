<template>
  <view class="detail-page">
    <scroll-view scroll-y class="detail-scroll">
      <!-- 学生信息卡片 -->
      <view class="card">
        <view class="card-title">学生信息</view>
        <view class="info-list">
          <view class="info-item">
            <text class="label">姓名</text>
            <text class="value">{{ application.studentName }}</text>
          </view>
          <view class="info-item">
            <text class="label">学号</text>
            <text class="value">{{ application.studentId }}</text>
          </view>
          <view class="info-item">
            <text class="label">联系方式</text>
            <text class="value">{{ application.phone }}</text>
          </view>
          <view class="info-item">
            <text class="label">邮箱</text>
            <text class="value">{{ application.email }}</text>
          </view>
        </view>
      </view>

      <!-- 申请信息卡片 -->
      <view class="card">
        <view class="card-title">申请信息</view>
        <view class="info-list">
          <view class="info-item">
            <text class="label">社团</text>
            <text class="value">{{ application.clubName }}</text>
          </view>
          <view class="info-item">
            <text class="label">部门</text>
            <text class="value">{{ application.departmentName }}</text>
          </view>
          <view class="info-item">
            <text class="label">申请类型</text>
            <text class="value">{{ application.type === 'member' ? '社员' : '干事' }}</text>
          </view>
          <view class="info-item">
            <text class="label">申请时间</text>
            <text class="value">{{ application.createTime }}</text>
          </view>
          <view class="info-item full">
            <text class="label">申请理由</text>
            <text class="value reason">{{ application.reason || '无' }}</text>
          </view>
        </view>
      </view>

      <!-- 状态信息 -->
      <view class="card">
        <view class="card-title">审核状态</view>
        <view class="status-content">
          <view class="status-tag" :class="`status-${application.status}`">
            {{ getStatusText(application.status) }}
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作栏 -->
    <view class="action-bar" v-if="application.status === 'pending'">
      <button class="action-btn btn-reject" @click="handleReject">拒绝</button>
      <button class="action-btn btn-interview" @click="handleInterview">面试</button>
      <button class="action-btn btn-approve" @click="handleApprove">通过</button>
    </view>
  </view>
</template>

<script>
import { getApplicationDetail, reviewApplication } from '@/api/application'

export default {
  data() {
    return {
      applicationId: '',
      application: {}
    }
  },
  onLoad(options) {
    this.applicationId = options.id
    this.loadDetail()
  },
  methods: {
    async loadDetail() {
      try {
        const res = await getApplicationDetail(this.applicationId)
        if (res.success) {
          this.application = res.data
        }
      } catch (error) {
        console.error('加载详情失败:', error)
      }
    },

    handleApprove() {
      uni.showModal({
        title: '确认操作',
        content: '确定通过该申请吗？',
        success: async (res) => {
          if (res.confirm) {
            await this.review('approved')
          }
        }
      })
    },

    handleReject() {
      uni.showModal({
        title: '确认操作',
        content: '确定拒绝该申请吗？',
        success: async (res) => {
          if (res.confirm) {
            await this.review('rejected')
          }
        }
      })
    },

    handleInterview() {
      uni.showModal({
        title: '确认操作',
        content: '确定安排面试吗？',
        success: async (res) => {
          if (res.confirm) {
            await this.review('interview')
          }
        }
      })
    },

    async review(status) {
      try {
        const res = await reviewApplication(this.applicationId, { status })
        if (res.success) {
          uni.showToast({
            title: '操作成功',
            icon: 'success'
          })
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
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
    }
  }
}
</script>

<style lang="scss" scoped>
.detail-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
}

.detail-scroll {
  flex: 1;
  padding: 20rpx 20rpx 120rpx;
}

.card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;

  .card-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #303133;
    margin-bottom: 24rpx;
  }

  .info-list {
    .info-item {
      display: flex;
      margin-bottom: 20rpx;

      &.full {
        flex-direction: column;
      }

      &:last-child {
        margin-bottom: 0;
      }

      .label {
        width: 160rpx;
        font-size: 28rpx;
        color: #909399;
      }

      .value {
        flex: 1;
        font-size: 28rpx;
        color: #303133;

        &.reason {
          margin-top: 12rpx;
          line-height: 1.6;
        }
      }
    }
  }

  .status-content {
    text-align: center;
    padding: 20rpx 0;

    .status-tag {
      display: inline-block;
      padding: 16rpx 48rpx;
      border-radius: 8rpx;
      font-size: 28rpx;
      font-weight: bold;

      &.status-pending {
        background-color: #fdf6ec;
        color: #e6a23c;
      }

      &.status-approved {
        background-color: #e1f3d8;
        color: #67c23a;
      }

      &.status-rejected {
        background-color: #fef0f0;
        color: #f56c6c;
      }

      &.status-interview {
        background-color: #f0f9ff;
        color: #409eff;
      }
    }
  }
}

.action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: #ffffff;
  padding: 20rpx;
  border-top: 1rpx solid #e4e7ed;
  display: flex;
  gap: 20rpx;
  box-shadow: 0 -4rpx 12rpx rgba(0, 0, 0, 0.05);

  .action-btn {
    flex: 1;
    height: 80rpx;
    border-radius: 12rpx;
    border: none;
    font-size: 28rpx;
    font-weight: bold;

    &.btn-reject {
      background-color: #f56c6c;
      color: #ffffff;
    }

    &.btn-interview {
      background-color: #409eff;
      color: #ffffff;
    }

    &.btn-approve {
      background-color: #67c23a;
      color: #ffffff;
    }
  }
}
</style>



