<template>
  <div class="admin-applications-page">
    <el-card>
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="社团">
          <el-select
            v-if="userStore.isSuperAdmin"
            v-model="searchForm.clubId"
            placeholder="选择社团"
            clearable
            style="width: 200px"
            @change="loadApplications"
          >
            <el-option
              v-for="club in clubs"
              :key="club.id"
              :label="club.name"
              :value="club.id"
            />
          </el-select>
          <span v-else>{{ userStore.user.clubName }}</span>
        </el-form-item>

        <el-form-item label="状态">
          <el-select
            v-model="searchForm.status"
            placeholder="全部状态"
            clearable
            style="width: 150px"
            @change="loadApplications"
          >
            <el-option label="待审核" value="pending" />
            <el-option label="已通过" value="approved" />
            <el-option label="已拒绝" value="rejected" />
            <el-option label="面试通知" value="interview" />
          </el-select>
        </el-form-item>

        <el-form-item label="类型">
          <el-select
            v-model="searchForm.type"
            placeholder="全部类型"
            clearable
            style="width: 150px"
            @change="loadApplications"
          >
            <el-option label="社员" value="member" />
            <el-option label="干事" value="officer" />
          </el-select>
        </el-form-item>
      </el-form>

      <el-table :data="applications" v-loading="loading" stripe>
        <el-table-column prop="user.realName" label="姓名" width="100" />
        <el-table-column prop="user.studentId" label="学号" width="120" />
        <el-table-column prop="club.name" label="社团" width="120" />
        <el-table-column prop="departmentName" label="部门" width="100" />
        <el-table-column prop="type" label="类型" width="80">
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
        <el-table-column prop="user.phone" label="联系电话" width="120" show-overflow-tooltip />
        <el-table-column prop="createTime" label="申请时间" width="160">
          <template #default="{ row }">
            {{ formatTime(row.createTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="viewDetail(row.id)">
              查看
            </el-button>
            <el-button
              v-if="row.status === 'pending'"
              type="success"
              text
              size="small"
              @click="handleReview(row, 'approved')"
            >
              通过
            </el-button>
            <el-button
              v-if="row.status === 'pending'"
              type="danger"
              text
              size="small"
              @click="handleReview(row, 'rejected')"
            >
              拒绝
            </el-button>
            <el-button
              v-if="row.status === 'pending' && row.type === 'officer'"
              type="info"
              text
              size="small"
              @click="showInterviewDialog(row)"
            >
              面试
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="!loading && applications.length === 0" class="empty-state">
        <el-empty description="暂无申请" />
      </div>

      <div v-if="total > pageSize" class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="loadApplications"
          @size-change="loadApplications"
        />
      </div>
    </el-card>

    <!-- 面试通知对话框 -->
    <el-dialog
      v-model="interviewVisible"
      title="发送面试通知"
      width="500px"
    >
      <el-form
        ref="interviewFormRef"
        :model="interviewForm"
        :rules="interviewRules"
        label-width="100px"
      >
        <el-form-item label="面试时间" prop="interviewTime">
          <el-date-picker
            v-model="interviewForm.interviewTime"
            type="datetime"
            placeholder="选择面试时间"
            style="width: 100%"
          />
        </el-form-item>

        <el-form-item label="面试地点" prop="interviewLocation">
          <el-input v-model="interviewForm.interviewLocation" placeholder="请输入面试地点" />
        </el-form-item>

        <el-form-item label="面试说明" prop="interviewNote">
          <el-input
            v-model="interviewForm.interviewNote"
            type="textarea"
            :rows="4"
            placeholder="请输入面试相关说明"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="interviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="sending" @click="sendInterview">
          发送通知
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getManagedApplications, reviewApplication, sendInterviewNotice } from '@/api/application'
import { getClubList } from '@/api/club'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const applications = ref([])
const clubs = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const interviewVisible = ref(false)
const sending = ref(false)
const currentApp = ref(null)
const interviewFormRef = ref()

const searchForm = reactive({
  clubId: '',
  status: '',
  type: ''
})

const interviewForm = reactive({
  interviewTime: '',
  interviewLocation: '',
  interviewNote: ''
})

const interviewRules = {
  interviewTime: [
    { required: true, message: '请选择面试时间', trigger: 'change' }
  ],
  interviewLocation: [
    { required: true, message: '请输入面试地点', trigger: 'blur' }
  ]
}

const loadApplications = async () => {
  loading.value = true
  try {
    const res = await getManagedApplications({
      page: currentPage.value,
      limit: pageSize.value,
      ...searchForm
    })
    applications.value = res.data.applications
    total.value = res.data.total
  } catch (error) {
    console.error('加载申请列表失败:', error)
  } finally {
    loading.value = false
  }
}

const loadClubs = async () => {
  if (!userStore.isSuperAdmin) return
  
  try {
    const res = await getClubList({ limit: 100 })
    clubs.value = res.data.clubs
  } catch (error) {
    console.error('加载社团列表失败:', error)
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

const viewDetail = (id) => {
  router.push(`/admin/applications/${id}`)
}

const handleReview = async (application, status) => {
  const confirmText = status === 'approved' ? '通过' : '拒绝'
  
  try {
    await ElMessageBox.confirm(`确定${confirmText}该申请吗？`, '提示', {
      type: 'warning'
    })
    
    await reviewApplication(application.id, { status })
    ElMessage.success(`已${confirmText}`)
    loadApplications()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('审核失败:', error)
    }
  }
}

const showInterviewDialog = (application) => {
  currentApp.value = application
  interviewForm.interviewTime = ''
  interviewForm.interviewLocation = ''
  interviewForm.interviewNote = ''
  interviewVisible.value = true
}

const sendInterview = async () => {
  if (!interviewFormRef.value) return

  await interviewFormRef.value.validate(async (valid) => {
    if (!valid) return

    sending.value = true
    try {
      await sendInterviewNotice(currentApp.value.id, interviewForm)
      ElMessage.success('面试通知已发送')
      interviewVisible.value = false
      loadApplications()
    } catch (error) {
      console.error('发送面试通知失败:', error)
    } finally {
      sending.value = false
    }
  })
}

onMounted(() => {
  loadClubs()
  loadApplications()
})
</script>

<style scoped>
.search-form {
  margin-bottom: 20px;
}

.empty-state {
  padding: 60px 0;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>





