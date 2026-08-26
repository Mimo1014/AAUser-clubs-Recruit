<template>
  <div class="statistics-page">
    <el-row :gutter="20" v-loading="loading">
      <!-- 统计卡片 -->
      <el-col v-if="userStore.isSuperAdmin" :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #409eff">
              <el-icon :size="24"><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ systemStats?.users?.total || 0 }}</div>
              <div class="stat-label">总用户数</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col v-if="userStore.isSuperAdmin" :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #67c23a">
              <el-icon :size="24"><OfficeBuilding /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ systemStats?.clubs?.total || 0 }}</div>
              <div class="stat-label">总社团数</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #e6a23c">
              <el-icon :size="24"><Document /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ clubStats?.totalApplications || 0 }}</div>
              <div class="stat-label">总申请数</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :sm="12" :md="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #f56c6c">
              <el-icon :size="24"><Clock /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ getPendingCount() }}</div>
              <div class="stat-label">待审核</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :xs="24" :md="12">
        <el-card>
          <template #header>
            <h3>申请类型分布</h3>
          </template>
          <div class="chart-container">
            <el-empty v-if="!clubStats?.typeStats?.length" description="暂无数据" />
            <div v-else class="type-stats">
              <div
                v-for="item in clubStats.typeStats"
                :key="item.type"
                class="stat-item"
              >
                <div class="stat-bar">
                  <div
                    class="stat-bar-fill"
                    :style="{
                      width: (item.count / getMaxCount(clubStats.typeStats) * 100) + '%',
                      background: item.type === 'member' ? '#67c23a' : '#e6a23c'
                    }"
                  >
                    <span class="stat-label">{{ item.type === 'member' ? '社员' : '干事' }}</span>
                  </div>
                  <span class="stat-count">{{ item.count }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="12">
        <el-card>
          <template #header>
            <h3>申请状态分布</h3>
          </template>
          <div class="chart-container">
            <el-empty v-if="!clubStats?.statusStats?.length" description="暂无数据" />
            <div v-else class="status-stats">
              <div
                v-for="item in clubStats.statusStats"
                :key="item.status"
                class="stat-item"
              >
                <div class="stat-bar">
                  <div
                    class="stat-bar-fill"
                    :style="{
                      width: (item.count / getMaxCount(clubStats.statusStats) * 100) + '%',
                      background: getStatusColor(item.status)
                    }"
                  >
                    <span class="stat-label">{{ getStatusText(item.status) }}</span>
                  </div>
                  <span class="stat-count">{{ item.count }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col v-if="clubStats?.departmentStats?.length" :xs="24" style="margin-top: 20px">
        <el-card>
          <template #header>
            <h3>部门申请统计</h3>
          </template>
          <el-table :data="clubStats.departmentStats" stripe>
            <el-table-column prop="departmentName" label="部门" />
            <el-table-column prop="type" label="类型">
              <template #default="{ row }">
                <el-tag :type="row.type === 'member' ? 'success' : 'warning'" size="small">
                  {{ row.type === 'member' ? '社员' : '干事' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="count" label="申请数" />
          </el-table>
        </el-card>
      </el-col>

      <el-col v-if="userStore.isSuperAdmin && systemStats?.topClubs?.length" :xs="24" style="margin-top: 20px">
        <el-card>
          <template #header>
            <h3>热门社团 TOP 10</h3>
          </template>
          <el-table :data="systemStats.topClubs" stripe>
            <el-table-column type="index" label="排名" width="80" />
            <el-table-column prop="name" label="社团名称" />
            <el-table-column prop="applicationCount" label="申请数" width="120">
              <template #default="{ row }">
                <el-tag type="success">{{ row.applicationCount }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { getClubStatistics, getSystemStatistics } from '@/api/statistics'

const userStore = useUserStore()

const loading = ref(false)
const clubStats = ref(null)
const systemStats = ref(null)

const loadStatistics = async () => {
  loading.value = true
  try {
    // 加载社团统计
    if (userStore.user.clubId) {
      const res = await getClubStatistics(userStore.user.clubId)
      clubStats.value = res.data
    }

    // 超级管理员加载系统统计
    if (userStore.isSuperAdmin) {
      const res = await getSystemStatistics()
      systemStats.value = res.data
      
      // 如果没有社团统计，使用系统总数
      if (!clubStats.value) {
        clubStats.value = {
          totalApplications: systemStats.value.applications.total,
          typeStats: [],
          statusStats: [],
          departmentStats: []
        }
      }
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
  } finally {
    loading.value = false
  }
}

const getPendingCount = () => {
  if (userStore.isSuperAdmin && systemStats.value) {
    return systemStats.value.applications?.pending || 0
  }
  
  const pendingStat = clubStats.value?.statusStats?.find(s => s.status === 'pending')
  return pendingStat?.count || 0
}

const getMaxCount = (stats) => {
  if (!stats || stats.length === 0) return 1
  return Math.max(...stats.map(s => s.count))
}

const getStatusColor = (status) => {
  const map = {
    pending: '#e6a23c',
    approved: '#67c23a',
    rejected: '#f56c6c',
    interview: '#409eff'
  }
  return map[status] || '#909399'
}

const getStatusText = (status) => {
  const map = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已拒绝',
    interview: '面试中'
  }
  return map[status] || status
}

onMounted(() => {
  loadStatistics()
})
</script>

<style scoped>
.stat-card {
  margin-bottom: 20px;
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 20px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #333;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 14px;
  color: #666;
}

.chart-container {
  min-height: 200px;
  padding: 20px 0;
}

.type-stats,
.status-stats {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.stat-item {
  width: 100%;
}

.stat-bar {
  display: flex;
  align-items: center;
  gap: 10px;
}

.stat-bar-fill {
  height: 40px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  padding: 0 15px;
  color: #fff;
  font-weight: 500;
  min-width: 60px;
  transition: width 0.3s;
}

.stat-count {
  font-size: 18px;
  font-weight: bold;
  color: #333;
  min-width: 40px;
}

h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}
</style>





