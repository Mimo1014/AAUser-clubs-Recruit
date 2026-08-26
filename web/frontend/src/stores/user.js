import { defineStore } from 'pinia'
import { login, getCurrentUser } from '@/api/auth'
import { getUnreadCount } from '@/api/message'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('token') || '',
    user: JSON.parse(localStorage.getItem('user') || 'null'),
    unreadCount: 0
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    isStudent: (state) => state.user?.role === 'student',
    isAdmin: (state) => state.user?.role === 'admin',
    isSuperAdmin: (state) => state.user?.role === 'superAdmin',
    hasAdminRole: (state) => ['admin', 'superAdmin'].includes(state.user?.role)
  },

  actions: {
    // 登录
    async login(loginForm) {
      try {
        const res = await login(loginForm)
        this.token = res.data.token
        this.user = res.data.user
        
        localStorage.setItem('token', this.token)
        localStorage.setItem('user', JSON.stringify(this.user))
        
        // 获取未读消息数
        this.fetchUnreadCount()
        
        return res
      } catch (error) {
        return Promise.reject(error)
      }
    },

    // 登出
    logout() {
      this.token = ''
      this.user = null
      this.unreadCount = 0
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    },

    // 更新用户信息
    async updateUserInfo() {
      try {
        const res = await getCurrentUser()
        this.user = res.data
        localStorage.setItem('user', JSON.stringify(this.user))
      } catch (error) {
        console.error('更新用户信息失败:', error)
      }
    },

    // 获取未读消息数
    async fetchUnreadCount() {
      try {
        const res = await getUnreadCount()
        this.unreadCount = res.data.count
      } catch (error) {
        console.error('获取未读消息数失败:', error)
      }
    }
  }
})





