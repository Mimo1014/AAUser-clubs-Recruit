<template>
  <view class="profile-page">
    <scroll-view scroll-y class="page-scroll">
      <!-- 用户信息卡片 -->
      <view class="user-card">
        <image 
          class="user-avatar" 
          :src="(userStore.user && userStore.user.avatarUrl) || '/static/default-avatar.png'" 
          mode="aspectFill"
        ></image>
        <text class="user-name">{{ (userStore.user && userStore.user.realName) || (userStore.user && userStore.user.username) || '未登录' }}</text>
        <text class="user-id">学号：{{ (userStore.user && userStore.user.studentId) || '未设置' }}</text>
      </view>

      <!-- 菜单列表 -->
      <view class="menu-section">
        <view class="menu-item" @click="goToProfileEdit">
          <view class="menu-left">
            <text class="menu-icon">👤</text>
            <text class="menu-title">编辑资料</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>

        <view class="menu-item" @click="showChangePassword">
          <view class="menu-left">
            <text class="menu-icon">🔒</text>
            <text class="menu-title">修改密码</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <view class="menu-section">
        <view class="menu-item" @click="showAbout">
          <view class="menu-left">
            <text class="menu-icon">ℹ️</text>
            <text class="menu-title">关于我们</text>
          </view>
          <text class="menu-arrow">›</text>
        </view>
      </view>

      <!-- 退出登录 -->
      <button class="btn-logout" @click="handleLogout">退出登录</button>
    </scroll-view>
  </view>
</template>

<script>
import { useUserStore } from '@/store/user'

export default {
  data() {
    return {
      userStore: null
    }
  },
  
  onLoad() {
    this.userStore = useUserStore()
  },
  
  methods: {
    goToProfileEdit() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none'
      })
    },
    
    showChangePassword() {
      uni.showToast({
        title: '功能开发中',
        icon: 'none'
      })
    },
    
    showAbout() {
      uni.showModal({
        title: '关于我们',
        content: '社团报名系统\n版本：1.0.0\n\n为校园社团招新提供便捷的在线管理平台',
        showCancel: false
      })
    },
    
    handleLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            this.userStore.logout()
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
  background: #f5f7fa;
}

.page-scroll {
  height: 100vh;
}

.user-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60rpx 30rpx;
  text-align: center;
  
  .user-avatar {
    width: 160rpx;
    height: 160rpx;
    border-radius: 50%;
    border: 6rpx solid rgba(255, 255, 255, 0.3);
    margin-bottom: 30rpx;
  }
  
  .user-name {
    display: block;
    font-size: 36rpx;
    font-weight: bold;
    color: #fff;
    margin-bottom: 12rpx;
  }
  
  .user-id {
    display: block;
    font-size: 26rpx;
    color: rgba(255, 255, 255, 0.8);
  }
}

.menu-section {
  background: #fff;
  margin: 20rpx 30rpx;
  border-radius: 16rpx;
  overflow: hidden;
}

.menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
  
  &:last-child {
    border-bottom: none;
  }
  
  .menu-left {
    display: flex;
    align-items: center;
    
    .menu-icon {
      font-size: 36rpx;
      margin-right: 20rpx;
    }
    
    .menu-title {
      font-size: 30rpx;
      color: #333;
    }
  }
  
  .menu-arrow {
    font-size: 48rpx;
    color: #c0c4cc;
    font-weight: 300;
  }
}

.btn-logout {
  width: calc(100% - 60rpx);
  height: 88rpx;
  line-height: 88rpx;
  background: #fff;
  color: #f56c6c;
  border-radius: 16rpx;
  font-size: 30rpx;
  border: none;
  margin: 40rpx 30rpx;
}
</style>





