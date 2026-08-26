<template>
  <view class="club-detail-page">
    <scroll-view scroll-y class="page-scroll" v-if="club">
      <!-- 横幅 -->
      <view class="club-banner">
        <image 
          :src="club.bannerImage || '/static/default-banner.jpg'" 
          mode="aspectFill"
        ></image>
        <view class="banner-overlay">
          <view class="club-info">
            <view class="club-logo">
              <image 
                :src="club.logo || '/static/default-logo.png'" 
                mode="aspectFill"
              ></image>
            </view>
            <view class="club-meta">
              <text class="club-name">{{ club.name }}</text>
              <text class="club-contact">{{ club.contactInfo }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 社团介绍 -->
      <view class="section-card">
        <view class="section-title">
          <text class="icon">📖</text>
          <text>社团介绍</text>
        </view>
        <text class="section-content">{{ club.description }}</text>
      </view>

      <!-- 部门列表 -->
      <view class="section-card">
        <view class="section-title">
          <text class="icon">🏢</text>
          <text>部门设置</text>
        </view>
        
        <view 
          class="dept-card" 
          v-for="dept in club.departments" 
          :key="dept.id"
        >
          <view class="dept-header">
            <text class="dept-name">{{ dept.name }}</text>
            <view class="dept-tags">
              <text class="tag tag-success">社员{{ dept.maxMembers }}人</text>
              <text class="tag tag-warning">干事{{ dept.maxOfficers }}人</text>
            </view>
          </view>
          <text class="dept-desc">{{ dept.description }}</text>
          <view class="dept-actions">
            <button 
              class="btn btn-success" 
              size="mini"
              @click="showApplicationDialog(dept, 'member')"
            >
              申请社员
            </button>
            <button 
              class="btn btn-warning" 
              size="mini"
              @click="showApplicationDialog(dept, 'officer')"
            >
              申请干事
            </button>
          </view>
        </view>
      </view>
    </scroll-view>

    <!-- 申请弹窗 -->
    <uni-popup ref="popup" type="bottom">
      <view class="popup-content">
        <view class="popup-header">
          <text class="popup-title">
            申请{{ applicationType === 'member' ? '社员' : '干事' }} - {{ selectedDept && selectedDept.name }}
          </text>
          <text class="popup-close" @click="closePopup">✕</text>
        </view>

        <scroll-view scroll-y class="popup-body">
          <!-- 上传照片 -->
          <view class="form-item">
            <text class="form-label">个人照片 *</text>
            <view class="upload-container">
              <view class="upload-box" @click="chooseImage" v-if="!formData.personalPhoto">
                <text class="upload-icon">+</text>
                <text class="upload-text">上传照片</text>
              </view>
              <view class="image-preview" v-else>
                <image :src="formData.personalPhoto" mode="aspectFill"></image>
                <text class="delete-btn" @click.stop="deleteImage">✕</text>
              </view>
            </view>
            <text class="form-tip">建议上传清晰的个人照片</text>
          </view>

          <!-- 自我介绍 -->
          <view class="form-item">
            <text class="form-label">自我介绍 *</text>
            <textarea 
              v-model="formData.selfIntroduction"
              placeholder="请简单介绍一下自己"
              maxlength="500"
              :show-count="true"
              class="form-textarea"
            ></textarea>
          </view>

          <!-- 特长技能 -->
          <view class="form-item">
            <text class="form-label">特长技能</text>
            <textarea 
              v-model="formData.specialSkills"
              placeholder="请介绍你的特长或技能"
              maxlength="300"
              :show-count="true"
              class="form-textarea"
            ></textarea>
          </view>

          <!-- 生活经历 -->
          <view class="form-item">
            <text class="form-label">生活经历</text>
            <textarea 
              v-model="formData.lifeExperience"
              placeholder="分享一些你的生活经历"
              maxlength="300"
              :show-count="true"
              class="form-textarea"
            ></textarea>
          </view>

          <!-- 期望收获 -->
          <view class="form-item">
            <text class="form-label">期望收获</text>
            <textarea 
              v-model="formData.expectedGain"
              placeholder="你希望在社团中获得什么"
              maxlength="300"
              :show-count="true"
              class="form-textarea"
            ></textarea>
          </view>
        </scroll-view>

        <view class="popup-footer">
          <button class="btn-cancel" @click="closePopup">取消</button>
          <button class="btn-submit" :loading="submitting" @click="handleSubmit">
            提交申请
          </button>
        </view>
      </view>
    </uni-popup>
  </view>
</template>

<script>
import { getClubDetail } from '@/api/club'
import { submitApplication } from '@/api/application'
import { uploadFile } from '@/utils/request'
import { useUserStore } from '@/store/user'

export default {
  data() {
    return {
      clubId: '',
      club: null,
      selectedDept: null,
      applicationType: 'member',
      formData: {
        personalPhoto: '',
        selfIntroduction: '',
        specialSkills: '',
        lifeExperience: '',
        expectedGain: ''
      },
      submitting: false
    }
  },
  
  onLoad(options) {
    this.clubId = options.id
    this.loadClubDetail()
  },
  
  methods: {
    async loadClubDetail() {
      try {
        const res = await getClubDetail(this.clubId)
        this.club = res.data
      } catch (error) {
        console.error('加载社团详情失败:', error)
      }
    },
    
    showApplicationDialog(dept, type) {
      const userStore = useUserStore()
      
      if (!userStore.isLoggedIn) {
        uni.showModal({
          title: '提示',
          content: '请先登录后再申请',
          success: (res) => {
            if (res.confirm) {
              uni.navigateTo({
                url: '/pages/login/login'
              })
            }
          }
        })
        return
      }
      
      this.selectedDept = dept
      this.applicationType = type
      
      // 重置表单
      this.formData = {
        personalPhoto: '',
        selfIntroduction: '',
        specialSkills: '',
        lifeExperience: '',
        expectedGain: ''
      }
      
      this.$refs.popup.open()
    },
    
    closePopup() {
      this.$refs.popup.close()
    },
    
    chooseImage() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: async (res) => {
          const tempFilePath = res.tempFilePaths[0]
          
          try {
            const uploadRes = await uploadFile(tempFilePath)
            this.formData.personalPhoto = uploadRes.data.url
          } catch (error) {
            console.error('上传失败:', error)
          }
        }
      })
    },
    
    deleteImage() {
      this.formData.personalPhoto = ''
    },
    
    async handleSubmit() {
      if (!this.formData.personalPhoto) {
        uni.showToast({ title: '请上传个人照片', icon: 'none' })
        return
      }
      
      if (!this.formData.selfIntroduction) {
        uni.showToast({ title: '请填写自我介绍', icon: 'none' })
        return
      }
      
      this.submitting = true
      
      try {
        await submitApplication({
          clubId: this.club.id,
          departmentId: this.selectedDept.id,
          departmentName: this.selectedDept.name,
          type: this.applicationType,
          ...this.formData
        })
        
        uni.showToast({
          title: this.applicationType === 'member' ? '申请已自动通过！' : '申请提交成功',
          icon: 'success'
        })
        
        this.closePopup()
        
        setTimeout(() => {
          uni.switchTab({
            url: '/pages/my-applications/my-applications'
          })
        }, 1500)
      } catch (error) {
        console.error('提交申请失败:', error)
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.club-detail-page {
  min-height: 100vh;
  background: #f5f7fa;
}

.page-scroll {
  height: 100vh;
}

.club-banner {
  width: 100%;
  height: 400rpx;
  position: relative;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  
  image {
    width: 100%;
    height: 100%;
  }
  
  .banner-overlay {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.7));
    padding: 60rpx 30rpx 30rpx;
  }
  
  .club-info {
    display: flex;
    align-items: center;
    
    .club-logo {
      width: 120rpx;
      height: 120rpx;
      border-radius: 50%;
      overflow: hidden;
      border: 4rpx solid #fff;
      background: #fff;
      margin-right: 24rpx;
      box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.3);
      
      image {
        width: 100%;
        height: 100%;
      }
    }
    
    .club-meta {
      flex: 1;
      
      .club-name {
        display: block;
        font-size: 36rpx;
        font-weight: bold;
        color: #fff;
        margin-bottom: 12rpx;
      }
      
      .club-contact {
        display: block;
        font-size: 26rpx;
        color: rgba(255, 255, 255, 0.9);
      }
    }
  }
}

