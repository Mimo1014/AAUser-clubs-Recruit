// pages/admin/club-manage/club-manage.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../../utils/imageManager')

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
    // 图片资源
    searchIcon: '',
    emptyIcon: '',
    defaultLogo: ''
  },

  onLoad() {
    this.initUserInfo()
    this.initImages()
    this.loadClubs()
  },

  onShow() {
    // 页面显示时刷新数据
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

  // 加载社团列表
  async loadClubs() {
    this.setData({ loading: true })
    
    try {
      const db = wx.cloud.database()
      let query = db.collection('clubs')

      // 根据用户角色过滤数据
      if (this.data.userRole === 'admin') {
        // 社团管理员只能看到自己管理的社团
        query = query.where({
          adminOpenid: this.data.userOpenid
        })
      }

      const res = await query.orderBy('createTime', 'desc').get()
      
      // 获取每个社团的申请统计
      const clubsWithStats = await Promise.all(res.data.map(async (club) => {
        const stats = await this.getClubStats(club._id)
        return {
          ...club,
          ...stats,
          departmentCount: club.departments ? club.departments.length : 0
        }
      }))

      this.setData({
        clubs: clubsWithStats,
        filteredClubs: clubsWithStats,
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

  // 获取社团统计信息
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

      wx.hideLoading()
      wx.showToast({
        title: `${actionText}成功`,
        icon: 'success'
      })

      // 刷新列表
      this.loadClubs()
    } catch (error) {
      wx.hideLoading()
      console.error('更新社团状态失败:', error)
      wx.showToast({
        title: `${actionText}失败`,
        icon: 'none'
      })
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadClubs().then(() => {
      wx.stopPullDownRefresh()
    })
  }
}) 