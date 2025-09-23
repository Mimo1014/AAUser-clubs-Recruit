// pages/admin/review/review.js
const app = getApp()
const { getTempFileURL, previewImage, getImagePath } = require('../../../utils/imageManager')

Page({
  data: {
    // 用户信息
    userRole: '',
    userClubId: '',

    // 统计数据
    stats: {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0
    },

    // 申请列表
    applications: [],
    loading: false,
    hasMore: true,
    pageSize: 20,
    
    // 筛选选项
    statusOptions: [
      { value: '', label: '全部状态' },
      { value: 'pending', label: '待审核' },
      { value: 'approved', label: '已通过' },
      { value: 'rejected', label: '已拒绝' },
      { value: 'interview', label: '面试中' }
    ],
    statusIndex: 1, // 默认显示待审核

    typeOptions: [
      { value: '', label: '全部类型' },
      { value: 'member', label: '社员申请' },
      { value: 'officer', label: '干事申请' }
    ],
    typeIndex: 0,

    clubOptions: [{ _id: '', name: '全部社团' }],
    clubIndex: 0,

    // 选择状态
    selectedApps: [],
    selectedMap: {},
    isAllSelected: false,

    // 弹窗状态
    showDetailModal: false,
    showInterviewModal: false,
    showApproveModal: false,
    showRejectModal: false,
    currentApp: null,

    // 面试通知
    interviewDateTime: '',
    interviewTimestamp: 0,
    interviewLocation: '',
    interviewNote: '',
    dateTimeOptions: [],
    dateTimeIndex: [0, 0, 0],

    // 审核消息
    approveMessage: '',
    approveNote: '',
    rejectMessage: '',
    rejectNote: '',

    // 图标
    emptyIcon: '',

    // 缓存
    userMapCache: {},
    clubMapCache: {},
    userCacheTimestamp: 0,
    clubCacheTimestamp: 0,
    cacheExpiry: 5 * 60 * 1000 // 5分钟缓存
  },

  onLoad() {
    wx.setNavigationBarTitle({ title: '申请审核' })
    this.initUserInfo()
    this.initImages()
    this.initDateTime()
  },

  onShow() {
    this.loadData()
  },

  // 初始化用户信息
  async initUserInfo() {
    try {
      await app.checkUserRole()
      const userRole = app.globalData.userRole
      const openid = app.globalData.openid

      if (userRole !== 'admin' && userRole !== 'superAdmin') {
        wx.showToast({ title: '无权限访问', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }

      this.setData({ userRole })

      // 如果是普通管理员，获取其管理的社团ID
      if (userRole === 'admin') {
        const db = wx.cloud.database()
        const user = await db.collection('users').doc(openid).get()
        if (user.data && user.data.clubId) {
          this.setData({ userClubId: user.data.clubId })
        } else {
          console.error('管理员未分配社团ID')
        }
      }

      // 加载社团选项（超级管理员）
      if (userRole === 'superAdmin') {
        this.loadClubOptions()
      }

    } catch (error) {
      console.error('初始化用户信息失败:', error)
    }
  },

  // 初始化图片
  async initImages() {
    try {
      const tempUrl = await getTempFileURL(getImagePath('system', 'empty'))
      this.setData({ emptyIcon: tempUrl })
    } catch (error) {
      console.error('初始化图片失败:', error)
      // 如果云存储图片不存在，设置为空或使用默认值
      this.setData({ 
        emptyIcon: '' // 设置为空，页面会隐藏图片
      })
    }
  },

  // 初始化日期时间选择器
  initDateTime() {
    const now = new Date()
    const dates = []
    const hours = []
    const minutes = []

    // 生成未来30天
    for (let i = 0; i < 30; i++) {
      const date = new Date(now.getTime() + i * 24 * 60 * 60 * 1000)
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      dates.push(`${month}月${day}日`)
    }

    // 生成24小时
    for (let i = 8; i < 22; i++) {
      hours.push(`${String(i).padStart(2, '0')}时`)
    }

    // 生成分钟（0, 30）
    minutes.push('00分', '30分')

    this.setData({
      dateTimeOptions: [dates, hours, minutes]
    })
  },

  // 加载社团选项
  async loadClubOptions() {
    try {
      const db = wx.cloud.database()
      const clubs = await db.collection('clubs')
        .field({ name: true, _id: true })
        .where({ status: 'active' })
        .get()
      
      const clubOptions = [{ _id: '', name: '全部社团' }]
      clubs.data.forEach(club => {
        clubOptions.push(club)
      })

      this.setData({ clubOptions })
    } catch (error) {
      console.error('加载社团选项失败:', error)
    }
  },

  // 加载页面数据
  async loadData() {
    this.setData({ loading: true })
    
    try {
      // 并行加载社团选项和统计数据，但分别处理错误
      const promises = [
        this.loadClubOptions().catch(error => {
          console.error('加载社团选项失败:', error)
          return null
        }),
        this.loadStats().catch(error => {
          console.error('加载统计数据失败:', error)
          return null
        })
      ]
      
      await Promise.all(promises)
      
      // 加载申请列表
      await this.loadApplications(true).catch(error => {
        console.error('加载申请列表失败:', error)
        wx.showToast({
          title: '加载数据失败',
          icon: 'none'
        })
      })
    } catch (error) {
      console.error('页面数据加载失败:', error)
      wx.showToast({
        title: '页面初始化失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 加载申请列表
  async loadApplications(refresh = false) {
    const { statusOptions, statusIndex, typeOptions, typeIndex, clubOptions, clubIndex, userRole, userClubId, applications, pageSize } = this.data
    
    if (refresh) {
      this.setData({ applications: [], hasMore: true, selectedApps: [], selectedMap: {}, isAllSelected: false })
    }

    try {
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'getApplicationsForReview',
          status: statusOptions[statusIndex].value,
          type: typeOptions[typeIndex].value,
          clubId: userRole === 'superAdmin' ? clubOptions[clubIndex]._id : userClubId,
          offset: refresh ? 0 : applications.length,
          limit: pageSize
        }
      })

      if (result.result.success) {
        const newApps = await this.formatApplications(result.result.data)
        this.setData({
          applications: refresh ? newApps : [...applications, ...newApps],
          hasMore: newApps.length === pageSize
        })
      } else {
        console.error('云函数返回错误:', result.result.error)
      }
    } catch (error) {
      console.error('加载申请列表失败:', error)
      throw error
    }
  },

  // 格式化申请数据
  async formatApplications(apps) {
    if (!apps || apps.length === 0) return []

    // 获取申请人信息
    const openids = [...new Set(apps.map(app => app._openid))]
    const userMap = await this.getUserMap(openids)

    // 获取社团信息
    const clubIds = [...new Set(apps.map(app => app.clubId))]
    const clubMap = await this.getClubMap(clubIds)

    return Promise.all(apps.map(async app => {
      const userInfo = userMap[app._openid] || {}
      const clubInfo = clubMap[app.clubId] || {}
      
      // 获取部门名称
             const department = (clubInfo && clubInfo.departments) ? clubInfo.departments.find(d => d._id === app.departmentId) : null
       const departmentName = (department && department.name) || '未知部门'

      // 格式化时间
      const createTime = new Date(app.createTime)
      const createTimeText = `${createTime.getMonth() + 1}月${createTime.getDate()}日 ${String(createTime.getHours()).padStart(2, '0')}:${String(createTime.getMinutes()).padStart(2, '0')}`

      // 状态文本
      const statusTextMap = {
        'pending': '待审核',
        'approved': '已通过', 
        'rejected': '已拒绝',
        // 面试中仍归为"待审核"
        'interview': '待审核'
      }

      const displayStatusText = statusTextMap[app.status] || app.status

      // 获取个人照片临时链接
      let personalPhoto = ''
      if (app.personalPhoto) {
        try {
          personalPhoto = await getTempFileURL(app.personalPhoto)
        } catch (error) {
          console.error('获取照片失败:', error)
        }
      }

      const normalizedExpected = app.expectedGains || app.expectedGain || ''
      return {
        ...app,
        userInfo,
        clubInfo,
        departmentName,
        createTimeText,
        statusText: displayStatusText,
        personalPhoto,
        // 兼容旧字段与补全用户快照
        expectedGains: normalizedExpected,
        realName: app.realName || userInfo.realName || '',
        studentId: app.studentId || userInfo.studentId || '',
        phone: app.phone || userInfo.phone || '',
        major: app.major || userInfo.major || '',
        grade: app.grade || userInfo.grade || ''
      }
    }))
  },

  // 获取用户信息映射
  async getUserMap(openids) {
    if (openids.length === 0) return {}
    
    const now = Date.now()
    const { userMapCache, userCacheTimestamp, cacheExpiry } = this.data
    
    // 检查缓存是否有效
    const isCacheValid = (now - userCacheTimestamp) < cacheExpiry
    
    // 从缓存中获取已有的用户信息
    const cachedResult = {}
    const uncachedOpenids = []
    
    openids.forEach(id => {
      if (isCacheValid && userMapCache[id]) {
        cachedResult[id] = userMapCache[id]
      } else {
        uncachedOpenids.push(id)
      }
    })
    
    // 如果所有数据都在缓存中，直接返回
    if (uncachedOpenids.length === 0) {
      return cachedResult
    }
    
    try {
      const db = wx.cloud.database()
      
      // 分批查询未缓存的用户信息
      const batchSize = 20
      const allUsers = []
      
      for (let i = 0; i < uncachedOpenids.length; i += batchSize) {
        const batch = uncachedOpenids.slice(i, i + batchSize)
        try {
          const users = await db.collection('users')
            .where({ _id: db.command.in(batch) })
              .field({ nickName: true, avatarUrl: true, realName: true, studentId: true, phone: true, major: true, grade: true })
            .get()
          allUsers.push(...users.data)
        } catch (batchError) {
          console.error(`查询用户信息批次失败 (${i}-${i + batchSize}):`, batchError)
          // 继续处理其他批次
        }
      }
      
      // 更新缓存
      const newUserMapCache = { ...userMapCache }
      allUsers.forEach(user => {
        newUserMapCache[user._id] = user
      })
      
      // 只有成功获取到数据时才更新缓存时间戳
      if (allUsers.length > 0) {
        this.setData({
          userMapCache: newUserMapCache,
          userCacheTimestamp: now
        })
      }
      
      // 合并缓存结果和新查询结果
      const result = { ...cachedResult }
      allUsers.forEach(user => {
        result[user._id] = user
      })
      
      return result
    } catch (error) {
      console.error('获取用户信息失败:', error)
      // 返回已缓存的部分结果，避免完全失败
      return cachedResult
    }
  },

  // 获取社团信息映射
  async getClubMap(clubIds) {
    if (clubIds.length === 0) return {}
    
    const now = Date.now()
    const { clubMapCache, clubCacheTimestamp, cacheExpiry } = this.data
    
    // 检查缓存是否有效
    const isCacheValid = (now - clubCacheTimestamp) < cacheExpiry
    
    // 从缓存中获取已有的社团信息
    const cachedResult = {}
    const uncachedClubIds = []
    
    clubIds.forEach(id => {
      if (isCacheValid && clubMapCache[id]) {
        cachedResult[id] = clubMapCache[id]
      } else {
        uncachedClubIds.push(id)
      }
    })
    
    // 如果所有数据都在缓存中，直接返回
    if (uncachedClubIds.length === 0) {
      return cachedResult
    }
    
    try {
      const db = wx.cloud.database()
      
      // 分批查询未缓存的社团信息
      const batchSize = 20
      const allClubs = []
      
      for (let i = 0; i < uncachedClubIds.length; i += batchSize) {
        const batch = uncachedClubIds.slice(i, i + batchSize)
        try {
          const clubs = await db.collection('clubs')
            .where({ _id: db.command.in(batch) })
            .field({ // 只获取需要的字段
              name: true,
              logo: true,
              departments: true
            })
            .get()
          allClubs.push(...clubs.data)
        } catch (batchError) {
          console.error(`查询社团信息批次失败 (${i}-${i + batchSize}):`, batchError)
          // 继续处理其他批次
        }
      }
      
      // 更新缓存
      const newClubMapCache = { ...clubMapCache }
      allClubs.forEach(club => {
        newClubMapCache[club._id] = club
      })
      
      // 只有成功获取到数据时才更新缓存时间戳
      if (allClubs.length > 0) {
        this.setData({
          clubMapCache: newClubMapCache,
          clubCacheTimestamp: now
        })
      }
      
      // 合并缓存结果和新查询结果
      const result = { ...cachedResult }
      allClubs.forEach(club => {
        result[club._id] = club
      })
      
      return result
    } catch (error) {
      console.error('获取社团信息失败:', error)
      // 返回已缓存的部分结果，避免完全失败
      return cachedResult
    }
  },

  // 加载统计数据
  async loadStats() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'getReviewStats',
          clubId: this.data.userRole === 'superAdmin' ? '' : this.data.userClubId
        }
      })

      if (result.result.success) {
        this.setData({ stats: result.result.data })
      }
    } catch (error) {
      console.error('加载统计数据失败:', error)
    }
  },

  // 清除缓存
  clearCache() {
    this.setData({
      userMapCache: {},
      clubMapCache: {},
      userCacheTimestamp: 0,
      clubCacheTimestamp: 0
    })
  },

  // 状态筛选改变
  onStatusChange(e) {
    const statusIndex = parseInt(e.detail.value)
    this.setData({ statusIndex })
    this.clearCache() // 清除缓存确保数据一致性
    this.loadApplications(true)
  },

  // 类型筛选改变
  onTypeChange(e) {
    const typeIndex = parseInt(e.detail.value)
    this.setData({ typeIndex })
    this.clearCache() // 清除缓存确保数据一致性
    this.loadApplications(true)
  },

  // 社团筛选改变
  onClubChange(e) {
    const clubIndex = parseInt(e.detail.value)
    this.setData({ clubIndex })
    this.clearCache() // 清除缓存确保数据一致性
    this.loadApplications(true)
  },

  // 选择操作
  onSelectAllChange(e) {
    const { applications } = this.data
    const isAllSelected = e.detail.value.includes('all')
    const selectedApps = isAllSelected ? applications.map(app => String(app._id)) : []
    this.setData({ isAllSelected, selectedApps })
  },

  // 勾选单条
  onToggleItem(e) {
    const id = String(e.currentTarget.dataset.id)
    const selectedMap = { ...(this.data.selectedMap || {}) }
    selectedMap[id] = !selectedMap[id]

    const selectedApps = Object.keys(selectedMap).filter(k => selectedMap[k])
    const isAllSelected = selectedApps.length > 0 && selectedApps.length === this.data.applications.length
    this.setData({ selectedMap, selectedApps, isAllSelected })
  },

  // 全选/取消全选
  onToggleSelectAll() {
    const { applications, isAllSelected } = this.data
    if (isAllSelected) {
      this.setData({ selectedMap: {}, selectedApps: [], isAllSelected: false })
    } else {
      const selectedMap = {}
      applications.forEach(a => { selectedMap[String(a._id)] = true })
      const selectedApps = applications.map(a => String(a._id))
      this.setData({ selectedMap, selectedApps, isAllSelected: true })
    }
  },

  clearSelection() {
    this.setData({ selectedApps: [], selectedMap: {}, isAllSelected: false })
  },

  // 批量操作
  batchApprove() {
    this.batchReview('approved', '批量通过')
  },

  batchReject() {
    this.batchReview('rejected', '批量拒绝')
  },

  async batchReview(status, title) {
    const { selectedApps } = this.data
    
    if (selectedApps.length === 0) {
      wx.showToast({ title: '请先选择申请', icon: 'none' })
      return
    }

    wx.showModal({
      title: title,
      content: `确定要${title}选中的 ${selectedApps.length} 个申请吗？\n\n将使用系统默认消息通知申请人。`,
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '处理中...' })
            
            await Promise.all(selectedApps.map(appId => 
              wx.cloud.callFunction({
                name: 'application',
                data: {
                  action: 'review',
                  applicationId: appId,
                  status: status,
                  reviewNote: `批量${status === 'approved' ? '通过' : '拒绝'}`,
                  customMessage: '' // 空字符串将使用默认消息
                }
              })
            ))

            wx.hideLoading()
            wx.showToast({ title: `${title}成功`, icon: 'success' })
            this.clearSelection()
            this.loadData()
            
          } catch (error) {
            wx.hideLoading()
            console.error('批量操作失败:', error)
            wx.showToast({ title: '操作失败', icon: 'none' })
          }
        }
      }
    })
  },

  // 快速操作
  quickApprove(e) {
    const appId = e.currentTarget.dataset.appId
    const app = this.data.applications.find(item => item._id === appId)
    if (app) {
      this.setData({ currentApp: app })
      this.showApproveModal({ currentTarget: { dataset: { appId } } })
    }
  },

  quickReject(e) {
    const appId = e.currentTarget.dataset.appId
    // 找到对应的申请数据
    const app = this.data.applications.find(item => item._id === appId)
    if (app) {
      this.setData({ currentApp: app })
      this.showRejectModal({ currentTarget: { dataset: { appId } } })
    }
  },

  // 详情弹窗
  viewAppDetail(e) {
    const app = e.currentTarget.dataset.app
    wx.navigateTo({
      url: '/pages/admin/app-detail/app-detail',
      success: (res) => {
        const channel = res.eventChannel
        channel && channel.emit('appData', app)
      }
    })
  },

  hideDetailModal() {
    this.setData({ showDetailModal: false })
  },

  stopPropagation() {
    // 阻止事件冒泡
  },

  // 详情弹窗中的审核操作
  showApproveModal(e) {
    const appId = e.currentTarget.dataset.appId
    // 设置默认通过消息
    const defaultMessage = `恭喜您！经过审核，您的${this.data.currentApp.type === 'member' ? '社员' : '干事'}申请已通过。欢迎加入${this.data.currentApp.clubInfo.name}！`
    
    this.setData({
      showApproveModal: true,
      approveMessage: defaultMessage,
      approveNote: ''
    })
  },

  hideApproveModal() {
    this.setData({ 
      showApproveModal: false,
      approveMessage: '',
      approveNote: ''
    })
  },

  showRejectModal(e) {
    const appId = e.currentTarget.dataset.appId
    // 设置默认拒绝消息
    const defaultMessage = `很抱歉，经过审核，您的${this.data.currentApp.type === 'member' ? '社员' : '干事'}申请未能通过。感谢您对${this.data.currentApp.clubInfo.name}的关注。`
    
    this.setData({
      showRejectModal: true,
      rejectMessage: defaultMessage,
      rejectNote: ''
    })
  },

  hideRejectModal() {
    this.setData({ 
      showRejectModal: false,
      rejectMessage: '',
      rejectNote: ''
    })
  },

  // 消息输入事件
  onApproveMessageInput(e) {
    this.setData({ approveMessage: e.detail.value })
  },

  onApproveNoteInput(e) {
    this.setData({ approveNote: e.detail.value })
  },

  onRejectMessageInput(e) {
    this.setData({ rejectMessage: e.detail.value })
  },

  onRejectNoteInput(e) {
    this.setData({ rejectNote: e.detail.value })
  },

  // 确认通过申请
  async confirmApprove() {
    const { currentApp, approveMessage, approveNote } = this.data
    
    if (!approveMessage.trim()) {
      wx.showToast({ title: '请输入通过原因', icon: 'none' })
      return
    }

    try {
      wx.showLoading({ title: '处理中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'review',
          applicationId: currentApp._id,
          status: 'approved',
          reviewNote: approveNote.trim(),
          customMessage: approveMessage.trim()
        }
      })

      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({ title: '操作成功', icon: 'success' })
        this.hideApproveModal()
        this.hideDetailModal()
        this.loadData()
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('审核失败:', error)
      wx.showToast({ title: error.message || '操作失败', icon: 'none' })
    }
  },

  // 确认拒绝申请
  async confirmReject() {
    const { currentApp, rejectMessage, rejectNote } = this.data
    
    if (!rejectMessage.trim()) {
      wx.showToast({ title: '请输入拒绝原因', icon: 'none' })
      return
    }

    try {
      wx.showLoading({ title: '处理中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'review',
          applicationId: currentApp._id,
          status: 'rejected',
          reviewNote: rejectNote.trim(),
          customMessage: rejectMessage.trim()
        }
      })

      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({ title: '操作成功', icon: 'success' })
        this.hideRejectModal()
        this.hideDetailModal()
        this.loadData()
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('审核失败:', error)
      wx.showToast({ title: error.message || '操作失败', icon: 'none' })
    }
  },

  // 面试通知
  sendInterview(e) {
    const app = e.currentTarget.dataset.app
    this.setData({
      currentApp: app,
      showInterviewModal: true,
      interviewDateTime: '',
      interviewLocation: '',
      interviewNote: ''
    })
  },

  showInterviewModal() {
    this.setData({ showInterviewModal: true })
  },

  hideInterviewModal() {
    this.setData({ showInterviewModal: false })
  },

  onDateTimeChange(e) {
    const [dateIndex, hourIndex, minuteIndex] = e.detail.value
    const { dateTimeOptions } = this.data
    
    const dateText = dateTimeOptions[0][dateIndex]
    const hourText = dateTimeOptions[1][hourIndex]  
    const minuteText = dateTimeOptions[2][minuteIndex]
    
    const interviewDateTime = `${dateText} ${hourText}${minuteText}`

    // 解析成年月日时分的时间戳（默认使用当前年份）
    const now = new Date()
    const year = now.getFullYear()
    const m = parseInt(dateText.split('月')[0], 10)
    const d = parseInt(dateText.split('月')[1], 10)
    const hh = parseInt(hourText, 10)
    const mm = parseInt(minuteText, 10)
    const ts = new Date(year, m - 1, d, hh, mm).getTime()
    
    this.setData({
      dateTimeIndex: e.detail.value,
      interviewDateTime,
      interviewTimestamp: ts
    })
  },

  onLocationInput(e) {
    this.setData({ interviewLocation: e.detail.value })
  },

  onNoteInput(e) {
    this.setData({ interviewNote: e.detail.value })
  },

  async sendInterviewNotice() {
    const { currentApp, interviewDateTime, interviewLocation, interviewNote } = this.data
    
    if (!interviewDateTime) {
      wx.showToast({ title: '请选择面试时间', icon: 'none' })
      return
    }
    
    if (!interviewLocation.trim()) {
      wx.showToast({ title: '请输入面试地点', icon: 'none' })
      return
    }

    try {
      wx.showLoading({ title: '发送中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'sendInterview',
          applicationId: currentApp._id,
          interviewTime: this.data.interviewTimestamp || Date.now(),
          interviewLocation: interviewLocation.trim(),
          interviewNote: interviewNote.trim()
        }
      })

      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({ title: '面试通知发送成功', icon: 'success' })
        this.hideInterviewModal()
        this.hideDetailModal()
        this.loadData()
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('发送面试通知失败:', error)
      wx.showToast({ title: error.message || '发送失败', icon: 'none' })
    }
  },

  // 照片预览
  previewPhoto(e) {
    const url = e.currentTarget.dataset.url
    previewImage(url)
  },

  // 加载更多
  loadMore() {
    this.loadApplications(false)
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh()
    })
  }
}) 