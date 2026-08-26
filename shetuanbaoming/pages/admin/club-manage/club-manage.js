// pages/admin/club-manage/club-manage.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../../utils/imageManager')
const { globalCache } = require('../../../utils/cache-manager')

Page({
  data: {
    clubs: [],
    filteredClubs: [],
    searchKeyword: '',
    selectedStatus: '全部',
    statusTabs: ['全部', '活跃', '禁用'],
    statusMap: {
      'active': '活跃',
      'inactive': '禁用',
      'pending': '待审核'
    },
    loading: true,
    userRole: 'student',
    userOpenid: '',
    userClubId: '', // 添加用户所管理的社团ID
    hasFirstShowRefreshed: false,
    // 图片资源
    searchIcon: '',
    emptyIcon: '',
    defaultLogo: ''
  },

  onLoad() {
    this.initUserInfo()
    this.initImages()
    // this.loadClubs()
  },

  
  onShow() {
    // 第一次进入页面时强制刷新一次，后续优先使用缓存
    if (!this.data.hasFirstShowRefreshed) {
      this.setData({ hasFirstShowRefreshed: true })
      this.loadClubs(true)
      return
    }

    // 页面再次显示时优先使用缓存，只有缓存失效或手动刷新才重新请求
    this.loadClubs()
  },

  // 初始化用户信息
  initUserInfo() {
    const userRole = app.globalData.userRole || 'student'
    const userOpenid = app.globalData.openid || ''
    
    this.setData({
      userRole: userRole,
      userOpenid: userOpenid
    })

    // 权限检查
    if (userRole === 'student') {
      wx.showToast({
        title: '无权限访问',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }
  },

  // 初始化图片
  async initImages() {
    try {
      const imageFiles = [
        getImagePath('icons', 'search'),
        getImagePath('system', 'empty'),
        getImagePath('system', 'defaultLogo')
      ]

      const tempUrls = await getTempFileURL(imageFiles)
      
      this.setData({
        searchIcon: tempUrls[0]?.tempFileURL || '',
        emptyIcon: tempUrls[1]?.tempFileURL || '',
        defaultLogo: tempUrls[2]?.tempFileURL || ''
      })
    } catch (error) {
      console.error('初始化图片失败:', error)
    }
  },

  // 加载社团列表 - 使用缓存优化
  async loadClubs(forceRefresh = false) {
    this.setData({ loading: true })
    
    try {
      // 检查用户角色
      const userRole = this.data.userRole
      const userOpenid = this.data.userOpenid
      
      // 根据角色确定缓存key
      const cacheKey = userRole === 'admin' 
        ? `clubs_manage_admin_${userOpenid}` 
        : 'clubs_manage_all'
      
      // 尝试从缓存获取（如果不强制刷新）
      if (!forceRefresh) {
        const cachedData = globalCache.get(cacheKey)
        if (cachedData) {
          // 重新计算 canEdit 权限（防止角色变化导致权限不正确）
          const clubsWithUpdatedPermissions = cachedData.clubs.map(club => ({
            ...club,
            displayLogo: club.logo || '',
            canEdit: userRole === 'superAdmin' || 
                     (userRole === 'admin' && club._id === cachedData.userClubId)
          }))
          
          this.setData({
            clubs: clubsWithUpdatedPermissions,
            filteredClubs: clubsWithUpdatedPermissions,
            userClubId: cachedData.userClubId || '',
            loading: false
          })
          this.filterClubs()
          return
        }
      }

      // 缓存未命中，从数据库加载
      const result = await this.loadClubsFromDB()
      
      // 存入缓存（3分钟有效期，因为管理数据变化较频繁）
      globalCache.set(cacheKey, result, 180000)
      
      this.setData({
        clubs: result.clubs,
        filteredClubs: result.clubs,
        userClubId: result.userClubId || '',
        loading: false
      })
      
      this.filterClubs()
    } catch (error) {
      console.error('加载社团列表失败:', error)
      this.setData({ loading: false })
      
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      })
    }
  },

  // 从数据库加载社团数据
  async loadClubsFromDB() {
    const db = wx.cloud.database()
    const MAX_LIMIT = 20 // 小程序端单次查询最大限制为20条

    // 根据用户角色过滤数据
    let userClubId = null
    let whereCondition = {}
    
    if (this.data.userRole === 'admin') {
      // 社团管理员只能看到自己管理的社团
      const user = await db.collection('users').doc(this.data.userOpenid).get()
      if (user.data && user.data.clubId) {
        userClubId = user.data.clubId
        whereCondition = { _id: user.data.clubId }
      } else {
        // 如果用户没有分配社团，返回空列表
        return { clubs: [], userClubId: null }
      }
    }

    // 先获取总数
    const countRes = await db.collection('clubs').where(whereCondition).count()
    const total = countRes.total

    // 分批获取所有社团
    let allClubs = []
    const batchTimes = Math.ceil(total / MAX_LIMIT)

    for (let i = 0; i < batchTimes; i++) {
      const res = await db.collection('clubs')
        .where(whereCondition)
        .orderBy('createTime', 'desc')
        .skip(i * MAX_LIMIT)
        .limit(MAX_LIMIT)
        .get()
      
      allClubs = allClubs.concat(res.data || [])
    }
    
    // 批量获取所有社团的统计信息
    const allStats = await this.getAllClubsStats(allClubs.map(c => c._id))
    
    // 合并社团数据和统计信息
    const currentUserRole = this.data.userRole
    const clubsWithStats = allClubs.map(club => {
      const stats = allStats[club._id] || {
        applicationCount: 0,
        pendingCount: 0,
        memberCount: 0
      }
      return {
        ...club,
        ...stats,
        displayLogo: club.logo || '',
        departmentCount: club.departments ? club.departments.length : 0,
        // 添加权限标识，方便前端判断是否可编辑
        canEdit: currentUserRole === 'superAdmin' || 
                 (currentUserRole === 'admin' && club._id === userClubId)
      }
    })

    return {
      clubs: clubsWithStats,
      userClubId: userClubId
    }
  },

  // 批量获取所有社团的统计信息（优化版本，避免频繁请求）
  async getAllClubsStats(clubIds) {
    try {
      const db = wx.cloud.database()
      const _ = db.command
      const MAX_LIMIT = 20
      
      // 初始化所有社团的统计
      const statsMap = {}
      clubIds.forEach(id => {
        statsMap[id] = {
          applicationCount: 0,
          pendingCount: 0,
          memberCount: 0
        }
      })
      
      // 先获取申请总数
      const countRes = await db.collection('applications')
        .where({
          clubId: _.in(clubIds)
        })
        .count()
      
      const total = countRes.total
      
      // 分批获取所有申请记录
      const batchTimes = Math.ceil(total / MAX_LIMIT)
      let allApplications = []
      
      for (let i = 0; i < batchTimes; i++) {
        const res = await db.collection('applications')
          .where({
            clubId: _.in(clubIds)
          })
          .field({
            clubId: true,
            status: true
          })
          .skip(i * MAX_LIMIT)
          .limit(MAX_LIMIT)
          .get()
        
        allApplications = allApplications.concat(res.data || [])
      }
      
      // 遍历申请记录进行统计
      allApplications.forEach(app => {
        if (statsMap[app.clubId]) {
          statsMap[app.clubId].applicationCount++
          if (app.status === 'pending') {
            statsMap[app.clubId].pendingCount++
          }
          if (app.status === 'approved' || app.status === 'interview') {
            statsMap[app.clubId].memberCount++
          }
        }
      })
      
      return statsMap
    } catch (error) {
      console.error('批量获取社团统计失败:', error)
      // 返回空统计
      const emptyStats = {}
      clubIds.forEach(id => {
        emptyStats[id] = {
          applicationCount: 0,
          pendingCount: 0,
          memberCount: 0
        }
      })
      return emptyStats
    }
  },

  // 获取单个社团统计信息（保留用于单独刷新）
  async getClubStats(clubId) {
    try {
      const db = wx.cloud.database()
      const coll = db.collection('applications')

      const [totalRes, pendingRes, approvedRes] = await Promise.all([
        coll.where({ clubId }).count(),
        coll.where({ clubId, status: 'pending' }).count(),
        coll.where({ clubId, status: db.command.in(['approved', 'interview']) }).count()
      ])

      return {
        applicationCount: totalRes.total || 0,
        pendingCount: pendingRes.total || 0,
        memberCount: approvedRes.total || 0
      }
    } catch (error) {
      console.error('获取社团统计失败:', error)
      return {
        applicationCount: 0,
        pendingCount: 0,
        memberCount: 0
      }
    }
  },

  // 社团Logo加载失败时回退为空白占位图，不影响其他文字信息显示
  onLogoError(e) {
    const clubId = e.currentTarget.dataset.clubId
    if (!clubId) return

    const updateDisplayLogo = list => (list || []).map(club => {
      if (club._id !== clubId) return club
      return {
        ...club,
        displayLogo: ''
      }
    })

    this.setData({
      clubs: updateDisplayLogo(this.data.clubs),
      filteredClubs: updateDisplayLogo(this.data.filteredClubs)
    })
  },

  // 搜索社团
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    })
    this.filterClubs()
  },

  // 切换状态筛选
  onStatusChange(e) {
    const status = e.currentTarget.dataset.status
    this.setData({
      selectedStatus: status
    })
    this.filterClubs()
  },

  // 过滤社团
  filterClubs() {
    const { clubs, searchKeyword, selectedStatus } = this.data
    let filtered = clubs

    // 按状态过滤
    if (selectedStatus !== '全部') {
      const statusKey = Object.keys(this.data.statusMap).find(
        key => this.data.statusMap[key] === selectedStatus
      )
      if (statusKey) {
        filtered = filtered.filter(club => club.status === statusKey)
      }
    }

    // 按关键词过滤
    if (searchKeyword) {
      const keyword = searchKeyword.toLowerCase()
      filtered = filtered.filter(club => 
        club.name.toLowerCase().includes(keyword) ||
        club.description.toLowerCase().includes(keyword)
      )
    }

    this.setData({
      filteredClubs: filtered
    })
  },

  // 跳转到创建社团页面
  goToCreateClub() {
    wx.navigateTo({
      url: '/pages/admin/club-create/club-create'
    })
  },

  // 跳转到社团图片管理页面
  goToImageManage() {
    wx.navigateTo({
      url: '/pages/admin/club-image-manage/club-image-manage'
    })
  },

  // 编辑社团
  editClub(e) {
    const clubId = e.currentTarget.dataset.clubId
    wx.navigateTo({
      url: `/pages/admin/club-edit/club-edit?id=${clubId}`
    })
  },

  // 查看申请
  viewApplications(e) {
    const clubId = e.currentTarget.dataset.clubId
    wx.navigateTo({
      url: `/pages/admin/review/review?clubId=${clubId}`
    })
  },

  // 切换社团状态
  async toggleClubStatus(e) {
    const clubId = e.currentTarget.dataset.clubId
    const currentStatus = e.currentTarget.dataset.status
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
    const actionText = newStatus === 'active' ? '启用' : '禁用'

    const res = await wx.showModal({
      title: '确认操作',
      content: `确定要${actionText}这个社团吗？`,
      confirmText: actionText,
      cancelText: '取消'
    })

    if (!res.confirm) return

    try {
      wx.showLoading({ title: '处理中...' })
      
      const db = wx.cloud.database()
      await db.collection('clubs').doc(clubId).update({
        data: {
          status: newStatus,
          updateTime: new Date()
        }
      })

      // 清除相关缓存
      this.clearCache()
      
      wx.hideLoading()
      wx.showToast({
        title: `${actionText}成功`,
        icon: 'success'
      })

      // 强制刷新列表
      this.loadClubs(true)
    } catch (error) {
      wx.hideLoading()
      console.error('更新社团状态失败:', error)
      wx.showToast({
        title: `${actionText}失败`,
        icon: 'none'
      })
    }
  },

  // 清除缓存
  clearCache() {
    // 清除社团管理相关的所有缓存
    globalCache.delete('clubs_manage_all')
    const userOpenid = this.data.userOpenid
    if (userOpenid) {
      globalCache.delete(`clubs_manage_admin_${userOpenid}`)
    }
    // 同时清除社团列表页面的缓存，保持数据一致性
    globalCache.delete('clubs_active')
    //console.log('已清除社团管理缓存')
  },

  // 下拉刷新
  onPullDownRefresh() {
    // 强制刷新，不使用缓存
    this.loadClubs(true).then(() => {
      wx.stopPullDownRefresh()
    })
  }
}) 