// pages/admin/review/review.js
const app = getApp()
const { getTempFileURL, previewImage, getImagePath } = require('../../../utils/imageManager')

// 全局照片URL缓存，避免频繁调用getTempFileURL导致-405015错误
const photoUrlCache = new Map()

// 清理过期缓存的辅助函数
function cachePhotoUrl(fileID, tempFileURL) {
  photoUrlCache.set(fileID, {
    url: tempFileURL,
    timestamp: Date.now()
  })
  
  // 1小时50分钟后自动清除（云存储临时链接有效期2小时，提前清除避免使用过期链接）
  setTimeout(() => {
    photoUrlCache.delete(fileID)
  }, 6600000) // 110分钟
}

function getCachedPhotoUrl(fileID) {
  const cached = photoUrlCache.get(fileID)
  if (!cached) return null
  
  // 检查是否过期（超过1小时50分钟）
  if (Date.now() - cached.timestamp > 6600000) {
    photoUrlCache.delete(fileID)
    return null
  }
  
  return cached.url
}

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
    allApplications: [], // 存储所有未过滤的申请数据
    loading: false,
    hasMore: true,
    pageSize: 20,
    
    // 分页相关
    currentPage: 1, // 当前页码
    totalCount: 0, // 总记录数
    totalPages: 0, // 总页数
    
    // 搜索相关
    searchKeyword: '',
    filteredCount: 0,
    
    // 滚动位置保持
    scrollTop: 0,
    preserveScrollPosition: false,
    
    // 筛选选项
    statusOptions: [
      { value: '', label: '全部状态' },
      { value: 'pending', label: '待审核' },
      { value: 'approved', label: '已通过' },
      { value: 'rejected', label: '已拒绝' },
      { value: 'interview', label: '面试中' }
    ],
    statusIndex: 1, // 默认显示待审核状态

    typeOptions: [
      { value: '', label: '全部类型' },
      { value: 'member', label: '社员申请' },
      { value: 'officer', label: '干事申请' }
    ],
    typeIndex: 0,

    clubOptions: [{ _id: '', name: '全部社团' }],
    clubIndex: 0,

    departmentOptions: [{ value: '', label: '全部部门' }],
    departmentIndex: 0,

    // 弹窗状态
    showDetailModal: false,
    showInterviewModal: false,
    showApproveModal: false,
    showRejectModal: false,
    showClubPickerModal: false, // 社团选择弹窗
    showChangeDeptModal: false, // 修改部门弹窗
    currentApp: null,
    
    // 社团搜索
    clubSearchKeyword: '',
    filteredClubOptions: [],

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
    
    // 部门分配
    departmentOptions: [],
    selectedDepartmentIndex: 0,
    selectedDepartmentId: '',
    
    // 修改部门
    changeDeptOptions: [],
    changeDeptIndex: 0,
    changeDeptId: '',
    changeDeptReason: '',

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

  // 保存滚动位置
  onPageScroll(e) {
    // 只有在非刷新状态下才记录滚动位置
    if (!this.data.preserveScrollPosition) {
      this.setData({
        scrollTop: e.scrollTop
      })
    }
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

      // 如果是普通管理员，获取其管理的社团ID并加载部门列表
      if (userRole === 'admin') {
        const db = wx.cloud.database()
        const user = await db.collection('users').doc(openid).get()
        if (user.data && user.data.clubId) {
          this.setData({ userClubId: user.data.clubId })
          // 加载该社团的部门列表
          this.loadDepartmentOptions(user.data.clubId)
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

  // 加载社团选项（修复：分批查询所有社团）
  async loadClubOptions() {
    try {
      const db = wx.cloud.database()
      const MAX_LIMIT = 20 // 小程序端单次查询最大限制为20条
      
      // 先获取总数
      const countRes = await db.collection('clubs')
        .where({ status: 'active' })
        .count()
      
      const total = countRes.total
      
      // 分批获取所有社团
      let allClubs = []
      const batchTimes = Math.ceil(total / MAX_LIMIT)
      
      for (let i = 0; i < batchTimes; i++) {
        const clubs = await db.collection('clubs')
          .field({ name: true, _id: true })
          .where({ status: 'active' })
          .orderBy('name', 'asc')
          .skip(i * MAX_LIMIT)
          .limit(MAX_LIMIT)
          .get()
        
        allClubs = allClubs.concat(clubs.data || [])
      }
      
      const clubOptions = [{ _id: '', name: '全部社团' }]
      allClubs.forEach(club => {
        clubOptions.push(club)
      })

      this.setData({ clubOptions })
    } catch (error) {
      console.error('加载社团选项失败:', error)
    }
  },

  // 加载部门选项（仅社团管理员）
  async loadDepartmentOptions(clubId) {
    try {
      const db = wx.cloud.database()
      const club = await db.collection('clubs').doc(clubId).field({
        departments: true
      }).get()

      if (club.data && club.data.departments) {
        const departmentOptions = [{ value: '', label: '全部部门' }]
        club.data.departments.forEach(dept => {
          departmentOptions.push({
            value: dept.id || dept._id || dept.name,
            label: dept.name
          })
        })
        this.setData({ departmentOptions })
      }
    } catch (error) {
      console.error('加载部门选项失败:', error)
    }
  },

  // 加载页面数据
  async loadData(preserveScroll = false) {
    this.setData({ loading: true })
    
    // 如果需要保持滚动位置，先记录当前位置
    if (preserveScroll) {
      this.setData({ preserveScrollPosition: true })
    }
    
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
      
      // 如果需要保持滚动位置，在数据加载完成后恢复
      if (preserveScroll && this.data.scrollTop > 0) {
        setTimeout(() => {
          wx.pageScrollTo({
            scrollTop: this.data.scrollTop,
            duration: 0
          })
          this.setData({ preserveScrollPosition: false })
        }, 100)
      }
    }
  },

  // 加载申请列表（优化：支持分页，避免一次性加载全部导致性能问题）
  async loadApplications(refresh = false, page = null) {
    const { statusOptions, statusIndex, typeOptions, typeIndex, clubOptions, clubIndex, departmentOptions, departmentIndex, userRole, userClubId, searchKeyword, currentPage, pageSize } = this.data
    
    // 确定要加载的页码
    const targetPage = page !== null ? page : (refresh ? 1 : currentPage)
    
    if (refresh) {
      this.setData({ applications: [], currentPage: 1 })
    }

    try {
      const targetClubId = userRole === 'superAdmin' ? (clubOptions[clubIndex] ? clubOptions[clubIndex]._id : '') : userClubId
      
      // ✅ 优化：只加载一页数据（20条），支持分页
      const selectedStatus = statusOptions[statusIndex].value
      const selectedType = typeOptions[typeIndex].value
      const selectedDepartmentId = userRole === 'admin' && departmentOptions[departmentIndex] ? departmentOptions[departmentIndex].value : ''
      
      // 并行获取数据和总数
      const [dataResult, countResult] = await Promise.all([
        // 获取当前页数据
        wx.cloud.callFunction({
          name: 'application',
          data: {
            action: 'getApplicationsForReview',
            status: selectedStatus,
            type: selectedType,
            clubId: targetClubId,
            departmentId: selectedDepartmentId,
            searchKeyword: searchKeyword || '',
            offset: (targetPage - 1) * pageSize,
            limit: pageSize
          }
        }),
        // 获取总数
        wx.cloud.callFunction({
          name: 'application',
          data: {
            action: 'getApplicationsCount',
            status: selectedStatus,
            type: selectedType,
            clubId: targetClubId,
            departmentId: selectedDepartmentId,
            searchKeyword: searchKeyword || ''
          }
        })
      ])

      if (dataResult.result.success) {
        const apps = dataResult.result.data || []
        const total = countResult.result.success ? countResult.result.count : 0
        const totalPages = Math.ceil(total / pageSize)
        
        // ✅ 优化：只格式化这20条数据（包括批量获取照片）
        const formattedApps = await this.formatApplications(apps)
        
        this.setData({ 
          applications: formattedApps,
          currentPage: targetPage,
          totalCount: total,
          totalPages: totalPages,
          hasMore: targetPage < totalPages
        })
      } else {
        console.error('云函数返回错误:', dataResult.result.error)
        this.setData({ 
          applications: [], 
          currentPage: 1,
          totalCount: 0,
          totalPages: 0,
          hasMore: false 
        })
      }
      
    } catch (error) {
      console.error('加载申请列表失败:', error)
      throw error
    }
  },

  // 应用筛选条件（与学生信息页面保持一致）
  applyFilters() {
    const { allApplications, statusOptions, statusIndex, typeOptions, typeIndex, departmentOptions, departmentIndex, userRole, searchKeyword } = this.data
    
    let filteredApps = [...allApplications]
    
    // 状态筛选
    const selectedStatus = statusOptions[statusIndex].value
    if (selectedStatus) {
      filteredApps = filteredApps.filter(app => app.status === selectedStatus)
    }
    
    // 类型筛选
    const selectedType = typeOptions[typeIndex].value
    if (selectedType) {
      filteredApps = filteredApps.filter(app => app.type === selectedType)
    }
    
    // 部门筛选（仅社团管理员可见）
    if (userRole === 'admin') {
      const selectedDepartmentId = departmentOptions[departmentIndex] ? departmentOptions[departmentIndex].value : ''
      if (selectedDepartmentId) {
        filteredApps = filteredApps.filter(app => {
          // 对于社员申请，不进行部门筛选（因为他们没有固定部门）
          if (app.type === 'member') {
            return true
          }
          // 对于干事申请，根据申请的部门或分配的部门进行筛选
          return app.primaryDepartmentId === selectedDepartmentId || 
                 app.secondaryDepartmentId === selectedDepartmentId ||
                 app.assignedDepartmentId === selectedDepartmentId
        })
      }
    }
    
    // 搜索筛选
    if (searchKeyword) {
      const keyword = searchKeyword.toLowerCase()
      filteredApps = filteredApps.filter(app => {
        return (app.realName && app.realName.toLowerCase().includes(keyword)) ||
               (app.phone && app.phone.includes(keyword)) ||
               (app.studentId && app.studentId.includes(keyword))
      })
    }
    
    // 计算统计数据
    const stats = {
      total: filteredApps.length,
      pending: filteredApps.filter(app => app.status === 'pending').length,
      approved: filteredApps.filter(app => app.status === 'approved').length,
      rejected: filteredApps.filter(app => app.status === 'rejected').length
    }
    
    this.setData({
      applications: filteredApps,
      filteredCount: searchKeyword ? filteredApps.length : 0,
      stats: stats
    })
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

    // ✅ 优化：批量获取照片URL，避免频繁调用getTempFileURL导致-405015错误
    // 第1步：收集需要获取的照片（排除已缓存的）
    const needFetchPhotos = []
    apps.forEach(app => {
      if (app.personalPhoto && !getCachedPhotoUrl(app.personalPhoto)) {
        needFetchPhotos.push(app.personalPhoto)
      }
    })
    
    // 第2步：批量获取未缓存的照片URL
    // ⚠️ 重要：微信云存储getTempFileURL一次最多50个文件，需要分批处理
    if (needFetchPhotos.length > 0) {
      try {
        const batchSize = 50 // 微信云存储单次最多50个
        const batches = []
        
        // 分批处理
        for (let i = 0; i < needFetchPhotos.length; i += batchSize) {
          batches.push(needFetchPhotos.slice(i, i + batchSize))
        }
        
        // 逐批获取
        for (let i = 0; i < batches.length; i++) {
          const batch = batches[i]
          
          const result = await wx.cloud.getTempFileURL({
            fileList: batch
          })
          
          // 存入缓存
          result.fileList.forEach(item => {
            if (item.tempFileURL) {
              cachePhotoUrl(item.fileID, item.tempFileURL)
            }
          })
        }
      } catch (error) {
        console.warn('批量获取照片失败:', error)
      }
    }

    return Promise.all(apps.map(async app => {
      const userInfo = userMap[app._openid] || {}
      const clubInfo = clubMap[app.clubId] || {}
      
      // 获取部门名称（兼容新旧ID字段和legacy格式）
      let departmentName = '未知部门'
      let secondaryDepartmentName = '' // 第二志愿部门名称
      let assignedDepartmentName = '' // 最终分配的部门名称
      
      if (clubInfo && clubInfo.departments) {
        const departments = clubInfo.departments
        
        // 获取申请的部门名称（第一志愿）
        let targetDeptId = app.primaryDepartmentId || app.departmentId
        
        if (targetDeptId) {
          let department = null
          
          // 处理 dept_legacy_X 格式的ID
          if (targetDeptId.startsWith('dept_legacy_')) {
            const match = targetDeptId.match(/dept_legacy_(\d+)_/)
            if (match) {
              const index = parseInt(match[1])
              if (departments[index]) {
                department = departments[index]
              }
            }
          } else {
            // 正常ID匹配
            department = departments.find(d => 
              d.id === targetDeptId || 
              d._id === targetDeptId ||
              d.name === targetDeptId
            )
          }
          
          if (department) {
            departmentName = department.name
          }
        }
        
        // 获取第二志愿部门名称
        if (app.secondaryDepartmentId) {
          const secondDept = departments.find(d => 
            d.id === app.secondaryDepartmentId || 
            d._id === app.secondaryDepartmentId
          )
          if (secondDept) {
            secondaryDepartmentName = secondDept.name
          }
        }
        
        // 获取分配的部门名称（通过后才有）
        if (app.assignedDepartmentId) {
          const assignedDept = departments.find(d => 
            d.id === app.assignedDepartmentId || 
            d._id === app.assignedDepartmentId
          )
          if (assignedDept) {
            assignedDepartmentName = assignedDept.name
          }
        }
      }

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

      // ✅ 优化：从缓存获取照片URL，不再每条申请都调用getTempFileURL
      const personalPhoto = getCachedPhotoUrl(app.personalPhoto) || ''

      const normalizedExpected = app.expectedGains || app.expectedGain || ''
      return {
        ...app,
        userInfo,
        clubInfo,
        departmentName,
        secondaryDepartmentName, // 第二志愿部门名称
        assignedDepartmentName, // 最终分配的部门名称
        createTimeText,
        statusText: displayStatusText,
        personalPhoto,
        // 兼容旧字段与补全用户快照
        expectedGains: normalizedExpected,
        expectedGain: normalizedExpected,
        realName: app.realName || userInfo.realName || '',
        studentId: app.studentId || userInfo.studentId || '',
        phone: app.phone || userInfo.phone || '',
        major: app.major || userInfo.major || '',
        grade: app.grade || userInfo.grade || '',
        // 新增字段确保传递
        gender: app.gender || userInfo.gender || '',
        politicalStatus: app.politicalStatus || userInfo.politicalStatus || '',
        college: app.college || userInfo.college || '',
        lifeExperience: app.lifeExperience || '',
        selfIntroduction: app.selfIntroduction || '',
        specialSkills: app.specialSkills || '',
        obeyAdjustment: app.obeyAdjustment,
        primaryDepartmentId: app.primaryDepartmentId,
        secondaryDepartmentId: app.secondaryDepartmentId,
        assignedDepartmentId: app.assignedDepartmentId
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
    this.setData({ statusIndex }, () => {
      // ✅ 优化：重新加载数据，在云函数端筛选
      this.loadApplications(true)
    })
  },

  // 类型筛选改变
  onTypeChange(e) {
    const typeIndex = parseInt(e.detail.value)
    this.setData({ typeIndex }, () => {
      // ✅ 优化：重新加载数据，在云函数端筛选
      this.loadApplications(true)
    })
  },

  // 部门筛选变化
  onDepartmentFilterChange(e) {
    const departmentIndex = parseInt(e.detail.value)
    this.setData({ departmentIndex }, () => {
      // ✅ 优化：重新加载数据，在云函数端筛选
      this.loadApplications(true)
    })
  },

  // 显示社团选择弹窗
  showClubPicker() {
    this.setData({ 
      showClubPickerModal: true,
      clubSearchKeyword: '',
      filteredClubOptions: this.data.clubOptions
    })
  },

  // 隐藏社团选择弹窗
  hideClubPicker() {
    this.setData({ 
      showClubPickerModal: false,
      clubSearchKeyword: ''
    })
  },

  // 社团搜索输入
  onClubSearchInput(e) {
    const keyword = e.detail.value.toLowerCase().trim()
    this.setData({ clubSearchKeyword: keyword })
    
    if (!keyword) {
      this.setData({ filteredClubOptions: this.data.clubOptions })
      return
    }
    
    const filtered = this.data.clubOptions.filter(club => 
      club.name.toLowerCase().includes(keyword)
    )
    
    this.setData({ filteredClubOptions: filtered })
  },

  // 选择社团
  selectClub(e) {
    const clubIndex = e.currentTarget.dataset.index
    const actualIndex = this.data.clubOptions.findIndex(
      club => club._id === this.data.filteredClubOptions[clubIndex]._id
    )
    
    this.setData({ 
      clubIndex: actualIndex,
      showClubPickerModal: false,
      clubSearchKeyword: ''
    })
    
    this.clearCache() // 清除缓存确保数据一致性
    this.loadApplications(true)
  },

  // 社团筛选改变（保留用于其他地方可能的调用）
  onClubChange(e) {
    const clubIndex = parseInt(e.detail.value)
    this.setData({ clubIndex })
    this.clearCache() // 清除缓存确保数据一致性
    this.loadApplications(true)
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

  // 删除申请
  deleteApplication(e) {
    const appId = e.currentTarget.dataset.appId
    const userName = e.currentTarget.dataset.userName
    
    wx.showModal({
      title: '确认删除',
      content: `确定要删除 ${userName} 的申请吗？此操作不可撤销。`,
      confirmText: '删除',
      confirmColor: '#ff4757',
      success: (res) => {
        if (res.confirm) {
          this.doDeleteApplication(appId)
        }
      }
    })
  },

  async doDeleteApplication(appId) {
    wx.showLoading({ title: '删除中...' })
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'deleteApplication',
          applicationId: appId
        }
      })
      
      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({ title: '删除成功', icon: 'success' })
        
        // 刷新列表和统计，保持滚动位置
        this.loadData(true)
      } else {
        wx.showToast({ title: result.result.message || '删除失败', icon: 'none' })
      }
    } catch (error) {
      wx.hideLoading()
      console.error('删除申请失败:', error)
      wx.showToast({ title: '删除失败', icon: 'none' })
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
    const app = this.data.currentApp
    
    // 设置默认通过消息
    const defaultMessage = `恭喜您！经过审核，您的${app.type === 'member' ? '社员' : '干事'}申请已通过。欢迎加入${app.clubInfo.name}！`
    
    // 获取社团的所有部门（确保总是有数据）
    let departments = app.clubInfo?.departments || []
    
    // 如果社团没有部门列表，使用默认部门
    if (departments.length === 0) {
      departments = [{ id: 'default', name: '社员' }]
    }
    
    // 确定默认选择的部门
    let defaultDeptId = ''
    let defaultDeptIndex = 0
    
    if (app.type === 'officer') {
      // 干事申请：根据当前审核阶段确定默认部门
      const stage = app.currentStage || 'first'
      defaultDeptId = stage === 'first' ? app.primaryDepartmentId : app.secondaryDepartmentId
    } else {
      // 社员申请：使用第一个部门（通常是"社员"）
      defaultDeptId = departments.length > 0 ? (departments[0].id || departments[0]._id) : ''
    }
    
    // 查找默认部门的索引
    if (defaultDeptId) {
      const index = departments.findIndex(d => 
        d.id === defaultDeptId || 
        d._id === defaultDeptId ||
        d.departmentId === defaultDeptId
      )
      if (index >= 0) {
        defaultDeptIndex = index
      }
    }
    
    this.setData({
      showApproveModal: true,
      approveMessage: defaultMessage,
      approveNote: '',
      departmentOptions: departments,
      selectedDepartmentIndex: defaultDeptIndex,
      selectedDepartmentId: defaultDeptId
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
  
  // 部门选择改变
  onDepartmentChange(e) {
    const index = parseInt(e.detail.value)
    const departments = this.data.departmentOptions
    if (departments && departments[index]) {
      this.setData({
        selectedDepartmentIndex: index,
        selectedDepartmentId: departments[index].id || departments[index]._id
      })
    }
  },

  // 确认通过申请
  async confirmApprove() {
    const { currentApp, approveMessage, approveNote, selectedDepartmentId } = this.data
    
    if (!approveMessage.trim()) {
      wx.showToast({ title: '请输入通过原因', icon: 'none' })
      return
    }
    
    if (!selectedDepartmentId) {
      wx.showToast({ title: '请选择分配部门', icon: 'none' })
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
          customMessage: approveMessage.trim(),
          assignedDepartmentId: selectedDepartmentId
        }
      })

      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({ title: '操作成功', icon: 'success' })
        this.hideApproveModal()
        this.hideDetailModal()
        this.loadData(true) // 保持滚动位置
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
        this.loadData(true) // 保持滚动位置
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
        this.loadData(true) // 保持滚动位置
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

  // 加载更多（已废弃：现在一次性加载所有数据）
  loadMore() {
    // 使用分页器代替加载更多
  },

  // 搜索输入
  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({ searchKeyword: keyword })
    
    // 实时搜索（防抖处理）
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
    }
    
    this.searchTimer = setTimeout(() => {
      // ✅ 优化：重新加载数据，在云函数端搜索
      this.loadApplications(true)
    }, 500)
  },

  // 搜索确认
  onSearchConfirm(e) {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
    }
    // ✅ 优化：重新加载数据，在云函数端搜索
    this.loadApplications(true)
  },

  // 清除搜索
  clearSearch() {
    this.setData({ searchKeyword: '' }, () => {
      // ✅ 优化：重新加载数据
      this.loadApplications(true)
    })
  },

  // 应用搜索过滤（保留用于其他地方可能的调用）
  applySearchFilter() {
    const { allApplications, searchKeyword } = this.data
    
    if (!searchKeyword.trim()) {
      // 没有搜索关键词，显示所有数据
      this.setData({ 
        applications: allApplications,
        filteredCount: allApplications.length
      })
      return
    }

    // 执行搜索过滤
    const keyword = searchKeyword.toLowerCase().trim()
    const filteredApps = allApplications.filter(app => {
      const realName = (app.realName || '').toLowerCase()
      const studentId = (app.studentId || '').toLowerCase()
      const phone = (app.phone || '').toLowerCase()
      const nickName = (app.userInfo?.nickName || '').toLowerCase()
      
      return realName.includes(keyword) || 
             studentId.includes(keyword) || 
             phone.includes(keyword) ||
             nickName.includes(keyword)
    })

    this.setData({ 
      applications: filteredApps,
      filteredCount: filteredApps.length
    })
  },

  // ===== 分页控制方法 =====
  
  // 上一页
  prevPage() {
    const { currentPage } = this.data
    if (currentPage > 1) {
      this.loadApplications(false, currentPage - 1)
    }
  },

  // 下一页
  nextPage() {
    const { currentPage, totalPages } = this.data
    if (currentPage < totalPages) {
      this.loadApplications(false, currentPage + 1)
    }
  },

  // 跳转到指定页
  goToPage(e) {
    const page = parseInt(e.currentTarget.dataset.page)
    const { currentPage } = this.data
    if (page !== currentPage && page >= 1 && page <= this.data.totalPages) {
      this.loadApplications(false, page)
    }
  },

  // 首页
  goToFirstPage() {
    if (this.data.currentPage !== 1) {
      this.loadApplications(false, 1)
    }
  },

  // 末页
  goToLastPage() {
    const { currentPage, totalPages } = this.data
    if (currentPage !== totalPages && totalPages > 0) {
      this.loadApplications(false, totalPages)
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    // 下拉刷新时不保持滚动位置，用户希望回到顶部
    this.loadData(false).then(() => {
      wx.stopPullDownRefresh()
    })
  },

  // ============ 修改部门功能 ============
  
  // 显示修改部门弹窗
  showChangeDeptModal(e) {
    const app = e.currentTarget.dataset.app
    
    // 获取社团的所有部门
    const departments = app.clubInfo?.departments || []
    
    // 确定当前部门的索引
    let currentDeptId = app.assignedDepartmentId || app.primaryDepartmentId || app.departmentId
    let currentDeptIndex = 0
    
    if (currentDeptId) {
      const index = departments.findIndex(d => 
        d.id === currentDeptId || 
        d._id === currentDeptId || 
        d.departmentId === currentDeptId ||
        d.name === currentDeptId
      )
      if (index >= 0) {
        currentDeptIndex = index
        // 确保获取到正确的部门ID
        const dept = departments[index]
        currentDeptId = dept.id || dept._id || dept.departmentId || dept.name
      }
    }
    
    // 如果还没有ID，使用第一个部门
    if (!currentDeptId && departments.length > 0) {
      const dept = departments[0]
      currentDeptId = dept.id || dept._id || dept.departmentId || dept.name
    }
    
    this.setData({
      currentApp: app,
      showChangeDeptModal: true,
      changeDeptOptions: departments,
      changeDeptIndex: currentDeptIndex,
      changeDeptId: currentDeptId,
      changeDeptReason: ''
    })
  },
  
  // 隐藏修改部门弹窗
  hideChangeDeptModal() {
    this.setData({
      showChangeDeptModal: false,
      changeDeptOptions: [],
      changeDeptIndex: 0,
      changeDeptId: '',
      changeDeptReason: ''
    })
  },
  
  // 部门选择变化
  onChangeDeptChange(e) {
    const index = parseInt(e.detail.value)
    const departments = this.data.changeDeptOptions
    if (departments && departments[index]) {
      const dept = departments[index]
      // 尝试多种可能的ID字段
      const deptId = dept.id || dept._id || dept.departmentId || dept.name
      
      this.setData({
        changeDeptIndex: index,
        changeDeptId: deptId
      })
    }
  },
  
  // 修改原因输入
  onChangeDeptReasonInput(e) {
    this.setData({ changeDeptReason: e.detail.value })
  },
  
  // 确认修改部门
  async confirmChangeDept() {
    const { currentApp, changeDeptId, changeDeptReason } = this.data
    
    if (!changeDeptId) {
      wx.showToast({ title: '请选择新部门', icon: 'none' })
      return
    }
    
    // 检查是否与当前部门相同
    const currentDeptId = currentApp.assignedDepartmentId || currentApp.primaryDepartmentId
    if (changeDeptId === currentDeptId) {
      wx.showToast({ title: '新部门与当前部门相同', icon: 'none' })
      return
    }
    
    try {
      wx.showLoading({ title: '修改中...' })
      
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'changeDepartment',
          applicationId: currentApp._id,
          newDepartmentId: changeDeptId,
          reason: changeDeptReason.trim()
        }
      })
      
      wx.hideLoading()
      
      if (result.result.success) {
        wx.showToast({ title: '部门修改成功', icon: 'success' })
        this.hideChangeDeptModal()
        this.loadData(true) // 保持滚动位置刷新
      } else {
        throw new Error(result.result.error)
      }
    } catch (error) {
      wx.hideLoading()
      console.error('修改部门失败:', error)
      wx.showToast({ title: error.message || '修改失败', icon: 'none' })
    }
  }
}) 