.section-card {
  background: #fff;
  margin: 20rpx 30rpx;
  border-radius: 16rpx;
  padding: 30rpx;
  
  .section-title {
    display: flex;
    align-items: center;
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
    margin-bottom: 24rpx;
    
    .icon {
      margin-right: 12rpx;
      font-size: 36rpx;
    }
  }
  
  .section-content {
    font-size: 28rpx;
    color: #666;
    line-height: 1.8;
  }
}

.dept-card {
  padding: 24rpx;
  background: #f5f7fa;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  
  &:last-child {
    margin-bottom: 0;
  }
  
  .dept-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16rpx;
    
    .dept-name {
      font-size: 30rpx;
      font-weight: bold;
      color: #333;
    }
    
    .dept-tags {
      display: flex;
      gap: 12rpx;
    }
  }
  
  .dept-desc {
    font-size: 26rpx;
    color: #666;
    line-height: 1.6;
    margin-bottom: 20rpx;
    display: block;
  }
  
  .dept-actions {
    display: flex;
    gap: 16rpx;
    
    .btn {
      flex: 1;
      height: 64rpx;
      line-height: 64rpx;
      border-radius: 8rpx;
      font-size: 26rpx;
      border: none;
      
      &.btn-success {
        background: #67c23a;
        color: #fff;
      }
      
      &.btn-warning {
        background: #e6a23c;
        color: #fff;
      }
    }
  }
}

