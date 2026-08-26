<template>
  <view class="login-page">
    <view class="login-header">
      <view class="logo-container">
        <image class="logo" src="/static/logo.png" mode="aspectFit"></image>
      </view>
      <text class="title">社团报名系统</text>
      <text class="subtitle">百团大战，精彩由你</text>
    </view>

    <view class="login-form">
      <view class="form-item">
        <view class="form-label">
          <text class="icon">👤</text>
          <text>用户名</text>
        </view>
        <input 
          class="form-input" 
          v-model="formData.username" 
          placeholder="请输入用户名"
          placeholder-class="input-placeholder"
        />
      </view>

      <view class="form-item">
        <view class="form-label">
          <text class="icon">🔒</text>
          <text>密码</text>
        </view>
        <input 
          class="form-input" 
          v-model="formData.password" 
          type="password"
          placeholder="请输入密码"
          placeholder-class="input-placeholder"
        />
      </view>

      <button 
        class="btn-login" 
        :loading="loading"
        @click="handleLogin"
      >
        登录
      </button>

      <view class="form-footer">
        <text>还没有账号？</text>
        <text class="link" @click="goRegister">立即注册</text>
      </view>
    </view>
  </view>
</template>

<script>
import { useUserStore } from '@/store/user'

export default {
  data() {
    return {
      formData: {
        username: '',
        password: ''
      },
      loading: false
    }
  },
  
  methods: {
    async handleLogin() {
      if (!this.formData.username) {
        uni.showToast({
          title: '请输入用户名',
          icon: 'none'
        })
        return
      }
      
      if (!this.formData.password) {
        uni.showToast({
          title: '请输入密码',
          icon: 'none'
        })
        return
      }
      
      this.loading = true
      
      try {
        const userStore = useUserStore()
        await userStore.login(this.formData)
        
        uni.showToast({
          title: '登录成功',
          icon: 'success'
        })
        
        // 跳转到首页
        setTimeout(() => {
          uni.switchTab({
            url: '/pages/index/index'
          })
        }, 1000)
      } catch (error) {
        console.error('登录失败:', error)
      } finally {
        this.loading = false
      }
    },
    
    goRegister() {
      uni.navigateTo({
        url: '/pages/register/register'
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 100rpx 60rpx;
}

.login-header {
  text-align: center;
  margin-bottom: 80rpx;
  
  .logo-container {
    margin-bottom: 40rpx;
    
    .logo {
      width: 160rpx;
      height: 160rpx;
    }
  }
  
  .title {
    display: block;
    font-size: 48rpx;
    font-weight: bold;
    color: #fff;
    margin-bottom: 20rpx;
  }
  
  .subtitle {
    display: block;
    font-size: 28rpx;
    color: rgba(255, 255, 255, 0.8);
  }
}

.login-form {
  background: #fff;
  border-radius: 24rpx;
  padding: 60rpx 40rpx;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.2);
  
  .form-item {
    margin-bottom: 40rpx;
    
    .form-label {
      display: flex;
      align-items: center;
      margin-bottom: 16rpx;
      font-size: 28rpx;
      color: #333;
      
      .icon {
        margin-right: 8rpx;
        font-size: 32rpx;
      }
    }
    
    .form-input {
      width: 100%;
      height: 88rpx;
      padding: 0 24rpx;
      border: 2rpx solid #e4e7ed;
      border-radius: 12rpx;
      font-size: 28rpx;
      
      &:focus {
        border-color: #409eff;
      }
    }
    
    .input-placeholder {
      color: #c0c4cc;
    }
  }
  
  .btn-login {
    width: 100%;
    height: 88rpx;
    line-height: 88rpx;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
    border-radius: 12rpx;
    font-size: 32rpx;
    font-weight: bold;
    border: none;
    margin-top: 20rpx;
  }
  
  .form-footer {
    text-align: center;
    margin-top: 40rpx;
    font-size: 28rpx;
    color: #666;
    
    .link {
      color: #409eff;
      margin-left: 8rpx;
    }
  }
}
</style>





