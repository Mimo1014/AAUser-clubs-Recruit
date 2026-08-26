<template>
  <view class="users-page">
    <scroll-view scroll-y class="user-list">
      <view class="user-card" v-for="user in users" :key="user.id">
        <view class="user-info">
          <text class="user-name">{{ user.username }}</text>
          <text class="user-role">{{ getRoleText(user.role) }}</text>
        </view>
        <button class="action-btn" size="mini" @click="editUser(user)">编辑</button>
      </view>

      <view v-if="users.length === 0" class="empty">
        <text class="empty-text">暂无用户</text>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getUsers } from '@/api/user'

export default {
  data() {
    return {
      users: []
    }
  },
  onLoad() {
    this.loadUsers()
  },
  methods: {
    async loadUsers() {
      try {
        const res = await getUsers()
        if (res.success) {
          this.users = res.data.list || res.data
        }
      } catch (error) {
        console.error('加载用户失败:', error)
      }
    },

    getRoleText(role) {
      const roleMap = {
        student: '学生',
        admin: '管理员',
        superAdmin: '超级管理员'
      }
      return roleMap[role] || role
    },

    editUser(user) {
      uni.showActionSheet({
        itemList: ['设为管理员', '设为普通用户', '禁用用户'],
        success: (res) => {
          console.log('选择:', res.tapIndex)
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.users-page {
  height: 100vh;
  background-color: #f5f5f5;
}

.user-list {
  height: 100%;
  padding: 20rpx;

  .user-card {
    background-color: #ffffff;
    border-radius: 16rpx;
    padding: 24rpx;
    margin-bottom: 20rpx;
    display: flex;
    justify-content: space-between;
    align-items: center;

    .user-info {
      flex: 1;

      .user-name {
        font-size: 32rpx;
        font-weight: bold;
        color: #303133;
        display: block;
        margin-bottom: 8rpx;
      }

      .user-role {
        font-size: 26rpx;
        color: #909399;
        display: block;
      }
    }

    .action-btn {
      background-color: #409eff;
      color: #ffffff;
      border: none;
    }
  }

  .empty {
    text-align: center;
    padding: 120rpx 0;
    color: #909399;
  }
}
</style>



