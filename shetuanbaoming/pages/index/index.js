// pages/index/index.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../utils/imageManager')
const { CacheUtils } = require('../../utils/cache-manager')

Page({
  data: {
    userInfo: null,
    userRole: 'student',
    roleText: '普通学生',
    clubs: [],
    messages: [],
    myApplications: [],
    myJoinedClubs: [], // 已加入的社团列表
    // 轮播图配置
    bannerList: [],
    bannerInterval: 5000, // 自动切换时间间隔（毫秒）
    bannerDuration: 500,  // 滑动动画时长（毫秒）
    // 图片路径 - 暂时使用空值
    bannerImage: '',
    wechatIcon: '',
    clubsIcon: '',
    profileIcon: '',
    adminIcon: '',
    assistantIcon: '',
    defaultLogo: '',
    showInitSetup: false
  },

  onLoad() {
    console.log('首页加载开始')
    this.initImages()
    
    // 游客模式优先：允许用户先浏览，不强制登录
    if (app.globalData.openid) {
      // 已登录用户：从数据库读取完整信息
      this.loadUserFromDB().then(() => {
        this.refreshInitSetupFlag()
        this.loadData()
      })
    } else {
      // 游客模式：直接加载可浏览的内容
      this.setData({ 
        userInfo: null,
        userRole: 'guest' // 标记为游客
      })
      this.loadData() // 加载社团列表等公开内容
    }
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
        'cloud://cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336/images/system/banner.jpg',
        getImagePath('icons', 'wechat'),
        getImagePath('icons', 'clubs'),
        getImagePath('icons', 'profile'),
        getImagePath('icons', 'admin'),
        getImagePath('icons', 'search'),
        getImagePath('system', 'defaultLogo')
      ]
      const urls = await getTempFileURL(files)
      
      const bannerImageUrl = (urls[0] && urls[0].tempFileURL) || ''
      
      // 只使用一张固定的banner图
      const bannerList = [
        {
          id: 1,
          image: bannerImageUrl,
          title: '百团大战',
          subtitle: '发现你的兴趣，找到你的归属',
          mode: 'aspectFill',
          showOverlay: true
        }
      ]
      
      this.setData({
        bannerImage: bannerImageUrl,
        bannerList: bannerList,
        wechatIcon: (urls[1] && urls[1].tempFileURL) || '',
        clubsIcon: (urls[2] && urls[2].tempFileURL) || '',
        profileIcon: (urls[3] && urls[3].tempFileURL) || '',
        adminIcon: (urls[4] && urls[4].tempFileURL) || '',
        assistantIcon: (urls[5] && urls[5].tempFileURL) || '',
        defaultLogo: (urls[6] && urls[6].tempFileURL) || ''
      })
    } catch (e) {
      console.warn('首页图片初始化失败', e)
      // 即使加载失败，也提供默认的轮播图数据
      this.setData({
        bannerList: [
          {
            id: 1,
            image: '',
            title: '百团大战',
            subtitle: '发现你的兴趣，找到你的归属',
            mode: 'aspectFill',
            showOverlay: true
          }
        ]
      })
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setSelected(0)
    }

    // 检测登录状态变化
    const wasGuest = !this.data.userInfo  // 之前是游客
    const isLoggedIn = !!app.globalData.openid  // 现在已登录
    
    if (wasGuest && isLoggedIn) {
      // 从游客变为已登录，重新加载用户信息
      this.loadUserFromDB().then(() => {
        this.refreshInitSetupFlag()
        this.loadData()
      })
    } else if (this.data.userInfo) {
      // 已登录用户：每次显示同步一次角色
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

  /**
   * 轮播图点击预览
   */
  onBannerTap(e) {
    const index = e.currentTarget.dataset.index
    const bannerList = this.data.bannerList
    
    // 提取所有图片URL（过滤掉空的）
    const imageUrls = bannerList
      .map(item => item.image)
      .filter(url => url)
    
    // 如果没有有效图片，不执行预览
    if (imageUrls.length === 0) {
      return
    }
    
    // 当前点击的图片URL
    const currentUrl = bannerList[index]?.image
    
    // 调用微信预览图片API
    wx.previewImage({
      current: currentUrl,  // 当前显示的图片
      urls: imageUrls       // 所有图片列表
    })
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
  async loadClubs() {
    try {
      // ✅ 优化：使用缓存获取社团列表，减少数据库调用
      const clubs = await CacheUtils.getCachedClubs()
      
      // 只取前5个最新社团
      const topClubs = clubs.slice(0, 5)
      
      this.setData({ clubs: topClubs })
    } catch (err) {
      console.error('加载社团失败:', err)
      // 设置空数组，避免页面显示异常
      this.setData({ clubs: [] })
    }
  },

  // 加载消息（仅登录用户）
  loadMessages() {
    if (!app.globalData.openid) {
      // 游客模式：不加载消息
      this.setData({ messages: [] })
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

  // 加载我的申请（仅登录用户）
  loadMyApplications() {
    if (!app.globalData.openid) {
      // 游客模式：不加载申请记录
      this.setData({ myApplications: [], myJoinedClubs: [] })
      return
    }
    
    wx.cloud.callFunction({
      name: 'application',
      data: { action: 'getMyApplications' }
    }).then(res => {
      if (res.result && res.result.success) {
        const allApplications = res.result.data || []
        
        // 筛选已通过的申请，提取社团和部门信息
        const joinedClubs = allApplications
          .filter(app => app.status === 'approved')
          .map(app => {
            // 获取分配的部门名称
            let departmentName = '未分配'
            
            if (app.clubInfo && app.clubInfo.departments) {
              const departments = app.clubInfo.departments
              
              // 优先使用分配的部门（最重要）
              if (app.assignedDepartmentId) {
                const assignedDept = departments.find(d => 
                  d.id === app.assignedDepartmentId || 
                  d._id === app.assignedDepartmentId ||
                  d.departmentId === app.assignedDepartmentId ||
                  d.name === app.assignedDepartmentId
                )
                if (assignedDept) {
                  departmentName = assignedDept.name
                }
              } else {
                // 兼容旧数据，使用第一志愿部门
                const targetDeptId = app.primaryDepartmentId || app.departmentId
                if (targetDeptId) {
                  const primaryDept = departments.find(d => 
                    d.id === targetDeptId || 
                    d._id === targetDeptId ||
                    d.departmentId === targetDeptId ||
                    d.name === targetDeptId
                  )
                  if (primaryDept) {
                    departmentName = primaryDept.name
                  }
                }
              }
            }
            
            return {
              clubId: app.clubId,
              clubName: app.clubInfo?.name || '未知社团',
              clubLogo: app.clubInfo?.logo || '',
              departmentName: departmentName,
              type: app.type, // member 或 officer
              typeText: app.type === 'member' ? '社员' : '干事'
            }
          })
        
        this.setData({ 
          myApplications: allApplications,
          myJoinedClubs: joinedClubs
        })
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
  },

  // 跳转到团团助手
  goToAssistant() {
    wx.navigateTo({ url: '/pages/ai-assistant/ai-assistant' })
  },
  
  // 跳转到登录页
  goToLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  }
}) 