.popup-content {
  background: #fff;
  border-radius: 32rpx 32rpx 0 0;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 30rpx;
  border-bottom: 1rpx solid #f0f0f0;
  
  .popup-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
  }
  
  .popup-close {
    font-size: 40rpx;
    color: #999;
    width: 60rpx;
    text-align: center;
  }
}

.popup-body {
  flex: 1;
  padding: 30rpx;
}

.form-item {
  margin-bottom: 40rpx;
  
  .form-label {
    display: block;
    font-size: 28rpx;
    color: #333;
    margin-bottom: 16rpx;
    font-weight: 500;
  }
  
  .form-textarea {
    width: 100%;
    min-height: 200rpx;
    padding: 20rpx;
    border: 2rpx solid #e4e7ed;
    border-radius: 8rpx;
    font-size: 28rpx;
    box-sizing: border-box;
  }
  
  .form-tip {
    display: block;
    font-size: 24rpx;
    color: #999;
    margin-top: 12rpx;
  }
}

.upload-container {
  .upload-box {
    width: 200rpx;
    height: 200rpx;
    border: 2rpx dashed #d9d9d9;
    border-radius: 8rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: #fafafa;
    
    .upload-icon {
      font-size: 60rpx;
      color: #8c939d;
      margin-bottom: 12rpx;
    }
    
    .upload-text {
      font-size: 24rpx;
      color: #8c939d;
    }
  }
  
  .image-preview {
    width: 200rpx;
    height: 200rpx;
    position: relative;
    
    image {
      width: 100%;
      height: 100%;
      border-radius: 8rpx;
    }
    
    .delete-btn {
      position: absolute;
      top: -12rpx;
      right: -12rpx;
      width: 48rpx;
      height: 48rpx;
      line-height: 48rpx;
      text-align: center;
      background: #f56c6c;
      color: #fff;
      border-radius: 50%;
      font-size: 28rpx;
    }
  }
}

.popup-footer {
  display: flex;
  gap: 20rpx;
  padding: 20rpx 30rpx;
  border-top: 1rpx solid #f0f0f0;
  
  .btn-cancel,
  .btn-submit {
    flex: 1;
    height: 80rpx;
    line-height: 80rpx;
    border-radius: 12rpx;
    font-size: 30rpx;
    border: none;
  }
  
  .btn-cancel {
    background: #f5f7fa;
    color: #666;
  }
  
  .btn-submit {
    background: #409eff;
    color: #fff;
  }
}
</style>





