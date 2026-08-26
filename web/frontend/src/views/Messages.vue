<template>
  <div class="messages-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <h2>消息通知</h2>
          <el-button
            v-if="unreadCount > 0"
            type="primary"
            @click="handleMarkAllRead"
          >
            全部标为已读
          </el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="全部消息" name="all" />
        <el-tab-pane :label="`未读 (${unreadCount})`" name="unread" />
      </el-tabs>

      <el-list v-loading="loading" class="message-list">
        <el-list-item
          v-for="message in messages"
          :key="message.id"
          :class="{ unread: !message.isRead }"
          @click="handleMessageClick(message)"
        >
          <div class="message-item">
            <div class="message-icon">
              <el-icon :size="24" :color="getMessageColor(message.type)">
                <component :is="getMessageIcon(message.type)" />
              </el-icon>
            </div>
            <div class="message-content">
              <div class="message-header">
                <h4>{{ message.title }}</h4>
                <span class="message-time">{{ formatTime(message.createTime) }}</span>
              </div>
              <p class="message-text">{{ message.content }}</p>
            </div>
            <div class="message-actions">
              <el-button
                v-if="!message.isRead"
                type="primary"
                text
                size="small"
                @click.stop="markAsRead(message.id)"
              >
                标为已读
              </el-button>
              <el-button
                type="danger"
                text
                size="small"
                @click.stop="handleDelete(message.id)"
              >
                删除
              </el-button>
            </div>
          </div>
        </el-list-item>
      </el-list>

      <div v-if="!loading && messages.length === 0" class="empty-state">
        <el-empty :description="activeTab === 'unread' ? '没有未读消息' : '暂无消息'" />
      </div>

      <div v-if="total > pageSize" class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadMessages"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { getMessageList, markAsRead as apiMarkAsRead, markAllAsRead, deleteMessage } from '@/api/message'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Bell, CircleCheck, WarningFilled, InfoFilled } from '@element-plus/icons-vue'

const userStore = useUserStore()

const loading = ref(false)
const messages = ref([])
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const activeTab = ref('all')

const unreadCount = computed(() => {
  return messages.value.filter(m => !m.isRead).length
})

const loadMessages = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      limit: pageSize.value
    }
    if (activeTab.value === 'unread') {
      params.isRead = 'false'
    }
    
    const res = await getMessageList(params)
    messages.value = res.data.messages
    total.value = res.data.total
  } catch (error) {
    console.error('加载消息列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleTabChange = () => {
  currentPage.value = 1
  loadMessages()
}

const getMessageIcon = (type) => {
  const map = {
    approval: CircleCheck,
    interview: InfoFilled,
    system: Bell
  }
  return map[type] || Bell
}

const getMessageColor = (type) => {
  const map = {
    approval: '#67C23A',
    interview: '#409EFF',
    system: '#909399'
  }
  return map[type] || '#909399'
}

const formatTime = (time) => {
  const date = new Date(time)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  
  return date.toLocaleDateString('zh-CN')
}

const handleMessageClick = async (message) => {
  if (!message.isRead) {
    await markAsRead(message.id)
  }
}

const markAsRead = async (id) => {
  try {
    await apiMarkAsRead(id)
    const message = messages.value.find(m => m.id === id)
    if (message) {
      message.isRead = true
    }
    userStore.fetchUnreadCount()
  } catch (error) {
    console.error('标记已读失败:', error)
  }
}

const handleMarkAllRead = async () => {
  try {
    await markAllAsRead()
    ElMessage.success('已全部标为已读')
    loadMessages()
    userStore.fetchUnreadCount()
  } catch (error) {
    console.error('标记全部已读失败:', error)
  }
}

const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这条消息吗？', '提示', {
      type: 'warning'
    })
    
    await deleteMessage(id)
    ElMessage.success('删除成功')
    loadMessages()
    userStore.fetchUnreadCount()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除消息失败:', error)
    }
  }
}

onMounted(() => {
  loadMessages()
})
</script>

<style scoped>
.messages-page {
  max-width: 900px;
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

.message-list {
  margin-top: 20px;
}

.message-item {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  padding: 15px;
  cursor: pointer;
  transition: background-color 0.3s;
  border-bottom: 1px solid #f0f0f0;
}

.message-item:hover {
  background-color: #f5f7fa;
}

.unread .message-item {
  background-color: #f0f9ff;
}

.message-icon {
  flex-shrink: 0;
}

.message-content {
  flex: 1;
  min-width: 0;
}

.message-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.message-header h4 {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.message-time {
  font-size: 12px;
  color: #999;
  white-space: nowrap;
}

.message-text {
  margin: 0;
  color: #666;
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.message-actions {
  flex-shrink: 0;
  display: flex;
  gap: 10px;
}

.empty-state {
  padding: 60px 0;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}

:deep(.el-list-item) {
  padding: 0;
}
</style>





