<template>
  <div class="application-detail-page" v-loading="loading">
    <el-card v-if="application">
      <template #header>
        <div class="card-header">
          <h2>申请详情</h2>
          <div>
            <el-button @click="$router.back()">返回</el-button>
            <el-button
              v-if="application.status === 'pending'"
              type="success"
              @click="handleReview('approved')"
            >
              通过
            </el-button>
            <el-button
              v-if="application.status === 'pending'"
              type="danger"
              @click="handleReview('rejected')"
            >
              拒绝
            </el-button>
            <el-button
              v-if="application.status === 'pending' && application.type === 'officer'"
              type="warning"
              @click="showInterviewDialog"
            >
              发送面试通知
            </el-button>
          </div>
        </div>
      </template>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="申请状态" :span="2">
          <el-tag :type="getStatusType(application.status)" size="large">
            {{ getStatusText(application.status) }}
          </el-tag>
        </el-descriptions-item>

        <el-descriptions-item label="社团">
          {{ application.club?.name }}
        </el-descriptions-item>
        <el-descriptions-item label="部门">
          {{ application.departmentName }}
        </el-descriptions-item>
        <el-descriptions-item label="申请类型">
          <el-tag :type="application.type === 'member' ? 'success' : 'warning'">
            {{ application.type === 'member' ? '社员' : '干事' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="申请时间">
          {{ formatTime(application.createTime) }}
        </el-descriptions-item>
      </el-descriptions>

      <el-divider />

      <h3>申请人信息</h3>
      <el-descriptions :column="2" border style="margin-top: 20px">
        <el-descriptions-item label="姓名">
          {{ application.user?.realName }}
        </el-descriptions-item>
        <el-descriptions-item label="学号">
          {{ application.user?.studentId }}
        </el-descriptions-item>
        <el-descriptions-item label="手机号">
          {{ application.user?.phone }}
        </el-descriptions-item>
        <el-descriptions-item label="邮箱">
          {{ application.user?.email }}
        </el-descriptions-item>
        <el-descriptions-item label="专业">
          {{ application.user?.major }}
        </el-descriptions-item>
        <el-descriptions-item label="年级">
          {{ application.user?.grade }}
        </el-descriptions-item>
      </el-descriptions>

      <el-divider />

      <h3>申请内容</h3>
      <el-descriptions :column="1" border style="margin-top: 20px">
        <el-descriptions-item v-if="application.personalPhoto" label="个人照片">
          <el-image
            :src="application.personalPhoto"
            style="width: 150px; height: 150px"
            fit="cover"
            :preview-src-list="[application.personalPhoto]"
          />
        </el-descriptions-item>
        <el-descriptions-item label="自我介绍">
          <div class="text-content">{{ application.selfIntroduction }}</div>
        </el-descriptions-item>
        <el-descriptions-item label="特长技能">
          <div class="text-content">{{ application.specialSkills }}</div>
        </el-descriptions-item>
        <el-descriptions-item label="生活经历">
          <div class="text-content">{{ application.lifeExperience }}</div>
        </el-descriptions-item>
        <el-descriptions-item label="期望收获">
          <div class="text-content">{{ application.expectedGain }}</div>
        </el-descriptions-item>
      </el-descriptions>

      <template v-if="application.status !== 'pending'">
        <el-divider />
        <h3>审核信息</h3>
        <el-descriptions :column="1" border style="margin-top: 20px">
          <el-descriptions-item label="审核时间">
            {{ formatTime(application.reviewTime) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="application.reviewNote" label="审核备注">
            <div class="text-content">{{ application.reviewNote }}</div>
          </el-descriptions-item>
          <el-descriptions-item v-if="application.interviewTime" label="面试时间">
            {{ formatTime(application.interviewTime) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="application.interviewLocation" label="面试地点">
            {{ application.interviewLocation }}
          </el-descriptions-item>
          <el-descriptions-item v-if="application.interviewNote" label="面试说明">
            <div class="text-content">{{ application.interviewNote }}</div>
          </el-descriptions-item>
        </el-descriptions>
      </template>
    </el-card>

    <!-- 审核对话框 -->
    <el-dialog
      v-model="reviewVisible"
      :title="reviewAction === 'approved' ? '通过申请' : '拒绝申请'"
      width="500px"
    >
      <el-form label-width="80px">
        <el-form-item label="审核备注">
          <el-input
            v-model="reviewNote"
            type="textarea"
            :rows="4"
            :placeholder="reviewAction === 'approved' ? '选填' : '请说明拒绝原因'"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="reviewVisible = false">取消</el-button>
        <el-button type="primary" :loading="reviewing" @click="confirmReview">
          确定
        </el-button>
      </template>
    </el-dialog>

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
import { useRoute, useRouter } from 'vue-router'
import { getApplicationDetail, reviewApplication, sendInterviewNotice } from '@/api/application'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const application = ref(null)
const reviewVisible = ref(false)
const interviewVisible = ref(false)
const reviewAction = ref('')
const reviewNote = ref('')
const reviewing = ref(false)
const sending = ref(false)
const interviewFormRef = ref()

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

const loadDetail = async () => {
  loading.value = true
  try {
    const res = await getApplicationDetail(route.params.id)
    application.value = res.data
  } catch (error) {
    console.error('加载申请详情失败:', error)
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

const handleReview = (action) => {
  reviewAction.value = action
  reviewNote.value = ''
  reviewVisible.value = true
}

const confirmReview = async () => {
  reviewing.value = true
  try {
    await reviewApplication(application.value.id, {
      status: reviewAction.value,
      reviewNote: reviewNote.value
    })
    
    ElMessage.success(reviewAction.value === 'approved' ? '已通过' : '已拒绝')
    reviewVisible.value = false
    loadDetail()
  } catch (error) {
    console.error('审核失败:', error)
  } finally {
    reviewing.value = false
  }
}

const showInterviewDialog = () => {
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
      await sendInterviewNotice(application.value.id, interviewForm)
      ElMessage.success('面试通知已发送')
      interviewVisible.value = false
      loadDetail()
    } catch (error) {
      console.error('发送面试通知失败:', error)
    } finally {
      sending.value = false
    }
  })
}

onMounted(() => {
  loadDetail()
})
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-header h2 {
  margin: 0;
  font-size: 20px;
}

h3 {
  margin: 20px 0 0;
  font-size: 16px;
  color: #333;
}

.text-content {
  line-height: 1.8;
  white-space: pre-wrap;
}
</style>





