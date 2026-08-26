import { defineStore } from 'pinia'
import { login, getCurrentAdmin } from '@/api/auth'

export const useAdminStore = defineStore('admin', {
  state: () => ({
    token: uni.getStorageSync('admin_token') || '',
    admin: uni.getStorageSync('admin_info') || null,
    permissions: []
  }),

  getters: {
    isLoggedIn: (state) => !!state.token,
    adminInfo: (state) => state.admin,
    isSuperAdmin: (state) => state.admin?.role === 'superAdmin',
    isAdmin: (state) => state.admin?.role === 'admin' || state.admin?.role === 'superAdmin'
  },

  actions: {
    // 登录
    async login(loginForm) {
      try {
        const res = await login(loginForm)
        
        // 检查是否是管理员
        if (res.data.user.role !== 'admin' && res.data.user.role !== 'superAdmin') {
          uni.showToast({
            title: '无管理员权限',
            icon: 'none'
          })
          return Promise.reject({ message: '无管理员权限' })
        }
        
        this.token = res.data.token
        this.admin = res.data.user
        
        // 保存到本地存储
        uni.setStorageSync('admin_token', this.token)
        uni.setStorageSync('admin_info', this.admin)
        
        return res
      } catch (error) {
        return Promise.reject(error)
      }
    },

    // 退出登录
    logout() {
      this.token = ''
      this.admin = null
      this.permissions = []
      
      uni.removeStorageSync('admin_token')
      uni.removeStorageSync('admin_info')
      
      // 跳转到登录页
      uni.reLaunch({
        url: '/pages/login/login'
      })
    },

    // 更新管理员信息
    async updateAdminInfo() {
      try {
        const res = await getCurrentAdmin()
        this.admin = res.data
        uni.setStorageSync('admin_info', this.admin)
      } catch (error) {
        console.error('更新管理员信息失败:', error)
      }
    },

    // 检查权限
    hasPermission(permission) {
      if (this.isSuperAdmin) {
        return true
      }
      return this.permissions.includes(permission)
    }
  }
})



