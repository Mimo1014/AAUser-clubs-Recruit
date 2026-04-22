// pages/profile/profile.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../utils/imageManager')
const { checkLogin } = require('../../utils/auth')
const { globalCache } = require('../../utils/cache-manager')

// 消息缓存键
const MESSAGE_CACHE_KEY = 'profile_messages'
const MESSAGE_CACHE_TTL = 60000 // 1分钟缓存

Page({
  data: {
    userInfo: {},
    roleText: '普通学生',
    role: 'student',
    applications: [],
    messages: [],
    loading: true,
    isGuest: false, // 是否是游客模式
    // 动态资源
    emptyIcon: '',
    adminIcon: '',
    defaultAvatar: '',
    defaultLogo: ''
  },

  onLoad() {
    this.initImages()
    // 检查是否登录
    if (checkLogin()) {
      this.setData({ isGuest: false })
      this.loadUserInfo()
    } else {
      // 游客模式
      this.setData({ 
        isGuest: true,
        loading: false 
      })
    }
  },

  async initImages() {
    try {
      const files = [
        getImagePath('system', 'empty'),
        getImagePath('icons', 'admin'),
        getImagePath('system', 'defaultAvatar'),
        getImagePath('system', 'defaultLogo')
      ]
      const urls = await getTempFileURL(files)
      this.setData({
        emptyIcon: (urls[0] && urls[0].tempFileURL) || '',
        adminIcon: (urls[1] && urls[1].tempFileURL) || '',
        defaultAvatar: (urls[2] && urls[2].tempFileURL) || '',
        defaultLogo: (urls[3] && urls[3].tempFileURL) || ''
      })
    } catch (e) {
      console.warn('初始化图片失败', e)
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setSelected(2)
    }

    // 重新检查登录状态
    if (checkLogin()) {
      this.setData({ isGuest: false })
      if (this.data.userInfo._openid || this.data.userInfo.nickName) {
        this.loadData()
      }
      // 同步角色
      const app = getApp()
      if (app.checkUserRole) {
        app.checkUserRole().then(u => {
          this.setData({ role: u.role || app.globalData.userRole || 'student' })
          this.setRoleText()
        })
      }
    } else {
      // 游客模式
      this.setData({ isGuest: true })
    }
  },

  // 加载用户信息（使用微信昵称与头像）
  loadUserInfo() {
    const app = getApp()
    if (app.globalData.userInfo) {
      const ui = app.globalData.userInfo
      this.setData({
        userInfo: { nickName: ui.nickName, avatarUrl: ui.avatarUrl },
        role: app.globalData.userRole || 'student'
      })
      this.setRoleText()
      this.loadData()
      // 若缺少头像或昵称，尝试刷新一次
      if (!ui.nickName || !ui.avatarUrl) this.refreshWeChatProfile()
    } else {
      // 未登录，尝试获取一次微信资料；如果失败则回到首页
      this.refreshWeChatProfile(true)
    }
  },

  // 刷新一次微信资料
  refreshWeChatProfile(redirectIfFail = false) {
    wx.getUserProfile({
      desc: '用于显示头像和昵称',
      success: (res) => {
        const app = getApp()
        app.globalData.userInfo = res.userInfo
        this.setData({ userInfo: { nickName: res.userInfo.nickName, avatarUrl: res.userInfo.avatarUrl } })
        this.loadData()
      },
      fail: () => {
        if (redirectIfFail) {
          wx.switchTab({ url: '/pages/index/index' })
        }
      }
    })
  },

  // 设置角色文本
  setRoleText() {
    const roleMap = {
      'student': '普通学生',
      'admin': '社团管理员',
      'superAdmin': '超级管理员'
    }
    this.setData({ roleText: roleMap[this.data.role] || '普通学生' })
  },

  // 加载数据
  loadData() {
    this.setData({ loading: true })
    Promise.all([
      this.loadApplications(),
      this.loadMessages()
    ]).finally(() => {
      this.setData({ loading: false })
    })
  },

  // 加载申请记录
  loadApplications() {
    return wx.cloud.callFunction({
      name: 'application',
      data: {
        action: 'getMyApplications'
      }
    }).then(res => {
      if (res.result.success) {
        const applications = res.result.data.map(app => {
          let departmentName = '未知部门'
          let assignedDepartmentName = '' // 分配的部门名称
          let secondaryDepartmentName = '' // 第二志愿部门名称
          
          if (app.clubInfo && app.clubInfo.departments) {
            const departments = app.clubInfo.departments
            
            // 获取第一志愿部门名称
            const department = departments.find(dept => 
              dept.id === app.primaryDepartmentId || 
              dept._id === app.departmentId || 
              dept.id === app.departmentId
            )
            if (department) {
              departmentName = department.name
            }
            
            // 获取第二志愿部门名称
            if (app.secondaryDepartmentId) {
              const secondDept = departments.find(dept => 
                dept.id === app.secondaryDepartmentId || 
                dept._id === app.secondaryDepartmentId
              )
              if (secondDept) {
                secondaryDepartmentName = secondDept.name
              }
            }
            
            // 获取分配的部门名称（已通过的申请才有）
            if (app.assignedDepartmentId) {
              const assignedDept = departments.find(dept => 
                dept.id === app.assignedDepartmentId || 
                dept._id === app.assignedDepartmentId ||
                dept.departmentId === app.assignedDepartmentId ||
                dept.name === app.assignedDepartmentId
              )
              if (assignedDept) {
                assignedDepartmentName = assignedDept.name
              }
            }
          }
          
          const time = app.createTime || app.updateTime || app.reviewTime || null
          const formattedTime = time ? this.formatTime(time) : '--'
          
          return {
            ...app,
            departmentName,
            secondaryDepartmentName,
            assignedDepartmentName, // 最终分配的部门
            displayTime: time,
            formattedTime
          }
        })
        this.setData({ applications })
      }
    }).catch(err => {
      console.error('加载申请记录失败:', err)
    })
  },

  // 加载消息
  async loadMessages() {
    try {
      // ✅ 优化：添加消息缓存，减少频繁查询
      const cacheKey = `${MESSAGE_CACHE_KEY}_${app.globalData.openid}`
      let messages = globalCache.get(cacheKey)
      
      if (!messages) {
        const db = wx.cloud.database()
        const _ = db.command
        const res = await db.collection('messages')
          .where(_.or([
            { toOpenid: app.globalData.openid },
            { fromOpenid: app.globalData.openid }
          ]))
          .orderBy('createTime', 'desc')
          .limit(20)
          .get()
        
        messages = res.data || []
        
        // 缓存消息列表（1分钟）
        globalCache.set(cacheKey, messages, MESSAGE_CACHE_TTL)
      }
      
      const list = messages.map(m => ({ ...m, isSentByMe: m.fromOpenid === app.globalData.openid }))
      this.setData({ messages: list })
      
      // 仅对收件箱未读进行已读标记
      this.markDisplayedMessagesAsRead(list.filter(m => !m.isSentByMe))
      this.refreshTabbarRedDot()
    } catch (err) {
      console.error('加载消息失败:', err)
    }
  },

  // 将当前列表中未读消息标记为已读（仅限当前展示的条目）
  markDisplayedMessagesAsRead(list) {
    if (!Array.isArray(list) || list.length === 0) return
    const db = wx.cloud.database()
    const _ = db.command
    const unreadIds = list.filter(m => m && m._id && !m.isRead && m.toOpenid === app.globalData.openid).map(m => m._id)
    if (unreadIds.length === 0) return

    db.collection('messages')
      .where({ _id: _.in(unreadIds) })
      .update({ data: { isRead: true } })
      .then(() => {
        const updated = (this.data.messages || []).map(m => unreadIds.includes(m._id) ? { ...m, isRead: true } : m)
        this.setData({ messages: updated })
      })
      .catch(e => console.warn('标记已读失败（稍后可重试）', e))
  },

  // 删除消息（仅允许删除收到的消息）
  onDeleteMessage(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    const msg = (this.data.messages || []).find(m => m._id === id)
    if (msg && msg.fromOpenid === app.globalData.openid) {
      wx.showToast({ title: '已发送的消息无法从此删除', icon: 'none' })
      return
    }

    wx.showModal({
      title: '删除消息',
      content: '确定要删除这条消息吗？',
      success: (res) => {
        if (!res.confirm) return
        const db = wx.cloud.database()
        db.collection('messages').doc(id).remove().then(() => {
          this.setData({ messages: (this.data.messages || []).filter(m => m._id !== id) })
          this.refreshTabbarRedDot()
          
          // ✅ 清除消息缓存，确保下次加载最新数据
          const cacheKey = `${MESSAGE_CACHE_KEY}_${app.globalData.openid}`
          globalCache.delete(cacheKey)
          
          wx.showToast({ title: '已删除' })
        }).catch(() => wx.showToast({ title: '删除失败', icon: 'none' }))
      }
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
        } catch (e) { /* 非 tabbar 页面调用可能报错，忽略 */ }
      })
      .catch(() => {})
  },

  // 获取状态文本
  getStatusText(status, type) {
    const statusMap = {
      'pending': '待审核',
      'approved': type === 'member' ? '已加入' : '已通过',
      'rejected': '已拒绝',
      'interview': '待面试'
    }
    return statusMap[status] || '未知状态'
  },

  // 格式化时间
  formatTime(date) {
    if (!date) return ''

    let time
    if (date instanceof Date) {
      time = date
    } else if (typeof date === 'string' || typeof date === 'number') {
      time = new Date(date)
    } else if (date && typeof date === 'object') {
      if (date.$date) {
        time = new Date(date.$date)
      } else if (typeof date.toDate === 'function') {
        try { time = date.toDate() } catch (_) { time = null }
      } else if (typeof date.seconds === 'number') {
        time = new Date(date.seconds * 1000)
      }
    }

    if (!time || isNaN(time.getTime())) return ''

    const year = time.getFullYear()
    const month = String(time.getMonth() + 1).padStart(2, '0')
    const day = String(time.getDate()).padStart(2, '0')
    const hours = String(time.getHours()).padStart(2, '0')
    const minutes = String(time.getMinutes()).padStart(2, '0')
    
    return `${year}-${month}-${day} ${hours}:${minutes}`
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadData()
    wx.stopPullDownRefresh()
  },

  // 点击消息，标记为已读
  onTapMessage(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    const db = wx.cloud.database()
    db.collection('messages').doc(id).update({ data: { isRead: true } })
      .then(() => {
        const updated = (this.data.messages || []).map(m => m._id === id ? { ...m, isRead: true } : m)
        this.setData({ messages: updated })
        this.refreshTabbarRedDot()
      })
      .catch(() => {})
  },
  
  // 跳转到登录页
  goToLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  }
}) 