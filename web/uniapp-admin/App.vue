<script>
export default {
  onLaunch: function() {
    console.log('管理端应用启动')
    
    // 检查登录状态
    const token = uni.getStorageSync('admin_token')
    if (token) {
      this.checkToken()
    }
  },
  onShow: function() {
    console.log('应用显示')
  },
  onHide: function() {
    console.log('应用隐藏')
  },
  methods: {
    // 验证token有效性
    checkToken() {
      const token = uni.getStorageSync('admin_token')
      if (!token) {
        return
      }
      
      // 可以调用API验证token
      // 如果token失效，跳转到登录页
    }
  }
}
</script>

<style lang="scss">
/* 全局样式 */
@import './uni.scss';

page {
  background-color: #f5f5f5;
  height: 100%;
}

/* 通用容器样式 */
.container {
  padding: 20rpx;
}

.page-container {
  min-height: 100vh;
  background-color: #f5f5f5;
}

/* 卡片样式 */
.card {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.05);
}

/* 按钮样式 */
.btn-primary {
  background-color: #409eff;
  color: #ffffff;
  border: none;
  border-radius: 8rpx;
  padding: 20rpx 40rpx;
  font-size: 28rpx;
}

.btn-success {
  background-color: #67c23a;
  color: #ffffff;
}

.btn-warning {
  background-color: #e6a23c;
  color: #ffffff;
}

.btn-danger {
  background-color: #f56c6c;
  color: #ffffff;
}

.btn-info {
  background-color: #909399;
  color: #ffffff;
}

/* 表单样式 */
.form-item {
  margin-bottom: 30rpx;
}

.form-label {
  font-size: 28rpx;
  color: #606266;
  margin-bottom: 12rpx;
  display: block;
}

.form-input {
  width: 100%;
  height: 80rpx;
  background-color: #f5f7fa;
  border-radius: 8rpx;
  padding: 0 20rpx;
  font-size: 28rpx;
  border: 1px solid #dcdfe6;
}

/* 状态标签样式 */
.status-tag {
  display: inline-block;
  padding: 8rpx 16rpx;
  border-radius: 6rpx;
  font-size: 24rpx;
}

.status-pending {
  background-color: #fdf6ec;
  color: #e6a23c;
}

.status-approved {
  background-color: #f0f9ff;
  color: #409eff;
}

.status-interview {
  background-color: #fef0f0;
  color: #f56c6c;
}

.status-rejected {
  background-color: #f4f4f5;
  color: #909399;
}

.status-passed {
  background-color: #f0f9ff;
  color: #67c23a;
}

/* 加载和空状态 */
.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 100rpx 0;
}

.empty-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 100rpx 0;
  color: #909399;
}

.empty-text {
  font-size: 28rpx;
  margin-top: 20rpx;
}

/* 工具类 */
.text-center {
  text-align: center;
}

.text-right {
  text-align: right;
}

.flex {
  display: flex;
}

.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.flex-center {
  display: flex;
  justify-content: center;
  align-items: center;
}

.mt-10 {
  margin-top: 10rpx;
}

.mt-20 {
  margin-top: 20rpx;
}

.mb-10 {
  margin-bottom: 10rpx;
}

.mb-20 {
  margin-bottom: 20rpx;
}
</style>


