// pages/admin/admin.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../utils/imageManager')

Page({
  data: {
    userInfo: {},
    userRole: '',
    roleText: '',
    stats: {},
    defaultAvatar: ''
  },

  onLoad() {
    this.initUserInfo()
    this.initImages()
    this.loadStats()
  },

  onShow() {
    // 页面显示时刷新统计数据
    this.loadStats()
  },

  // 初始化用户信息
  initUserInfo() {
    const userRole = app.globalData.userRole || 'student'
    const userInfo = app.globalData.userInfo || {}

    // 权限检查
    if (userRole === 'student') {
      wx.showToast({
        title: '无权限访问',
        icon: 'none'
      })
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }, 1500)
      return
    }

    const roleMap = {
      'admin': '社团管理员',
      'superAdmin': '超级管理员'
    }

    this.setData({
      userRole: userRole,
      roleText: roleMap[userRole] || '管理员',
      userInfo: userInfo
    })
  },

  // 初始化图片
  async initImages() {
    try {
      const tempUrl = await getTempFileURL(getImagePath('system', 'defaultAvatar'))
      this.setData({
        defaultAvatar: tempUrl
      })
    } catch (error) {
      console.error('初始化图片失败:', error)
    }
  },

  // 加载统计数据
  async loadStats() {
    try {
      const db = wx.cloud.database()
      
      // 获取申请统计
      let applicationQuery = db.collection('applications')
      
      // 如果是社团管理员，只统计自己社团的数据
      if (this.data.userRole === 'admin') {
        const userClubId = app.globalData.clubId
        if (userClubId) {
          applicationQuery = applicationQuery.where({
            clubId: userClubId
          })
        }
      }

      const [applicationsRes, clubsRes] = await Promise.all([
        applicationQuery.get(),
        this.data.userRole === 'superAdmin' ? 
          db.collection('clubs')
            .field({ name: true, _id: true, status: true })
            .where({ status: 'active' })
            .get() : 
          db.collection('clubs')
            .field({ name: true, _id: true, status: true })
            .where({ 
              adminOpenid: app.globalData.openid,
              status: 'active' 
            })
            .get()
      ])

      const applications = applicationsRes.data
      const clubs = clubsRes.data

      const stats = {
        totalApplications: applications.length,
        pendingApplications: applications.filter(app => app.status === 'pending').length,
        totalClubs: clubs.length
      }

      this.setData({ stats })

    } catch (error) {
      console.error('加载统计数据失败:', error)
      wx.showToast({
        title: '数据加载失败',
        icon: 'none'
      })
    }
  },

  // 刷新数据
  refreshData() {
    wx.showLoading({ title: '刷新中...' })
    this.loadStats().then(() => {
      wx.hideLoading()
      wx.showToast({
        title: '刷新成功',
        icon: 'success'
      })
    }).catch(() => {
      wx.hideLoading()
      wx.showToast({
        title: '刷新失败',
        icon: 'none'
      })
    })
  },

  // 查看使用帮助
  viewHelp() {
    wx.showModal({
      title: '使用帮助',
      content: `
管理员功能说明：

🏢 社团管理：创建、编辑社团信息
📋 申请审核：处理学生申请
👥 用户授权：设置用户角色、分配社团（超管）
📊 数据统计：查看各类统计数据

💡 社团分配说明：
1. 搜索用户并设置为"管理员"角色
2. 点击"分配社团"为管理员分配具体社团
3. 只有分配了社团的管理员才能审核该社团申请

如需更多帮助，请联系技术支持。
      `.trim(),
      showCancel: false,
      confirmText: '知道了'
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadStats().then(() => {
      wx.stopPullDownRefresh()
    })
  }
}) 