import { defineStore } from 'pinia'
import { login, getCurrentUser } from '@/api/auth'
import { getUnreadCount } from '@/api/message'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: uni.getStorageSync('token') || '',
    user: uni.getStorageSync('user') || null,
    unreadCount: 0
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    userInfo: (state) => state.user
  },

  actions: {
    // 登录
    async login(loginForm) {
      try {
        const res = await login(loginForm)
        
        this.token = res.data.token
        this.user = res.data.user
        
        // 保存到本地存储
        uni.setStorageSync('token', this.token)
        uni.setStorageSync('user', this.user)
        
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
      
      uni.removeStorageSync('token')
      uni.removeStorageSync('user')
      
      // 跳转到登录页
      uni.reLaunch({
        url: '/pages/login/login'
      })
    },

    // 更新用户信息
    async updateUserInfo() {
      try {
        const res = await getCurrentUser()
        this.user = res.data
        uni.setStorageSync('user', this.user)
      } catch (error) {
        console.error('更新用户信息失败:', error)
      }
    },

    // 获取未读消息数
    async fetchUnreadCount() {
      try {
        const res = await getUnreadCount()
        this.unreadCount = res.data.count
        
        // 更新tabBar badge
        if (this.unreadCount > 0) {
          uni.setTabBarBadge({
            index: 2,
            text: String(this.unreadCount)
          })
        } else {
          uni.removeTabBarBadge({
            index: 2
          })
        }
      } catch (error) {
        console.error('获取未读消息数失败:', error)
      }
    }
  }
})





