// pages/index/index.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../utils/imageManager')

Page({
  data: {
    userInfo: null,
    userRole: 'student',
    roleText: '普通学生',
    clubs: [],
    messages: [],
    myApplications: [],
    // 图片路径 - 暂时使用空值
    bannerImage: '',
    wechatIcon: '',
    clubsIcon: '',
    profileIcon: '',
    adminIcon: '',
    defaultLogo: '',
    showInitSetup: false
  },

  onLoad() {
    console.log('首页加载开始')
    this.initImages()
    // 若尚未登录，先跳到登录页
    if (!app.globalData.openid) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    // 优先从数据库读取已保存的昵称/头像
    this.loadUserFromDB().then(() => {
      this.refreshInitSetupFlag()
      this.loadData()
    })
  },

  async loadUserFromDB() {
    try {
      const db = wx.cloud.database()
      const res = await db.collection('users').doc(app.globalData.openid).get()
      const user = res.data || {}
      app.globalData.userInfo = { nickName: user.nickName, avatarUrl: user.avatarUrl }
      app.globalData.userRole = user.role || 'student'
      this.setData({ userInfo: app.globalData.userInfo, userRole: app.globalData.userRole })
      this.setRoleText()
    } catch (e) {
      // 回退到已缓存信息
      if (app.globalData.userInfo) {
        this.setData({ userInfo: app.globalData.userInfo, userRole: app.globalData.userRole || 'student' })
        this.setRoleText()
      }
    }
  },

  async initImages() {
    try {
      const files = [
        getImagePath('system', 'banner'),
        getImagePath('icons', 'wechat'),
        getImagePath('icons', 'clubs'),
        getImagePath('icons', 'profile'),
        getImagePath('icons', 'admin'),
        getImagePath('system', 'defaultLogo')
      ]
      const urls = await getTempFileURL(files)
      this.setData({
        bannerImage: (urls[0] && urls[0].tempFileURL) || '',
        wechatIcon: (urls[1] && urls[1].tempFileURL) || '',
        clubsIcon: (urls[2] && urls[2].tempFileURL) || '',
        profileIcon: (urls[3] && urls[3].tempFileURL) || '',
        adminIcon: (urls[4] && urls[4].tempFileURL) || '',
        defaultLogo: (urls[5] && urls[5].tempFileURL) || ''
      })
    } catch (e) {
      console.warn('首页图片初始化失败', e)
    }
  },

  onShow() {
    if (this.data.userInfo) {
      // 每次显示同步一次角色
      if (app.checkUserRole) {
        app.checkUserRole().then(u => {
          this.setData({ userRole: u.role || 'student' })
          this.setRoleText()
        }).finally(() => { this.refreshInitSetupFlag(); this.loadData() })
      } else {
        this.refreshInitSetupFlag()
        this.loadData()
      }
    }
  },

  async refreshInitSetupFlag() {
    try {
      const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'getSuperAdminCount' } })
      const total = (res && res.result && res.result.data && res.result.data.total) || 0
      // 只有系统还没有任何超级管理员时，才显示初始化卡片
      this.setData({ showInitSetup: total === 0 })
    } catch (e) {
      console.warn('获取超管数量失败', e)
      this.setData({ showInitSetup: false })
    }
  },

  // 获取用户信息
  getUserProfile() {
    console.log('点击了微信登录按钮')
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        console.log('获取用户信息成功:', res.userInfo)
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
  login(userInfo) {
    console.log('开始登录流程')
    wx.showLoading({ title: '登录中...' })
    wx.cloud.callFunction({
      name: 'login',
      data: { userInfo }
    }).then(res => {
      wx.hideLoading()
      console.log('云函数调用结果:', res)
      if (res.result && res.result.success) {
        const { openid, userInfo } = res.result.data
        app.globalData.openid = openid
        app.globalData.userInfo = userInfo
        app.globalData.userRole = userInfo.role
        this.setData({ userInfo, userRole: userInfo.role })
        this.setRoleText()
        // 登录成功后立即刷新数据
        this.loadData()
        wx.showToast({ title: '登录成功', icon: 'success' })
      } else {
        const msg = (res.result && res.result.error) || '登录失败'
        console.error('登录失败:', msg)
        wx.showToast({ title: msg, icon: 'none' })
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('云函数调用失败:', err)
      wx.showToast({ title: '网络错误，请重试', icon: 'none' })
    })
  },

  // 设置角色文本
  setRoleText() {
    const roleMap = {
      student: '普通学生',
      admin: '社团管理员',
      superAdmin: '超级管理员'
    }
    this.setData({ roleText: roleMap[this.data.userRole] || '普通学生' })
  },

  // 跳转到设置页面
  goToSetup() {
    console.log('跳转到设置页面')
    wx.navigateTo({ url: '/pages/setup/setup' })
  },

  // 加载聚合数据
  loadData() {
    console.log('开始加载数据')
    this.loadClubs()
    this.loadMessages()
    this.loadMyApplications()
  },

  // 加载社团列表
  loadClubs() {
    const db = wx.cloud.database()
    db.collection('clubs')
      .where({ status: 'active' })
      .field({ // 只获取需要的字段，减少数据传输
        name: true,
        description: true,
        logo: true,
        category: true,
        memberCount: true,
        createTime: true
      })
      .orderBy('createTime', 'desc')
      .limit(5)
      .get()
      .then(res => {
        this.setData({ clubs: res.data || [] })
      })
      .catch(err => {
        console.error('加载社团失败:', err)
        // 设置空数组，避免页面显示异常
        this.setData({ clubs: [] })
      })
  },

  // 加载消息
  loadMessages() {
    if (!app.globalData.openid) {
      console.warn('未获取到openid，跳过消息加载')
      return
    }
    const db = wx.cloud.database()
    db.collection('messages')
      .where({ toOpenid: app.globalData.openid })
      .field({ // 只获取需要的字段
        title: true,
        content: true,
        type: true,
        isRead: true,
        createTime: true
      })
      .orderBy('createTime', 'desc')
      .limit(3)
      .get()
      .then(res => {
        const messages = (res.data || []).map(msg => ({
          ...msg,
          createTime: this.formatTime(msg.createTime)
        }))
        this.setData({ messages })
        this.refreshTabbarRedDot()
      })
      .catch(err => {
        console.error('加载消息失败:', err)
        // 设置空数组，避免页面显示异常
        this.setData({ messages: [] })
      })
  },

  // 根据是否存在未读消息显示/隐藏 TabBar 红点（我的索引为2）
  refreshTabbarRedDot() {
    const db = wx.cloud.database()
    db.collection('messages')
      .where({ toOpenid: app.globalData.openid, isRead: false })
      .count()
      .then(res => {
        const hasUnread = (res && res.total) > 0
        try {
          if (hasUnread) wx.showTabBarRedDot({ index: 2 })
          else wx.hideTabBarRedDot({ index: 2 })
        } catch (e) { /* 忽略非 tabbar 页面报错 */ }
      })
      .catch(() => {})
  },

  // 加载我的申请
  loadMyApplications() {
    wx.cloud.callFunction({
      name: 'application',
      data: { action: 'getMyApplications' }
    }).then(res => {
      if (res.result && res.result.success) {
        this.setData({ myApplications: res.result.data || [] })
      }
    }).catch(err => {
      console.error('加载申请失败:', err)
    })
  },

  // 格式化时间
  formatTime(date) {
    if (!date) return ''
    const now = new Date()
    const time = new Date(date)
    const diff = now - time
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
    if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
    return Math.floor(diff / 86400000) + '天前'
  },

  // 跳转到社团详情
  goToClub(e) {
    const clubId = e.currentTarget.dataset.clubId
    wx.navigateTo({ url: `/pages/club-detail/club-detail?id=${clubId}` })
  },

  // 从首页入口跳转
  goToClubs() {
    wx.switchTab({ url: '/pages/clubs/clubs' })
  },
  goToMyApplications() {
    wx.switchTab({ url: '/pages/profile/profile' })
  }
}) 