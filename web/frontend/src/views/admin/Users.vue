<template>
  <div class="admin-users-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <h2>用户管理</h2>
        </div>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="角色">
          <el-select
            v-model="searchForm.role"
            placeholder="全部角色"
            clearable
            style="width: 150px"
            @change="loadUsers"
          >
            <el-option label="学生" value="student" />
            <el-option label="管理员" value="admin" />
            <el-option label="超级管理员" value="superAdmin" />
          </el-select>
        </el-form-item>

        <el-form-item label="关键词">
          <el-input
            v-model="searchForm.keyword"
            placeholder="用户名/姓名/学号"
            clearable
            style="width: 200px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="users" v-loading="loading" stripe>
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="realName" label="姓名" width="100" />
        <el-table-column prop="studentId" label="学号" width="120" />
        <el-table-column prop="phone" label="手机号" width="120" />
        <el-table-column prop="email" label="邮箱" width="180" show-overflow-tooltip />
        <el-table-column prop="major" label="专业" show-overflow-tooltip />
        <el-table-column prop="grade" label="年级" width="80" />
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="getRoleType(row.role)" size="small">
              {{ getRoleText(row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === 'active' ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showRoleDialog(row)">
              设置角色
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="!loading && users.length === 0" class="empty-state">
        <el-empty description="暂无用户" />
      </div>

      <div v-if="total > pageSize" class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @current-change="loadUsers"
          @size-change="loadUsers"
        />
      </div>
    </el-card>

    <!-- 设置角色对话框 -->
    <el-dialog
      v-model="roleDialogVisible"
      title="设置用户角色"
      width="400px"
    >
      <el-form label-width="100px">
        <el-form-item label="用户">
          {{ currentUser?.realName || currentUser?.username }}
        </el-form-item>

        <el-form-item label="角色">
          <el-select v-model="roleForm.role" style="width: 100%">
            <el-option label="学生" value="student" />
            <el-option label="管理员" value="admin" />
            <el-option label="超级管理员" value="superAdmin" />
          </el-select>
        </el-form-item>

        <el-form-item v-if="roleForm.role === 'admin'" label="管理社团">
          <el-select v-model="roleForm.clubId" placeholder="选择社团" style="width: 100%">
            <el-option
              v-for="club in clubs"
              :key="club.id"
              :label="club.name"
              :value="club.id"
            />
          </el-select>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="settingRole" @click="handleSetRole">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getUserList, setUserRole } from '@/api/users'
import { getClubList } from '@/api/club'
import { ElMessage } from 'element-plus'

const loading = ref(false)
const users = ref([])
const clubs = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const roleDialogVisible = ref(false)
const settingRole = ref(false)
const currentUser = ref(null)

const searchForm = reactive({
  role: '',
  keyword: ''
})

const roleForm = reactive({
  role: 'student',
  clubId: null
})

const loadUsers = async () => {
  loading.value = true
  try {
    const res = await getUserList({
      page: currentPage.value,
      limit: pageSize.value,
      ...searchForm
    })
    users.value = res.data.users
    total.value = res.data.total
  } catch (error) {
    console.error('加载用户列表失败:', error)
  } finally {
    loading.value = false
  }
}

const loadClubs = async () => {
  try {
    const res = await getClubList({ limit: 100 })
    clubs.value = res.data.clubs
  } catch (error) {
    console.error('加载社团列表失败:', error)
  }
}

const handleSearch = () => {
  currentPage.value = 1
  loadUsers()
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

const showRoleDialog = (user) => {
  currentUser.value = user
  roleForm.role = user.role
  roleForm.clubId = user.clubId
  roleDialogVisible.value = true
}

const handleSetRole = async () => {
  settingRole.value = true
  try {
    await setUserRole(currentUser.value.id, roleForm)
    ElMessage.success('角色设置成功')
    roleDialogVisible.value = false
    loadUsers()
  } catch (error) {
    console.error('设置角色失败:', error)
  } finally {
    settingRole.value = false
  }
}

onMounted(() => {
  loadUsers()
  loadClubs()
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





