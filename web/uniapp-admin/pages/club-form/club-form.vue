<template>
  <view class="form-page">
    <scroll-view scroll-y class="form-scroll">
      <view class="form-content">
        <view class="form-item">
          <view class="form-label">社团名称</view>
          <input class="form-input" v-model="form.name" placeholder="请输入社团名称" />
        </view>

        <view class="form-item">
          <view class="form-label">社团简介</view>
          <textarea
            class="form-textarea"
            v-model="form.description"
            placeholder="请输入社团简介"
            maxlength="200"
          />
        </view>

        <view class="form-item">
          <view class="form-label">招新状态</view>
          <picker mode="selector" :range="statusOptions" :value="statusIndex" @change="onStatusChange">
            <view class="picker-value">{{ statusOptions[statusIndex] }}</view>
          </picker>
        </view>

        <button class="submit-btn" @click="handleSubmit">保存</button>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { createClub, updateClub, getClubDetail } from '@/api/club'

export default {
  data() {
    return {
      clubId: '',
      form: {
        name: '',
        description: '',
        status: 'active'
      },
      statusOptions: ['招新中', '已结束'],
      statusIndex: 0
    }
  },
  onLoad(options) {
    if (options.id) {
      this.clubId = options.id
      this.loadDetail()
    }
  },
  methods: {
    async loadDetail() {
      try {
        const res = await getClubDetail(this.clubId)
        if (res.success) {
          this.form = res.data
          this.statusIndex = res.data.status === 'active' ? 0 : 1
        }
      } catch (error) {
        console.error('加载失败:', error)
      }
    },

    onStatusChange(e) {
      this.statusIndex = e.detail.value
      this.form.status = this.statusIndex === 0 ? 'active' : 'inactive'
    },

    async handleSubmit() {
      if (!this.form.name) {
        uni.showToast({ title: '请输入社团名称', icon: 'none' })
        return
      }

      try {
        const api = this.clubId ? updateClub : createClub
        const res = this.clubId
          ? await api(this.clubId, this.form)
          : await api(this.form)

        if (res.success) {
          uni.showToast({ title: '保存成功', icon: 'success' })
          setTimeout(() => {
            uni.navigateBack()
          }, 1500)
        }
      } catch (error) {
        console.error('保存失败:', error)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.form-page {
  height: 100vh;
  background-color: #f5f5f5;
}

.form-scroll {
  height: 100%;
  padding: 20rpx;
}

.form-content {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;

  .form-item {
    margin-bottom: 32rpx;

    .form-label {
      font-size: 28rpx;
      color: #303133;
      margin-bottom: 16rpx;
      font-weight: bold;
    }

    .form-input,
    .form-textarea,
    .picker-value {
      width: 100%;
      background-color: #f5f7fa;
      border-radius: 8rpx;
      padding: 20rpx;
      font-size: 28rpx;
      color: #606266;
      border: 1rpx solid #dcdfe6;
    }

    .form-textarea {
      min-height: 200rpx;
    }

    .picker-value {
      display: block;
    }
  }

  .submit-btn {
    width: 100%;
    height: 88rpx;
    background-color: #409eff;
    color: #ffffff;
    border-radius: 8rpx;
    font-size: 32rpx;
    border: none;
    margin-top: 40rpx;
  }
}
</style>



