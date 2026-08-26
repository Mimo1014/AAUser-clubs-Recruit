<template>
  <div class="admin-clubs-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <h2>社团管理</h2>
          <el-button type="primary" @click="showDialog()">
            <el-icon><Plus /></el-icon>
            创建社团
          </el-button>
        </div>
      </template>

      <el-table :data="clubs" v-loading="loading" stripe>
        <el-table-column prop="name" label="社团名称" width="150" />
        <el-table-column prop="description" label="介绍" show-overflow-tooltip />
        <el-table-column prop="admin.realName" label="管理员" width="100" />
        <el-table-column prop="contactInfo" label="联系方式" width="150" />
        <el-table-column prop="departments" label="部门数" width="100">
          <template #default="{ row }">
            {{ row.departments?.length || 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showDialog(row)">
              编辑
            </el-button>
            <el-button type="danger" text size="small" @click="handleDelete(row.id)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="!loading && clubs.length === 0" class="empty-state">
        <el-empty description="暂无社团" />
      </div>

      <div v-if="total > pageSize" class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadClubs"
        />
      </div>
    </el-card>

    <!-- 创建/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑社团' : '创建社团'"
      width="700px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="社团名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入社团名称" />
        </el-form-item>

        <el-form-item label="社团介绍" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="4"
            placeholder="请输入社团介绍"
          />
        </el-form-item>

        <el-form-item label="联系方式" prop="contactInfo">
          <el-input v-model="formData.contactInfo" placeholder="请输入联系方式" />
        </el-form-item>

        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio label="active">启用</el-radio>
            <el-radio label="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="部门设置">
          <div style="width: 100%">
            <el-button size="small" @click="addDepartment">添加部门</el-button>
            <div v-for="(dept, index) in formData.departments" :key="index" class="dept-item">
              <el-row :gutter="10">
                <el-col :span="8">
                  <el-input v-model="dept.name" placeholder="部门名称" size="small" />
                </el-col>
                <el-col :span="10">
                  <el-input v-model="dept.description" placeholder="部门描述" size="small" />
                </el-col>
                <el-col :span="2">
                  <el-input-number
                    v-model="dept.maxMembers"
                    :min="0"
                    placeholder="社员"
                    size="small"
                    controls-position="right"
                  />
                </el-col>
                <el-col :span="2">
                  <el-input-number
                    v-model="dept.maxOfficers"
                    :min="0"
                    placeholder="干事"
                    size="small"
                    controls-position="right"
                  />
                </el-col>
                <el-col :span="2">
                  <el-button
                    type="danger"
                    icon="Delete"
                    size="small"
                    circle
                    @click="removeDepartment(index)"
                  />
                </el-col>
              </el-row>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">
          {{ isEdit ? '保存' : '创建' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getClubList, createClub, updateClub, deleteClub } from '@/api/club'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const clubs = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const formRef = ref()
const currentClubId = ref(null)

const formData = reactive({
  name: '',
  description: '',
  contactInfo: '',
  status: 'active',
  departments: []
})

const rules = {
  name: [
    { required: true, message: '请输入社团名称', trigger: 'blur' }
  ],
  description: [
    { required: true, message: '请输入社团介绍', trigger: 'blur' }
  ]
}

const loadClubs = async () => {
  loading.value = true
  try {
    const res = await getClubList({
      page: currentPage.value,
      limit: pageSize.value
    })
    clubs.value = res.data.clubs
    total.value = res.data.total
  } catch (error) {
    console.error('加载社团列表失败:', error)
  } finally {
    loading.value = false
  }
}

const showDialog = (club = null) => {
  isEdit.value = !!club
  currentClubId.value = club?.id || null

  if (club) {
    formData.name = club.name
    formData.description = club.description
    formData.contactInfo = club.contactInfo
    formData.status = club.status
    formData.departments = club.departments || []
  } else {
    formData.name = ''
    formData.description = ''
    formData.contactInfo = ''
    formData.status = 'active'
    formData.departments = []
  }

  dialogVisible.value = true
}

const addDepartment = () => {
  formData.departments.push({
    id: `dept${Date.now()}`,
    name: '',
    description: '',
    maxMembers: 30,
    maxOfficers: 5
  })
}

const removeDepartment = (index) => {
  formData.departments.splice(index, 1)
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEdit.value) {
        await updateClub(currentClubId.value, formData)
        ElMessage.success('社团更新成功')
      } else {
        await createClub(formData)
        ElMessage.success('社团创建成功')
      }

      dialogVisible.value = false
      loadClubs()
    } catch (error) {
      console.error('操作失败:', error)
    } finally {
      submitting.value = false
    }
  })
}

const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除该社团吗？此操作不可恢复', '警告', {
      type: 'warning',
      confirmButtonText: '删除',
      confirmButtonClass: 'el-button--danger'
    })

    await deleteClub(id)
    ElMessage.success('删除成功')
    loadClubs()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
    }
  }
}

onMounted(() => {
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

.dept-item {
  margin-top: 10px;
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





