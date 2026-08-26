<template>
  <div class="clubs-page">
    <div class="page-header">
      <h1>社团列表</h1>
      <p>发现你感兴趣的社团，开启精彩校园生活</p>
    </div>

    <div class="search-bar">
      <el-input
        v-model="keyword"
        placeholder="搜索社团名称"
        size="large"
        clearable
        @clear="loadClubs"
        @keyup.enter="handleSearch"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
        <template #append>
          <el-button :icon="Search" @click="handleSearch">搜索</el-button>
        </template>
      </el-input>
    </div>

    <el-row :gutter="20" v-loading="loading">
      <el-col
        v-for="club in clubs"
        :key="club.id"
        :xs="24"
        :sm="12"
        :md="8"
        :lg="6"
      >
        <el-card
          class="club-card"
          :body-style="{ padding: '0' }"
          shadow="hover"
          @click="goToDetail(club.id)"
        >
          <div class="club-banner">
            <img :src="club.bannerImage || '/default-banner.jpg'" alt="">
          </div>
          <div class="club-content">
            <div class="club-logo">
              <img :src="club.logo || '/default-logo.png'" alt="">
            </div>
            <h3>{{ club.name }}</h3>
            <p class="club-desc">{{ club.description }}</p>
            <div class="club-footer">
              <el-tag size="small">{{ club.departments?.length || 0 }} 个部门</el-tag>
              <el-button type="primary" text>了解详情 →</el-button>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <div v-if="!loading && clubs.length === 0" class="empty-state">
      <el-empty description="暂无社团" />
    </div>

    <div v-if="total > pageSize" class="pagination">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[12, 24, 48]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="loadClubs"
        @size-change="loadClubs"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getClubList } from '@/api/club'

const router = useRouter()

const loading = ref(false)
const clubs = ref([])
const keyword = ref('')
const currentPage = ref(1)
const pageSize = ref(12)
const total = ref(0)

const loadClubs = async () => {
  loading.value = true
  try {
    const res = await getClubList({
      page: currentPage.value,
      limit: pageSize.value,
      keyword: keyword.value,
      status: 'active'
    })
    clubs.value = res.data.clubs
    total.value = res.data.total
  } catch (error) {
    console.error('加载社团列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  loadClubs()
}

const goToDetail = (id) => {
  router.push(`/clubs/${id}`)
}

onMounted(() => {
  loadClubs()
})
</script>

<style scoped>
.clubs-page {
  max-width: 1200px;
  margin: 0 auto;
}

.page-header {
  text-align: center;
  margin-bottom: 40px;
}

.page-header h1 {
  font-size: 32px;
  margin-bottom: 10px;
  color: #333;
}

.page-header p {
  color: #666;
  font-size: 16px;
}

.search-bar {
  max-width: 600px;
  margin: 0 auto 30px;
}

.club-card {
  margin-bottom: 20px;
  cursor: pointer;
  transition: transform 0.3s;
}

.club-card:hover {
  transform: translateY(-5px);
}

.club-banner {
  width: 100%;
  height: 150px;
  overflow: hidden;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.club-banner img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.club-content {
  padding: 20px;
  position: relative;
}

.club-logo {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  overflow: hidden;
  border: 3px solid #fff;
  background: #fff;
  margin-top: -50px;
  margin-bottom: 15px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.club-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.club-content h3 {
  font-size: 18px;
  margin: 0 0 10px;
  color: #333;
}

.club-desc {
  color: #666;
  font-size: 14px;
  line-height: 1.6;
  margin-bottom: 15px;
  height: 44px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.club-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 15px;
  border-top: 1px solid #eee;
}

.empty-state {
  padding: 60px 0;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 40px;
}
</style>





