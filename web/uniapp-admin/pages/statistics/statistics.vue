<template>
  <view class="statistics-page">
    <scroll-view scroll-y class="stats-scroll">
      <view class="stats-cards">
        <view class="stat-card" v-for="stat in stats" :key="stat.key">
          <text class="stat-label">{{ stat.label }}</text>
          <text class="stat-value">{{ stat.value }}</text>
        </view>
      </view>

      <view class="chart-section">
        <view class="section-title">申请趋势</view>
        <view class="chart-placeholder">
          <text>图表展示区域（需要echarts）</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getOverview } from '@/api/statistics'

export default {
  data() {
    return {
      stats: [
        { key: 'total', label: '总申请数', value: 0 },
        { key: 'pending', label: '待审核', value: 0 },
        { key: 'approved', label: '已通过', value: 0 },
        { key: 'clubs', label: '社团数', value: 0 }
      ]
    }
  },
  onLoad() {
    this.loadStats()
  },
  methods: {
    async loadStats() {
      try {
        const res = await getOverview()
        if (res.success) {
          this.stats.forEach(stat => {
            if (res.data[stat.key] !== undefined) {
              stat.value = res.data[stat.key]
            }
          })
        }
      } catch (error) {
        console.error('加载统计失败:', error)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.statistics-page {
  height: 100vh;
  background-color: #f5f5f5;
}

.stats-scroll {
  height: 100%;
  padding: 20rpx;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20rpx;
  margin-bottom: 30rpx;

  .stat-card {
    background-color: #ffffff;
    border-radius: 16rpx;
    padding: 32rpx;
    text-align: center;

    .stat-label {
      font-size: 26rpx;
      color: #909399;
      display: block;
      margin-bottom: 16rpx;
    }

    .stat-value {
      font-size: 48rpx;
      font-weight: bold;
      color: #409eff;
      display: block;
    }
  }
}

.chart-section {
  background-color: #ffffff;
  border-radius: 16rpx;
  padding: 24rpx;

  .section-title {
    font-size: 32rpx;
    font-weight: bold;
    color: #303133;
    margin-bottom: 20rpx;
  }

  .chart-placeholder {
    height: 400rpx;
    background-color: #f5f7fa;
    border-radius: 8rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #909399;
  }
}
</style>



