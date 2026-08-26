<template>
  <div class="club-detail-page" v-loading="loading">
    <div v-if="club" class="club-detail">
      <!-- 社团横幅 -->
      <div class="club-banner">
        <img :src="club.bannerImage || '/default-banner.jpg'" alt="">
        <div class="banner-overlay">
          <div class="club-info">
            <div class="club-logo">
              <img :src="club.logo || '/default-logo.png'" alt="">
            </div>
            <div class="club-meta">
              <h1>{{ club.name }}</h1>
              <p>{{ club.contactInfo }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 社团介绍 -->
      <el-card class="section-card" shadow="never">
        <template #header>
          <div class="card-header">
            <el-icon><Document /></el-icon>
            <span>社团介绍</span>
          </div>
        </template>
        <p class="club-description">{{ club.description }}</p>
      </el-card>

      <!-- 部门列表 -->
      <el-card class="section-card" shadow="never">
        <template #header>
          <div class="card-header">
            <el-icon><OfficeBuilding /></el-icon>
            <span>部门设置</span>
          </div>
        </template>
        
        <el-row :gutter="20">
          <el-col
            v-for="dept in club.departments"
            :key="dept.id"
            :xs="24"
            :sm="12"
            :md="8"
          >
            <el-card class="dept-card" shadow="hover">
              <h3>{{ dept.name }}</h3>
              <p class="dept-desc">{{ dept.description }}</p>
              <div class="dept-info">
                <el-tag size="small" type="info">社员 {{ dept.maxMembers }}人</el-tag>
                <el-tag size="small" type="warning">干事 {{ dept.maxOfficers }}人</el-tag>
              </div>
              <div class="dept-actions">
                <el-button
                  type="primary"
                  size="small"
                  @click="showApplicationDialog(dept, 'member')"
                >
                  申请社员
                </el-button>
                <el-button
                  type="warning"
                  size="small"
                  @click="showApplicationDialog(dept, 'officer')"
                >
                  申请干事
                </el-button>
              </div>
            </el-card>
          </el-col>
        </el-row>
      </el-card>
    </div>

    <!-- 申请对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="`申请${applicationType === 'member' ? '社员' : '干事'} - ${selectedDept?.name}`"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="个人照片" prop="personalPhoto">
          <el-upload
            class="avatar-uploader"
            :action="`/api/upload/image`"
            :headers="{ Authorization: `Bearer ${userStore.token}` }"
            :show-file-list="false"
            :on-success="handleUploadSuccess"
            :before-upload="beforeUpload"
          >
            <img v-if="formData.personalPhoto" :src="formData.personalPhoto" class="avatar">
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
          <div class="upload-tip">建议上传清晰的个人照片</div>
        </el-form-item>

        <el-form-item label="自我介绍" prop="selfIntroduction">
          <el-input
            v-model="formData.selfIntroduction"
            type="textarea"
            :rows="4"
            placeholder="请简单介绍一下自己"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="特长技能" prop="specialSkills">
          <el-input
            v-model="formData.specialSkills"
            type="textarea"
            :rows="3"
            placeholder="请介绍你的特长或技能"
            maxlength="300"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="生活经历" prop="lifeExperience">
          <el-input
            v-model="formData.lifeExperience"
            type="textarea"
            :rows="3"
            placeholder="分享一些你的生活经历"
            maxlength="300"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="期望收获" prop="expectedGain">
          <el-input
            v-model="formData.expectedGain"
            type="textarea"
            :rows="3"
            placeholder="你希望在社团中获得什么"
            maxlength="300"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          提交申请
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getClubDetail } from '@/api/club'
import { submitApplication } from '@/api/application'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const club = ref(null)
const dialogVisible = ref(false)
const selectedDept = ref(null)
const applicationType = ref('member')
const submitting = ref(false)
const formRef = ref()

const formData = reactive({
  personalPhoto: '',
  selfIntroduction: '',
  specialSkills: '',
  lifeExperience: '',
  expectedGain: ''
})

const rules = {
  personalPhoto: [
    { required: true, message: '请上传个人照片', trigger: 'change' }
  ],
  selfIntroduction: [
    { required: true, message: '请填写自我介绍', trigger: 'blur' }
  ]
}

const loadClubDetail = async () => {
  loading.value = true
  try {
    const res = await getClubDetail(route.params.id)
    club.value = res.data
  } catch (error) {
    console.error('加载社团详情失败:', error)
  } finally {
    loading.value = false
  }
}

const showApplicationDialog = (dept, type) => {
  if (!userStore.isLoggedIn) {
    ElMessageBox.confirm('请先登录后再申请', '提示', {
      confirmButtonText: '去登录',
      cancelButtonText: '取消',
      type: 'warning'
    }).then(() => {
      router.push('/login?redirect=' + route.fullPath)
    }).catch(() => {})
    return
  }

  selectedDept.value = dept
  applicationType.value = type
  dialogVisible.value = true
  
  // 重置表单
  Object.keys(formData).forEach(key => {
    formData[key] = ''
  })
}

const handleUploadSuccess = (response) => {
  if (response.success) {
    formData.personalPhoto = response.data.url
    ElMessage.success('上传成功')
  }
}

const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB')
    return false
  }
  return true
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      await submitApplication({
        clubId: club.value.id,
        departmentId: selectedDept.value.id,
        departmentName: selectedDept.value.name,
        type: applicationType.value,
        ...formData
      })

      ElMessage.success(
        applicationType.value === 'member'
          ? '申请已自动通过！'
          : '申请提交成功，请等待审核'
      )
      
      dialogVisible.value = false
      
      // 跳转到我的申请页面
      router.push('/my-applications')
    } catch (error) {
      console.error('提交申请失败:', error)
    } finally {
      submitting.value = false
    }
  })
}

onMounted(() => {
  loadClubDetail()
})
</script>

<style scoped>
.club-banner {
  position: relative;
  width: 100%;
  height: 300px;
  overflow: hidden;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.club-banner img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.banner-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.7));
  display: flex;
  align-items: flex-end;
}

.club-info {
  padding: 30px;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 20px;
}

.club-logo {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #fff;
  background: #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.club-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.club-meta h1 {
  font-size: 32px;
  margin: 0 0 10px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}

.club-meta p {
  margin: 0;
  font-size: 16px;
  opacity: 0.9;
}

.section-card {
  margin-top: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 500;
}

.club-description {
  line-height: 1.8;
  color: #666;
  font-size: 15px;
}

.dept-card {
  margin-bottom: 20px;
}

.dept-card h3 {
  margin: 0 0 10px;
  font-size: 18px;
  color: #333;
}

.dept-desc {
  color: #666;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 15px;
  min-height: 44px;
}

.dept-info {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.dept-actions {
  display: flex;
  gap: 10px;
}

.dept-actions .el-button {
  flex: 1;
}

.avatar-uploader {
  display: block;
}

:deep(.avatar-uploader .el-upload) {
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: all 0.3s;
}

:deep(.avatar-uploader .el-upload:hover) {
  border-color: #409eff;
}

.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 178px;
  height: 178px;
  text-align: center;
  line-height: 178px;
}

.avatar {
  width: 178px;
  height: 178px;
  display: block;
  object-fit: cover;
}

.upload-tip {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}
</style>





