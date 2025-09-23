// pages/setup/setup.js
const app = getApp()

Page({
  data: {
    userInfo: null,
    openid: '',
    admins: [],
    roleMap: {
      'superAdmin': '超级管理员',
      'admin': '社团管理员',
      'student': '普通学生'
    },
    // 新增：搜索与权限态
    isSuperAdmin: false,
    searchKeyword: '',
    searching: false,
    searchResults: []
  },

  onLoad() {
    console.log('设置页面加载开始')
    this.initCloudAndUser()
    this.guardPageAccess()
    this.loadExistingAdmins()
  },

  async guardPageAccess() {
    try {
      // 若系统无超管，允许任何人进入做首次初始化
      const countRes = await wx.cloud.callFunction({ name: 'setup', data: { action: 'getSuperAdminCount' } })
      const total = countRes?.result?.data?.total || 0
      if (total === 0) return

      // 只要已有超级管理员，任何用户访问此页都不允许，直接回首页
      wx.showToast({ title: '系统已初始化', icon: 'none' })
      setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 1000)
    } catch (e) {
      console.warn('权限检查失败', e)
    }
  },

  // 超管：搜索用户并设置其角色
  async searchUsers(keyword) {
    const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'searchUsers', keyword } })
    return res.result
  },

  async setUserRole(targetOpenid, role) {
    const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'setUserRole', targetOpenid, role } })
    return res.result
  },

  // 初始化云开发和用户信息
  async initCloudAndUser() {
    try {
      console.log('初始化云开发和用户信息')
      
      // 初始化云开发
      if (!wx.cloud) {
        wx.showToast({
          title: '请使用支持云开发的基础库',
          icon: 'none'
        })
        return
      }

      // 获取用户信息
      if (app.globalData.userInfo) {
        this.setData({
          userInfo: app.globalData.userInfo,
          openid: app.globalData.openid
        })
        if (!app.globalData.openid) {
          // 若未获得 openid，补打一遍登录云函数
          const r = await wx.cloud.callFunction({ name: 'login', data: { userInfo: app.globalData.userInfo } })
          if (r.result && r.result.success) {
            app.globalData.openid = r.result.data.openid
            app.globalData.userInfo = r.result.data.userInfo
            this.setData({ openid: r.result.data.openid })
          }
        }
      }
    } catch (error) {
      console.error('初始化失败:', error)
    }
  },

  // 加载现有管理员
  async loadExistingAdmins() {
    try {
      const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'getAdmins' } })
      if (res.result && res.result.success) {
        this.setData({ admins: res.result.data || [] })
      }
    } catch (error) {
      console.error('加载管理员列表失败:', error)
    }
  },

  // 获取用户信息
  getUserProfile(e) {
    wx.getUserProfile({
      desc: '用于设置管理员身份',
      success: (res) => {
        this.setData({ userInfo: res.userInfo })
        this.login(res.userInfo)
      },
      fail: (err) => {
        console.error('获取用户信息失败', err)
        wx.showToast({ title: '登录失败', icon: 'none' })
      }
    })
  },

  // 登录
  async login(userInfo) {
    try {
      wx.showLoading({ title: '登录中...' })

      const result = await wx.cloud.callFunction({
        name: 'login',
        data: { userInfo: userInfo }
      })

      wx.hideLoading()

      if (result.result.success) {
        app.globalData.openid = result.result.data.openid
        app.globalData.userInfo = result.result.data.userInfo

        this.setData({ openid: result.result.data.openid })

        wx.showToast({ title: '登录成功', icon: 'success' })
      } else {
        throw new Error(result.result.error || '登录失败')
      }
    } catch (error) {
      wx.hideLoading()
      console.error('登录失败:', error)
      wx.showToast({ title: error.message || '登录失败', icon: 'none' })
    }
  },

  // 设置为超级管理员（仅用于首次无超管时的初始化）
  async setupAsSuperAdmin() {
    const res = await wx.showModal({
      title: '确认设置',
      content: `确定要将当前账号设置为超级管理员吗？\n\n超级管理员拥有所有系统权限，包括：\n• 创建和管理所有社团\n• 管理用户权限\n• 系统配置等`,
      confirmText: '确定设置',
      cancelText: '取消'
    })

    if (!res.confirm) return

    try {
      wx.showLoading({ title: '设置中...' })

      const result = await wx.cloud.callFunction({
        name: 'setup',
        data: { action: 'setRole', role: 'superAdmin' }
      })

      if (!result.result || !result.result.success) {
        throw new Error(result.result?.error || '设置失败')
      }

      app.globalData.userRole = 'superAdmin'

      wx.hideLoading()

      wx.showModal({
        title: '设置成功',
        content: '您已成功设置为超级管理员！现在可以访问所有管理功能。',
        showCancel: false,
        confirmText: '进入管理面板',
        success: () => { wx.switchTab({ url: '/pages/index/index' }) }
      })

      this.loadExistingAdmins()

    } catch (error) {
      wx.hideLoading()
      console.error('设置超级管理员失败:', error)
      wx.showToast({ title: error.message || '设置失败', icon: 'none' })
    }
  },

  // 设置为普通管理员（保留功能）
  async setupAsAdmin() {
    const res = await wx.showModal({
      title: '确认设置',
      content: '确定要将当前账号设置为社团管理员吗？\n\n社团管理员权限包括：\n• 管理被分配的社团\n• 审核社团申请\n• 查看社团数据',
      confirmText: '确定设置',
      cancelText: '取消'
    })

    if (!res.confirm) return

    try {
      wx.showLoading({ title: '设置中...' })

      const result = await wx.cloud.callFunction({
        name: 'setup',
        data: { action: 'setRole', role: 'admin' }
      })

      if (!result.result || !result.result.success) {
        throw new Error(result.result?.error || '设置失败')
      }

      app.globalData.userRole = 'admin'

      wx.hideLoading()

      wx.showModal({
        title: '设置成功',
        content: '您已成功设置为社团管理员！请联系超级管理员为您分配具体的社团。',
        showCancel: false,
        confirmText: '知道了',
        success: () => { wx.switchTab({ url: '/pages/index/index' }) }
      })

      this.loadExistingAdmins()

    } catch (error) {
      wx.hideLoading()
      console.error('设置管理员失败:', error)
      wx.showToast({ title: error.message || '设置失败', icon: 'none' })
    }
  },

  // 搜索输入 & 执行
  onSearchInput(e) {
    this.setData({ searchKeyword: e.detail.value })
  },

  async onSearchConfirm() {
    const keyword = (this.data.searchKeyword || '').trim()
    if (!keyword) {
      this.setData({ searchResults: [] })
      return
    }
    try {
      this.setData({ searching: true })
      const res = await this.searchUsers(keyword)
      if (res?.success) {
        this.setData({ searchResults: res.data || [] })
      } else {
        wx.showToast({ title: res?.error || '搜索失败', icon: 'none' })
      }
    } finally {
      this.setData({ searching: false })
    }
  },

  async onSetRoleTap(e) {
    const { openid, role } = e.currentTarget.dataset
    if (!openid || !role) return
    if (openid === this.data.openid && role === 'student') {
      wx.showToast({ title: '不能将自己降为学生', icon: 'none' })
      return
    }
    const roleName = this.data.roleMap[role] || role
    const res = await wx.showModal({
      title: '确认操作',
      content: `确定将该用户设置为“${roleName}”吗？`,
      confirmText: '确定',
      cancelText: '取消'
    })
    if (!res.confirm) return

    wx.showLoading({ title: '保存中...' })
    try {
      const r = await this.setUserRole(openid, role)
      if (r?.success) {
        wx.showToast({ title: '已更新', icon: 'success' })
        // 刷新显示
        this.onSearchConfirm()
        this.loadExistingAdmins()
      } else {
        wx.showToast({ title: r?.error || '更新失败', icon: 'none' })
      }
    } finally {
      wx.hideLoading()
    }
  },

  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/admin' })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  }
}) 