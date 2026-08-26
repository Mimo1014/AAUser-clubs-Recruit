// pages/admin/student-info/student-info.js
const app = getApp()

Page({
  data: {
    userRole: '',
    userClubId: '',
    students: [],
    allStudents: [], // 存储所有未过滤的学生数据
    loading: false,
    
    // 统计数据
    stats: {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0
    },
    
    // 筛选选项
    statusOptions: [
      { value: '', label: '全部状态' },
      { value: 'pending', label: '待审核' },
      { value: 'approved', label: '已通过' },
      { value: 'rejected', label: '已拒绝' }
    ],
    statusIndex: 0, // 默认显示全部状态
    
    typeOptions: [
      { value: '', label: '全部类型' },
      { value: 'member', label: '社员申请' },
      { value: 'officer', label: '干事申请' }
    ],
    typeIndex: 0,
    
    clubOptions: [{ _id: '', name: '全部社团' }],
    clubIndex: 0,
    
    departmentOptions: [{ id: '', name: '全部部门' }],
    departmentIndex: 0,
    
    // 搜索相关
    searchKeyword: '',
    filteredCount: 0,
    totalCount: 0,
    
    // 复制相关
    copyText: '',
    showCopyModal: false,
    
    // 社团选择弹窗相关
    showClubPickerModal: false,
    clubSearchKeyword: '',
    filteredClubOptions: []
  },

  async onLoad() {
    wx.setNavigationBarTitle({ title: '学生信息汇总' })
    await this.initUserInfo()
    this.loadData()
  },

  onShow() {
    // 如果用户角色已经初始化，重新加载数据
    if (this.data.userRole) {
      this.loadData()
    }
  },

  // 初始化用户信息
  async initUserInfo() {
    try {
      await app.checkUserRole()
      const userRole = app.globalData.userRole
      
      if (userRole !== 'admin' && userRole !== 'superAdmin') {
        wx.showToast({ title: '无权限访问', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }

      this.setData({ userRole })
      
      // 获取用户社团ID
      if (userRole === 'admin') {
        const db = wx.cloud.database()
        const user = await db.collection('users').doc(app.globalData.openid).get()
        if (user.data && user.data.clubId) {
          this.setData({ userClubId: user.data.clubId })
        }
      }
    } catch (error) {
      console.error('初始化用户信息失败:', error)
    }
  },

  // 加载数据（参照review页面）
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
      await this.loadStudents(true).catch(error => {
        console.error('加载学生信息失败:', error)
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

  // 加载统计数据（参照review页面）
  async loadStats() {
    try {
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'getReviewStats',
          clubId: this.data.userRole === 'superAdmin' ? (this.data.clubOptions[this.data.clubIndex]._id || '') : this.data.userClubId
        }
      })

      if (result.result.success) {
        this.setData({ stats: result.result.data })
      }
    } catch (error) {
      console.error('加载统计数据失败:', error)
    }
  },

  // 加载社团选项（修复：分批查询所有社团）
  async loadClubOptions() {
    if (this.data.userRole !== 'superAdmin') return
    
    try {
      const db = wx.cloud.database()
      const MAX_LIMIT = 20
      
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

  // 加载部门选项
  async loadDepartments() {
    if (this.data.userRole !== 'admin') return
    
    try {
      const db = wx.cloud.database()
      const club = await db.collection('clubs').doc(this.data.userClubId).get()
      
      if (club.data && club.data.departments) {
        const departments = [{ id: '', name: '全部部门' }, ...club.data.departments]
        this.setData({ departmentOptions: departments })
      }
    } catch (error) {
      console.error('加载部门失败:', error)
    }
  },

  // 加载学生信息（修复：分批调用云函数获取所有数据）
  async loadStudents(refresh = false) {
    const { statusOptions, statusIndex, typeOptions, typeIndex, clubOptions, clubIndex, userRole, userClubId } = this.data
    
    if (refresh) {
      this.setData({ students: [], allStudents: [] })
    }

    try {
      const targetClubId = userRole === 'superAdmin' ? (clubOptions[clubIndex] ? clubOptions[clubIndex]._id : '') : userClubId
      const BATCH_LIMIT = 100 // 云函数单次最多返回100条
      let offset = 0
      let allApplications = []
      let hasMore = true
      
      // 分批调用云函数获取数据
      while (hasMore) {
        const result = await wx.cloud.callFunction({
          name: 'application',
          data: {
            action: 'getApplicationsForReview',
            status: '', // 获取所有状态，在前端筛选
            type: '', // 获取所有类型，在前端筛选
            clubId: targetClubId,
            offset: offset,
            limit: BATCH_LIMIT
          }
        })

        if (result.result.success) {
          const batchData = result.result.data || []
          allApplications = allApplications.concat(batchData)
          
          // 如果返回的数据少于限制数量，说明已经是最后一批
          if (batchData.length < BATCH_LIMIT) {
            hasMore = false
          } else {
            offset += BATCH_LIMIT
          }
        } else {
          console.error('云函数返回错误:', result.result.error)
          hasMore = false
        }
      }
      
      // 格式化所有数据
      const formattedApps = await this.formatApplications(allApplications)
      
      // 更新所有数据并应用搜索过滤
      this.setData({ allStudents: formattedApps })
      this.applyFilters()
      
    } catch (error) {
      console.error('加载学生信息失败:', error)
      throw error
    }
  },


  // 应用筛选条件
  applyFilters() {
    const { allStudents, statusOptions, statusIndex, typeOptions, typeIndex, searchKeyword } = this.data
    
    let filteredStudents = [...allStudents]
    
    // 状态筛选
    const selectedStatus = statusOptions[statusIndex].value
    if (selectedStatus) {
      filteredStudents = filteredStudents.filter(student => student.status === selectedStatus)
    }
    
    // 类型筛选
    const selectedType = typeOptions[typeIndex].value
    if (selectedType) {
      filteredStudents = filteredStudents.filter(student => student.type === selectedType)
    }
    
    // 搜索筛选
    if (searchKeyword) {
      const keyword = searchKeyword.toLowerCase()
      filteredStudents = filteredStudents.filter(student => {
        return (student.realName && student.realName.toLowerCase().includes(keyword)) ||
               (student.phone && student.phone.includes(keyword)) ||
               (student.studentId && student.studentId.includes(keyword))
      })
    }
    
    this.setData({
      students: filteredStudents,
      totalCount: filteredStudents.length,
      filteredCount: searchKeyword ? filteredStudents.length : 0
    })
  },

  // 状态筛选
  onStatusChange(e) {
    const statusIndex = parseInt(e.detail.value)
    this.setData({ statusIndex })
    this.applyFilters()
  },

  // 类型筛选
  onTypeChange(e) {
    const typeIndex = parseInt(e.detail.value)
    this.setData({ typeIndex })
    this.applyFilters()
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
    
    // 重新加载统计数据和学生数据
    this.loadStats()
    this.loadStudents(true)
  },

  // 社团筛选（参照review页面）
  onClubChange(e) {
    const clubIndex = parseInt(e.detail.value)
    this.setData({ clubIndex })
    // 重新加载统计数据和学生数据
    this.loadStats()
    this.loadStudents(true)
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 仅用于阻止事件冒泡
  },

  // 部门筛选
  onDepartmentChange(e) {
    const departmentIndex = parseInt(e.detail.value)
    this.setData({ departmentIndex })
    this.loadStudents(true) // 需要重新加载数据
  },

  // 搜索输入
  onSearchInput(e) {
    const searchKeyword = e.detail.value
    this.setData({ searchKeyword })
    
    // 实时搜索（防抖处理）
    if (this.searchTimer) {
      clearTimeout(this.searchTimer)
    }
    
    this.searchTimer = setTimeout(() => {
      this.applyFilters()
    }, 300)
  },

  // 搜索确认
  onSearchConfirm() {
    this.applyFilters()
  },

  // 清除搜索
  clearSearch() {
    this.setData({ searchKeyword: '' })
    this.applyFilters()
  },

  // 生成复制文本
  generateCopyText() {
    const { students } = this.data
    
    if (students.length === 0) {
      wx.showToast({ title: '暂无数据可复制', icon: 'none' })
      return
    }

    // 生成格式化文本
    let copyText = `学生信息汇总（共${students.length}人）\n\n`
    copyText += `序号\t姓名\t联系电话\t状态\t部门\t申请时间\n`
    copyText += `${'='.repeat(50)}\n`
    
    students.forEach((student, index) => {
      copyText += `${index + 1}\t${student.realName}\t${student.phone}\t${student.statusText}\t${student.departmentName}\t${student.createTimeText}\n`
    })
    
    copyText += `\n生成时间：${new Date().toLocaleString()}`
    
    this.setData({ 
      copyText,
      showCopyModal: true
    })
  },

  // 复制到剪贴板
  copyToClipboard() {
    wx.setClipboardData({
      data: this.data.copyText,
      success: () => {
        wx.showToast({ title: '复制成功', icon: 'success' })
        this.setData({ showCopyModal: false })
      },
      fail: () => {
        wx.showToast({ title: '复制失败', icon: 'none' })
      }
    })
  },

  // 关闭复制弹窗
  hideCopyModal() {
    this.setData({ showCopyModal: false })
  },

  // 格式化申请数据
  async formatApplications(applications) {
    if (applications.length === 0) return []

    try {
      // 云函数已经返回了 clubInfo，不需要再查询
      // 格式化申请数据（采用首页相同的逻辑）
      return applications.map(app => {
        const clubInfo = app.clubInfo || {}
        
        // 获取部门名称
        let departmentName = '未知部门'
        
        // 干事申请的部门处理
        if (app.type === 'officer') {
          // 待审核状态，显示"未知部门"
          if (app.status === 'pending') {
            departmentName = '未知部门'
          } 
          // 已通过状态，使用首页相同的逻辑
          else if (app.status === 'approved') {
            if (clubInfo && clubInfo.departments) {
              const departments = clubInfo.departments
              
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
          }
          // 其他状态（面试中、已拒绝），显示申请的部门
          else if (clubInfo && clubInfo.departments) {
            const departments = clubInfo.departments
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
        // 社员申请显示"社员"
        else if (app.type === 'member') {
          departmentName = '社员'
        }

        return {
          id: app._id,
          realName: app.realName || app.userInfo?.nickName || '未填写',
          phone: app.phone || '未填写',
          status: app.status,
          type: app.type, // 重要：添加type字段用于筛选
          statusText: this.getStatusText(app.status),
          departmentName: departmentName,
          createTime: app.createTime,
          createTimeText: this.formatTime(app.createTime),
          studentId: app.studentId || '未填写' // 添加学号字段用于搜索
        }
      })
    } catch (error) {
      console.error('格式化申请数据失败:', error)
      // 如果格式化失败，返回基本信息
      return applications.map(app => {
        let departmentName = '未知部门'
        
        // 根据申请类型和状态设置部门名称
        if (app.type === 'officer' && app.status === 'pending') {
          departmentName = '未知部门'
        } else if (app.type === 'member') {
          departmentName = '社员'
        }
        
        return {
          id: app._id,
          realName: app.realName || app.userInfo?.nickName || '未填写',
          phone: app.phone || '未填写',
          status: app.status,
          type: app.type, // 重要：添加type字段用于筛选
          statusText: this.getStatusText(app.status),
          departmentName: departmentName,
          createTime: app.createTime,
          createTimeText: this.formatTime(app.createTime),
          studentId: app.studentId || '未填写' // 添加学号字段用于搜索
        }
      })
    }
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      'pending': '待审核',
      'approved': '已通过',
      'rejected': '已拒绝',
      'interview': '面试中'
    }
    return statusMap[status] || status
  },

  // 格式化时间
  formatTime(timestamp) {
    const date = new Date(timestamp)
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const day = date.getDate().toString().padStart(2, '0')
    const hour = date.getHours().toString().padStart(2, '0')
    const minute = date.getMinutes().toString().padStart(2, '0')
    return `${month}月${day}日 ${hour}:${minute}`
  },

  // 刷新数据
  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh()
    })
  }
})
