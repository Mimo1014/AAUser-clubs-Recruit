<template>
  <view class="login-page">
    <view class="login-container">
      <view class="login-header">
        <text class="logo-icon">🎓</text>
        <text class="title">管理员登录</text>
        <text class="subtitle">社团报名管理系统</text>
      </view>

      <view class="login-form">
        <view class="form-item">
          <view class="input-wrapper">
            <text class="input-icon">👤</text>
            <input
              class="input"
              v-model="loginForm.username"
              placeholder="请输入用户名"
              placeholder-class="input-placeholder"
            />
          </view>
        </view>

        <view class="form-item">
          <view class="input-wrapper">
            <text class="input-icon">🔒</text>
            <input
              class="input"
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              placeholder-class="input-placeholder"
            />
          </view>
        </view>

        <button class="login-btn" @click="handleLogin" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </view>

      <view class="tips">
        <text class="tip-text">默认管理员账号：admin / admin123</text>
      </view>
    </view>
  </view>
</template>

<script>
import { useAdminStore } from '@/store/admin'

export default {
  data() {
    return {
      loginForm: {
        username: '',
        password: ''
      },
      loading: false
    }
  },
  methods: {
    async handleLogin() {
      if (!this.loginForm.username) {
        uni.showToast({
          title: '请输入用户名',
          icon: 'none'
        })
        return
      }

      if (!this.loginForm.password) {
        uni.showToast({
          title: '请输入密码',
          icon: 'none'
        })
        return
      }

      this.loading = true

      try {
        const adminStore = useAdminStore()
        await adminStore.login(this.loginForm)

        uni.showToast({
          title: '登录成功',
          icon: 'success'
        })

        setTimeout(() => {
          uni.switchTab({
            url: '/pages/dashboard/dashboard'
          })
        }, 1000)
      } catch (error) {
        console.error('登录失败:', error)
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40rpx;
}

.login-container {
  width: 100%;
  max-width: 600rpx;
  background-color: #ffffff;
  border-radius: 32rpx;
  padding: 60rpx 40rpx;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.3);
}

.login-header {
  text-align: center;
  margin-bottom: 60rpx;

  .logo-icon {
    font-size: 120rpx;
    display: block;
    margin-bottom: 20rpx;
  }

  .title {
    font-size: 48rpx;
    font-weight: bold;
    color: #303133;
    display: block;
    margin-bottom: 12rpx;
  }

  .subtitle {
    font-size: 28rpx;
    color: #909399;
    display: block;
  }
}

.login-form {
  .form-item {
    margin-bottom: 32rpx;
  }

  .input-wrapper {
    display: flex;
    align-items: center;
    background-color: #f5f7fa;
    border-radius: 16rpx;
    padding: 0 24rpx;
    border: 2rpx solid #e4e7ed;
    transition: all 0.3s;

    &:focus-within {
      border-color: #667eea;
      background-color: #ffffff;
    }
  }

  .input-icon {
    font-size: 36rpx;
    margin-right: 16rpx;
  }

  .input {
    flex: 1;
    height: 88rpx;
    font-size: 28rpx;
    color: #303133;
  }

  .input-placeholder {
    color: #c0c4cc;
  }

  .login-btn {
    width: 100%;
    height: 88rpx;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #ffffff;
    border-radius: 16rpx;
    font-size: 32rpx;
    font-weight: bold;
    border: none;
    margin-top: 40rpx;
    box-shadow: 0 8rpx 24rpx rgba(102, 126, 234, 0.4);

    &:active {
      opacity: 0.8;
    }

    &[disabled] {
      opacity: 0.6;
    }
  }
}

.tips {
  margin-top: 40rpx;
  text-align: center;

  .tip-text {
    font-size: 24rpx;
    color: #909399;
  }
}
</style>



