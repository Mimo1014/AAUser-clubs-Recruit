<template>
  <div class="my-applications-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <h2>我的申请</h2>
        </div>
      </template>

      <el-table :data="applications" v-loading="loading" stripe>
        <el-table-column prop="club.name" label="社团名称" width="150" />
        <el-table-column prop="departmentName" label="部门" width="120" />
        <el-table-column prop="type" label="申请类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 'member' ? 'success' : 'warning'" size="small">
              {{ row.type === 'member' ? '社员' : '干事' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="申请时间" width="180">
          <template #default="{ row }">
            {{ formatTime(row.createTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="reviewNote" label="审核备注" show-overflow-tooltip />
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="viewDetail(row)">
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="!loading && applications.length === 0" class="empty-state">
        <el-empty description="还没有申请记录">
          <el-button type="primary" @click="$router.push('/clubs')">
            去申请社团
          </el-button>
        </el-empty>
      </div>

      <div v-if="total > pageSize" class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadApplications"
        />
      </div>
    </el-card>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="申请详情"
      width="600px"
    >
      <div v-if="currentApp" class="application-detail">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="社团">
            {{ currentApp.club?.name }}
          </el-descriptions-item>
          <el-descriptions-item label="部门">
            {{ currentApp.departmentName }}
          </el-descriptions-item>
          <el-descriptions-item label="申请类型">
            <el-tag :type="currentApp.type === 'member' ? 'success' : 'warning'">
              {{ currentApp.type === 'member' ? '社员' : '干事' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="getStatusType(currentApp.status)">
              {{ getStatusText(currentApp.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="申请时间">
            {{ formatTime(currentApp.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentApp.personalPhoto" label="个人照片">
            <el-image
              :src="currentApp.personalPhoto"
              style="width: 100px; height: 100px"
              fit="cover"
              :preview-src-list="[currentApp.personalPhoto]"
            />
          </el-descriptions-item>
          <el-descriptions-item label="自我介绍">
            {{ currentApp.selfIntroduction }}
          </el-descriptions-item>
          <el-descriptions-item label="特长技能">
            {{ currentApp.specialSkills }}
          </el-descriptions-item>
          <el-descriptions-item label="生活经历">
            {{ currentApp.lifeExperience }}
          </el-descriptions-item>
          <el-descriptions-item label="期望收获">
            {{ currentApp.expectedGain }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentApp.reviewNote" label="审核备注">
            {{ currentApp.reviewNote }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentApp.interviewTime" label="面试时间">
            {{ formatTime(currentApp.interviewTime) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentApp.interviewLocation" label="面试地点">
            {{ currentApp.interviewLocation }}
          </el-descriptions-item>
          <el-descriptions-item v-if="currentApp.interviewNote" label="面试说明">
            {{ currentApp.interviewNote }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getMyApplications } from '@/api/application'

const loading = ref(false)
const applications = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const detailVisible = ref(false)
const currentApp = ref(null)

const loadApplications = async () => {
  loading.value = true
  try {
    const res = await getMyApplications({
      page: currentPage.value,
      limit: pageSize.value
    })
    applications.value = res.data.applications
    total.value = res.data.total
  } catch (error) {
    console.error('加载申请列表失败:', error)
  } finally {
    loading.value = false
  }
}

const getStatusType = (status) => {
  const map = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger',
    interview: 'info'
  }
  return map[status] || ''
}

const getStatusText = (status) => {
  const map = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已拒绝',
    interview: '面试通知'
  }
  return map[status] || status
}

const formatTime = (time) => {
  return new Date(time).toLocaleString('zh-CN')
}

const viewDetail = (app) => {
  currentApp.value = app
  detailVisible.value = true
}

onMounted(() => {
  loadApplications()
})
</script>

<style scoped>
.my-applications-page {
  max-width: 1200px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-header h2 {
  margin: 0;
  font-size: 20px;
}

.empty-state {
  padding: 60px 0;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

.application-detail {
  padding: 20px 0;
}
</style>





