<template>
  <div class="profile-page">
    <el-row :gutter="20">
      <el-col :span="8">
        <el-card>
          <div class="user-card">
            <el-avatar :size="100" :src="userStore.user.avatarUrl" />
            <h2>{{ userStore.user.realName || userStore.user.username }}</h2>
            <p class="role-tag">
              <el-tag :type="getRoleType(userStore.user.role)">
                {{ getRoleText(userStore.user.role) }}
              </el-tag>
            </p>
          </div>
        </el-card>
      </el-col>

      <el-col :span="16">
        <el-card>
          <template #header>
            <div class="card-header">
              <h3>个人资料</h3>
              <el-button v-if="!editing" type="primary" @click="editing = true">
                编辑资料
              </el-button>
              <div v-else>
                <el-button @click="cancelEdit">取消</el-button>
                <el-button type="primary" :loading="saving" @click="saveProfile">
                  保存
                </el-button>
              </div>
            </div>
          </template>

          <el-form
            ref="formRef"
            :model="formData"
            :rules="rules"
            label-width="100px"
            :disabled="!editing"
          >
            <el-form-item label="用户名">
              <el-input v-model="userStore.user.username" disabled />
            </el-form-item>

            <el-form-item label="真实姓名" prop="realName">
              <el-input v-model="formData.realName" />
            </el-form-item>

            <el-form-item label="学号" prop="studentId">
              <el-input v-model="formData.studentId" disabled />
            </el-form-item>

            <el-form-item label="手机号" prop="phone">
              <el-input v-model="formData.phone" />
            </el-form-item>

            <el-form-item label="邮箱" prop="email">
              <el-input v-model="formData.email" />
            </el-form-item>

            <el-form-item label="专业" prop="major">
              <el-input v-model="formData.major" />
            </el-form-item>

            <el-form-item label="年级" prop="grade">
              <el-select v-model="formData.grade" placeholder="请选择年级" style="width: 100%">
                <el-option label="2024级" value="2024级" />
                <el-option label="2023级" value="2023级" />
                <el-option label="2022级" value="2022级" />
                <el-option label="2021级" value="2021级" />
              </el-select>
            </el-form-item>
          </el-form>
        </el-card>

        <el-card style="margin-top: 20px">
          <template #header>
            <h3>修改密码</h3>
          </template>

          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-width="100px"
          >
            <el-form-item label="原密码" prop="oldPassword">
              <el-input v-model="passwordForm.oldPassword" type="password" show-password />
            </el-form-item>

            <el-form-item label="新密码" prop="newPassword">
              <el-input v-model="passwordForm.newPassword" type="password" show-password />
            </el-form-item>

            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input v-model="passwordForm.confirmPassword" type="password" show-password />
            </el-form-item>

            <el-form-item>
              <el-button type="primary" :loading="changingPassword" @click="handleChangePassword">
                修改密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { updateUserInfo } from '@/api/users'
import { changePassword } from '@/api/auth'
import { ElMessage } from 'element-plus'

const userStore = useUserStore()

const editing = ref(false)
const saving = ref(false)
const changingPassword = ref(false)
const formRef = ref()
const passwordFormRef = ref()

const formData = reactive({
  realName: '',
  studentId: '',
  phone: '',
  email: '',
  major: '',
  grade: ''
})

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const rules = {
  realName: [
    { required: true, message: '请输入真实姓名', trigger: 'blur' }
  ],
  phone: [
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
  ],
  email: [
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ]
}

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [
    { required: true, message: '请输入原密码', trigger: 'blur' }
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码至少6个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

const getRoleType = (role) => {
  const map = {
    student: '',
    admin: 'warning',
    superAdmin: 'danger'
  }
  return map[role] || ''
}

const getRoleText = (role) => {
  const map = {
    student: '学生',
    admin: '管理员',
    superAdmin: '超级管理员'
  }
  return map[role] || role
}

const loadUserInfo = () => {
  const user = userStore.user
  formData.realName = user.realName || ''
  formData.studentId = user.studentId || ''
  formData.phone = user.phone || ''
  formData.email = user.email || ''
  formData.major = user.major || ''
  formData.grade = user.grade || ''
}

const cancelEdit = () => {
  editing.value = false
  loadUserInfo()
}

const saveProfile = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    saving.value = true
    try {
      await updateUserInfo(formData)
      await userStore.updateUserInfo()
      ElMessage.success('资料更新成功')
      editing.value = false
    } catch (error) {
      console.error('更新资料失败:', error)
    } finally {
      saving.value = false
    }
  })
}

const handleChangePassword = async () => {
  if (!passwordFormRef.value) return

  await passwordFormRef.value.validate(async (valid) => {
    if (!valid) return

    changingPassword.value = true
    try {
      await changePassword({
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword
      })
      
      ElMessage.success('密码修改成功')
      passwordForm.oldPassword = ''
      passwordForm.newPassword = ''
      passwordForm.confirmPassword = ''
      passwordFormRef.value.resetFields()
    } catch (error) {
      console.error('修改密码失败:', error)
    } finally {
      changingPassword.value = false
    }
  })
}

onMounted(() => {
  loadUserInfo()
})
</script>

<style scoped>
.profile-page {
  max-width: 1200px;
  margin: 0 auto;
}

.user-card {
  text-align: center;
  padding: 20px;
}

.user-card h2 {
  margin: 15px 0 10px;
  font-size: 20px;
  color: #333;
}

.role-tag {
  margin: 0;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-header h3 {
  margin: 0;
  font-size: 18px;
}
</style>





