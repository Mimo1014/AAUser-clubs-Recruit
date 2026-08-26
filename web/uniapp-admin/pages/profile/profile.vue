<template>
  <view class="profile-page">
    <view class="header">
      <view class="avatar">👤</view>
      <text class="username">{{ adminInfo.username }}</text>
      <text class="role">{{ getRoleText(adminInfo.role) }}</text>
    </view>

    <view class="menu-list">
      <view class="menu-item" @click="changePassword">
        <text class="menu-icon">🔒</text>
        <text class="menu-text">修改密码</text>
        <text class="menu-arrow">→</text>
      </view>

      <view class="menu-item" @click="handleLogout">
        <text class="menu-icon">🚪</text>
        <text class="menu-text">退出登录</text>
        <text class="menu-arrow">→</text>
      </view>
    </view>
  </view>
</template>

<script>
import { useAdminStore } from '@/store/admin'

export default {
  computed: {
    adminInfo() {
      const adminStore = useAdminStore()
      return adminStore.admin || {}
    }
  },
  methods: {
    getRoleText(role) {
      const roleMap = {
        admin: '管理员',
        superAdmin: '超级管理员'
      }
      return roleMap[role] || role
    },

    changePassword() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none'
      })
    },

    handleLogout() {
      uni.showModal({
        title: '退出登录',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            const adminStore = useAdminStore()
            adminStore.logout()
          }
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background-color: #f5f5f5;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 30rpx;
  text-align: center;
  color: #ffffff;

  .avatar {
    width: 120rpx;
    height: 120rpx;
    background-color: rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 60rpx;
    margin: 0 auto 20rpx;
  }

  .username {
    font-size: 36rpx;
    font-weight: bold;
    display: block;
    margin-bottom: 12rpx;
  }

  .role {
    font-size: 26rpx;
    opacity: 0.9;
    display: block;
  }
}

.menu-list {
  margin: 20rpx;

  .menu-item {
    background-color: #ffffff;
    padding: 32rpx 24rpx;
    margin-bottom: 20rpx;
    border-radius: 16rpx;
    display: flex;
    align-items: center;

    .menu-icon {
      font-size: 40rpx;
      margin-right: 20rpx;
    }

    .menu-text {
      flex: 1;
      font-size: 28rpx;
      color: #303133;
    }

    .menu-arrow {
      font-size: 32rpx;
      color: #c0c4cc;
    }
  }
}
</style>



