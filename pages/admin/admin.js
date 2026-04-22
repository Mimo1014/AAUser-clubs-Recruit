// pages/admin/admin.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../utils/imageManager')

Page({
  data: {
    userInfo: {},
    userRole: '',
    roleText: '',
    stats: {},
    defaultAvatar: '',
    lastUpdateTime: '',
    refreshing: false
  },

  onLoad() {
    this.initUserInfo()
    this.initImages()
    this.loadStats()
  },

  onShow() {
    // 页面显示时刷新统计数据
    this.loadStats()
    // 设置定时器定期刷新统计数据
    this.startAutoRefresh()
  },

  onHide() {
    // 页面隐藏时清除定时器
    this.stopAutoRefresh()
  },

  onUnload() {
    // 页面卸载时清除定时器
    this.stopAutoRefresh()
  },

  // 开始自动刷新
  startAutoRefresh() {
    this.stopAutoRefresh() // 先清除之前的定时器
    // 每30秒刷新一次统计数据
    this.refreshTimer = setInterval(() => {
      this.loadStats()
    }, 30000)
  },

  // 停止自动刷新
  stopAutoRefresh() {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
      this.refreshTimer = null
    }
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
  async loadStats(showLoading = false) {
    if (showLoading) {
      this.setData({ refreshing: true })
    }
    
    try {
      let userClubId = null
      
      // 如果是社团管理员，先获取用户的clubId
      if (this.data.userRole === 'admin') {
        const db = wx.cloud.database()
        const userRes = await db.collection('users').doc(app.globalData.openid).get()
        if (userRes.data && userRes.data.clubId) {
          userClubId = userRes.data.clubId
        } else {
          console.error('管理员未分配社团ID')
          // 如果没有分配社团，返回空统计
          this.setData({ 
            stats: {
              totalApplications: 0,
              pendingApplications: 0,
              totalClubs: 0
            },
            lastUpdateTime: new Date().toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' }),
            refreshing: false
          })
          return
        }
      }

      // 使用云函数获取统计数据，与review页面保持一致
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'getReviewStats',
          clubId: this.data.userRole === 'superAdmin' ? '' : userClubId
        }
      })

      if (result.result.success) {
        const reviewStats = result.result.data
        
        // 获取社团数量
        let totalClubs = 0
        if (this.data.userRole === 'superAdmin') {
          const db = wx.cloud.database()
          const clubsRes = await db.collection('clubs')
            .field({ _id: true, status: true })
            .where({ status: 'active' })
            .count()
          totalClubs = clubsRes.total
        } else {
          totalClubs = userClubId ? 1 : 0
        }

        // 更新最后刷新时间
        const now = new Date()
        const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`

        this.setData({ 
          stats: {
            totalApplications: reviewStats.total || 0,
            pendingApplications: reviewStats.pending || 0,
            totalClubs: totalClubs
          },
          lastUpdateTime: timeStr,
          refreshing: false
        })
      } else {
        throw new Error(result.result.error || '获取统计数据失败')
      }

    } catch (error) {
      console.error('加载统计数据失败:', error)
      this.setData({ refreshing: false })
      wx.showToast({
        title: '数据加载失败',
        icon: 'none'
      })
    }
  },

  // 手动刷新数据
  async refreshData() {
    await this.loadStats(true)
    wx.showToast({
      title: '刷新成功',
      icon: 'success'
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