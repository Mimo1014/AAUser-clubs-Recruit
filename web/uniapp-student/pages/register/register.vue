<template>
  <view class="register-page">
    <view class="page-content">
      <view class="form-section">
        <view class="form-item">
          <text class="form-label">用户名</text>
          <input 
            class="form-input" 
            v-model="formData.username" 
            placeholder="3-50个字符"
            maxlength="50"
          />
        </view>

        <view class="form-item">
          <text class="form-label">密码</text>
          <input 
            class="form-input" 
            v-model="formData.password" 
            type="password"
            placeholder="至少6个字符"
          />
        </view>

        <view class="form-item">
          <text class="form-label">确认密码</text>
          <input 
            class="form-input" 
            v-model="formData.confirmPassword" 
            type="password"
            placeholder="再次输入密码"
          />
        </view>

        <view class="form-item">
          <text class="form-label">真实姓名</text>
          <input 
            class="form-input" 
            v-model="formData.realName" 
            placeholder="请输入真实姓名"
          />
        </view>

        <view class="form-item">
          <text class="form-label">学号</text>
          <input 
            class="form-input" 
            v-model="formData.studentId" 
            placeholder="请输入学号"
          />
        </view>

        <view class="form-item">
          <text class="form-label">手机号</text>
          <input 
            class="form-input" 
            v-model="formData.phone" 
            type="number"
            maxlength="11"
            placeholder="请输入手机号"
          />
        </view>

        <view class="form-item">
          <text class="form-label">邮箱</text>
          <input 
            class="form-input" 
            v-model="formData.email" 
            placeholder="请输入邮箱（选填）"
          />
        </view>

        <view class="form-item">
          <text class="form-label">专业</text>
          <input 
            class="form-input" 
            v-model="formData.major" 
            placeholder="请输入专业（选填）"
          />
        </view>

        <view class="form-item">
          <text class="form-label">年级</text>
          <picker 
            mode="selector" 
            :range="gradeList" 
            @change="onGradeChange"
          >
            <view class="picker-input">
              {{ formData.grade || '请选择年级' }}
            </view>
          </picker>
        </view>
      </view>

      <button 
        class="btn-register" 
        :loading="loading"
        @click="handleRegister"
      >
        注册
      </button>

      <view class="form-footer">
        <text>已有账号？</text>
        <text class="link" @click="goLogin">立即登录</text>
      </view>
    </view>
  </view>
</template>

<script>
import { register } from '@/api/auth'

export default {
  data() {
    return {
      formData: {
        username: '',
        password: '',
        confirmPassword: '',
        realName: '',
        studentId: '',
        phone: '',
        email: '',
        major: '',
        grade: ''
      },
      gradeList: ['2024级', '2023级', '2022级', '2021级'],
      loading: false
    }
  },
  
  methods: {
    onGradeChange(e) {
      this.formData.grade = this.gradeList[e.detail.value]
    },
    
    async handleRegister() {
      // 验证
      if (!this.formData.username || this.formData.username.length < 3) {
        uni.showToast({ title: '用户名至少3个字符', icon: 'none' })
        return
      }
      
      if (!this.formData.password || this.formData.password.length < 6) {
        uni.showToast({ title: '密码至少6个字符', icon: 'none' })
        return
      }
      
      if (this.formData.password !== this.formData.confirmPassword) {
        uni.showToast({ title: '两次密码不一致', icon: 'none' })
        return
      }
      
      if (!this.formData.realName) {
        uni.showToast({ title: '请输入真实姓名', icon: 'none' })
        return
      }
      
      if (!this.formData.studentId) {
        uni.showToast({ title: '请输入学号', icon: 'none' })
        return
      }
      
      if (!this.formData.phone || !/^1[3-9]\d{9}$/.test(this.formData.phone)) {
        uni.showToast({ title: '请输入正确的手机号', icon: 'none' })
        return
      }
      
      this.loading = true
      
      try {
        const { confirmPassword, ...data } = this.formData
        await register(data)
        
        uni.showToast({
          title: '注册成功',
          icon: 'success'
        })
        
        setTimeout(() => {
          uni.navigateBack()
        }, 1500)
      } catch (error) {
        console.error('注册失败:', error)
      } finally {
        this.loading = false
      }
    },
    
    goLogin() {
      uni.navigateBack()
    }
  }
}
</script>

<style lang="scss" scoped>
.register-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.page-content {
  padding: 30rpx;
}

.form-section {
  background: #fff;
  border-radius: 16rpx;
  padding: 30rpx;
  margin-bottom: 30rpx;
}

.form-item {
  margin-bottom: 30rpx;
  
  &:last-child {
    margin-bottom: 0;
  }
  
  .form-label {
    display: block;
    font-size: 28rpx;
    color: #333;
    margin-bottom: 16rpx;
    font-weight: 500;
  }
  
  .form-input,
  .picker-input {
    width: 100%;
    height: 80rpx;
    line-height: 80rpx;
    padding: 0 24rpx;
    border: 2rpx solid #e4e7ed;
    border-radius: 8rpx;
    font-size: 28rpx;
    box-sizing: border-box;
  }
  
  .picker-input {
    color: #606266;
  }
}

.btn-register {
  width: 100%;
  height: 88rpx;
  line-height: 88rpx;
  background: #409eff;
  color: #fff;
  border-radius: 12rpx;
  font-size: 32rpx;
  font-weight: bold;
  border: none;
  margin-bottom: 30rpx;
}

.form-footer {
  text-align: center;
  font-size: 28rpx;
  color: #666;
  
  .link {
    color: #409eff;
    margin-left: 8rpx;
  }
}
</style>





