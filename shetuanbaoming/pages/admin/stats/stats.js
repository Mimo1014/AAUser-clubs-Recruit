// pages/admin/stats/stats.js
Page({
  data: {
    // 用户信息
    userRole: '',
    userClubId: '',
    loading: true,

    // 时间筛选
    dateRange: {
      start: '',
      end: ''
    },

    // 概览统计
    overviewStats: {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0
    },

    // 图表数据
    statusChartData: [],
    typeChartData: [],
    clubStats: [],

    // 趋势分析
    trendDays: 30,
    trendData: [],

    // 导出状态
    exportProgress: {
      show: false,
      text: '',
      completed: false
    }
  },

  onLoad() {
    wx.setNavigationBarTitle({
      title: '数据统计'
    })
    this.initUserInfo()
    this.checkData() // 先检查数据
    this.loadAllData()
  },

  // 检查数据是否存在
  async checkData() {
    try {
      const db = wx.cloud.database()
      const count = await db.collection('applications').count()
      console.log('数据库中申请记录总数:', count)
      
      if (count.total > 0) {
        // 获取一些样本数据
        const samples = await db.collection('applications')
          .field({
            _id: true,
            status: true,
            createTime: true,
            clubId: true
          })
          .orderBy('createTime', 'desc')
          .limit(5)
          .get()
        console.log('样本数据:', samples.data)
      } else {
        console.log('数据库中没有申请记录')
        wx.showToast({
          title: '暂无申请数据',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('检查数据失败:', error)
    }
  },

  onShow() {
    // 页面显示时刷新数据
    this.loadAllData()
  },

  // 初始化用户信息
  async initUserInfo() {
    try {
      const app = getApp()
      await app.checkUserRole()
      const userRole = app.globalData.userRole
      const userInfo = app.globalData.userInfo
      
      console.log('用户角色:', userRole)
      console.log('用户信息:', userInfo)
      
      this.setData({ 
        userRole,
        userClubId: userInfo ? userInfo.clubId : ''
      })
    } catch (error) {
      console.error('获取用户信息失败:', error)
      wx.showToast({
        title: '获取用户信息失败',
        icon: 'none'
      })
    }
  },

  // 加载所有数据
  async loadAllData() {
    this.setData({ loading: true })
    
    try {
      await Promise.all([
        this.loadDetailedStats(),
        this.loadTrendStats(),
        this.loadClubStats()
      ])
    } catch (error) {
      console.error('加载数据失败:', error)
      wx.showToast({
        title: '加载数据失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 加载详细统计数据
  async loadDetailedStats() {
    try {
      const { dateRange } = this.data
      
      // 先尝试使用云函数
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'getDetailedStats',
          dateRange: (dateRange.start && dateRange.end) ? dateRange : undefined
        }
      })

      if (result.result.success) {
        const { statusStats, typeStats } = result.result.data
        
        // 处理概览统计
        const overviewStats = {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0
        }

        statusStats.forEach(item => {
          overviewStats.total += item.count
          if (overviewStats.hasOwnProperty(item._id)) {
            overviewStats[item._id] = item.count
          }
        })

        // 处理状态图表数据
        const statusChartData = this.processChartData(statusStats, 'status', {
          pending: '待审核',
          approved: '已通过', 
          rejected: '已拒绝',
          interview: '面试中'
        })

        // 处理类型图表数据
        const typeChartData = this.processChartData(typeStats, 'type', {
          member: '社员申请',
          officer: '干事申请'
        })

        this.setData({
          overviewStats,
          statusChartData,
          typeChartData
        })
        
      } else {
        console.error('云函数返回失败:', result.result.error)
        // 尝试备用方法
        await this.loadStatsDirectly()
      }
    } catch (error) {
      console.error('加载详细统计失败:', error)
      // 尝试备用方法
      await this.loadStatsDirectly()
    }
  },

  // 备用统计方法 - 直接查询数据库
  async loadStatsDirectly() {
    try {
      console.log('使用备用方法直接查询统计数据')
      const db = wx.cloud.database()
      const { dateRange, userRole } = this.data
      const app = getApp()
      const userInfo = app.globalData.userInfo
      
      // 构建查询条件
      let where = {}
      
      // 如果是普通管理员，只能看自己社团的数据
      if (userRole === 'admin' && userInfo && userInfo.clubId) {
        where.clubId = userInfo.clubId
      }
      
      // 时间范围筛选
      if (dateRange.start && dateRange.end) {
        where.createTime = db.command.gte(new Date(dateRange.start)).and(db.command.lte(new Date(dateRange.end)))
      }
      
      console.log('直接查询条件:', where)
      
      // 获取所有符合条件的申请（只获取统计需要的字段）
      const allApplications = await db.collection('applications')
        .where(where)
        .field({
          _id: true,
          status: true,
          type: true,
          clubId: true,
          createTime: true,
          primaryDepartmentId: true,
          secondaryDepartmentId: true
        })
        .get()
      console.log('直接查询结果:', allApplications.data)
      
      // 手动统计
      const overviewStats = {
        total: allApplications.data.length,
        pending: 0,
        approved: 0,
        rejected: 0
      }
      
      const statusCounts = {}
      const typeCounts = {}
      
      allApplications.data.forEach(app => {
        // 状态统计
        const status = app.status
        statusCounts[status] = (statusCounts[status] || 0) + 1
        if (overviewStats.hasOwnProperty(status)) {
          overviewStats[status]++
        }
        
        // 类型统计
        const type = app.type
        typeCounts[type] = (typeCounts[type] || 0) + 1
      })
      
      console.log('手动统计结果:', { overviewStats, statusCounts, typeCounts })
      
      // 转换为图表数据格式
      const statusChartData = Object.keys(statusCounts).map(status => ({
        status,
        label: this.getStatusLabel(status),
        count: statusCounts[status],
        percentage: overviewStats.total > 0 ? Math.round((statusCounts[status] / overviewStats.total) * 100) : 0
      }))
      
      const typeChartData = Object.keys(typeCounts).map(type => ({
        type,
        label: type === 'member' ? '社员申请' : '干事申请',
        count: typeCounts[type],
        percentage: overviewStats.total > 0 ? Math.round((typeCounts[type] / overviewStats.total) * 100) : 0
      }))
      
      this.setData({
        overviewStats,
        statusChartData,
        typeChartData
      })
      
      console.log('备用方法设置数据完成')
      
    } catch (error) {
      console.error('备用统计方法失败:', error)
      wx.showToast({
        title: '加载统计数据失败',
        icon: 'none'
      })
    }
  },

  // 获取状态标签
  getStatusLabel(status) {
    const statusMap = {
      pending: '待审核',
      approved: '已通过',
      rejected: '已拒绝',
      interview: '面试中'
    }
    return statusMap[status] || status
  },

  // 加载社团统计数据（仅超级管理员）
  async loadClubStats() {
    const { userRole } = this.data
    if (userRole !== 'superAdmin') return

    try {
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'getClubStats'
        }
      })

      if (result.result.success) {
        this.setData({
          clubStats: result.result.data
        })
      }
    } catch (error) {
      console.error('加载社团统计失败:', error)
      // 不抛出错误，允许其他数据正常显示
    }
  },

  // 加载趋势统计数据
  async loadTrendStats() {
    try {
      const { trendDays } = this.data
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'getTrendStats',
          days: trendDays
        }
      })

      if (result.result.success) {
        const trendData = this.processTrendData(result.result.data)
        this.setData({ trendData })
      }
    } catch (error) {
      console.error('加载趋势统计失败:', error)
      // 不抛出错误，允许其他数据正常显示
    }
  },

  // 处理图表数据
  processChartData(rawData, keyField, labelMap) {
    const total = rawData.reduce((sum, item) => sum + item.count, 0)
    
    return rawData.map(item => {
      const key = item._id
      return {
        [keyField]: key,
        label: labelMap[key] || key,
        count: item.count,
        percentage: total > 0 ? Math.round((item.count / total) * 100) : 0
      }
    })
  },

  // 处理趋势数据
  processTrendData(rawData) {
    if (!rawData || rawData.length === 0) return []

    const maxTotal = Math.max(...rawData.map(item => item.total || 0))
    const maxHeight = 120 // rpx
    
    return rawData.map(item => {
      const date = new Date(item.date)
      return {
        date: item.date,
        dateLabel: `${date.getMonth() + 1}/${date.getDate()}`,
        total: item.total || 0,
        approved: item.approved || 0,
        totalHeight: maxTotal > 0 ? Math.round((item.total / maxTotal) * maxHeight) : 0,
        approvedHeight: maxTotal > 0 ? Math.round((item.approved / maxTotal) * maxHeight) : 0
      }
    })
  },

  // 时间筛选相关方法
  onStartDateChange(e) {
    this.setData({
      'dateRange.start': e.detail.value
    })
  },

  onEndDateChange(e) {
    this.setData({
      'dateRange.end': e.detail.value
    })
  },

  applyDateFilter() {
    const { dateRange } = this.data
    if (!dateRange.start || !dateRange.end) {
      wx.showToast({
        title: '请选择完整的时间范围',
        icon: 'none'
      })
      return
    }

    if (new Date(dateRange.start) > new Date(dateRange.end)) {
      wx.showToast({
        title: '开始时间不能晚于结束时间',
        icon: 'none'
      })
      return
    }

    this.loadDetailedStats()
  },

  clearDateFilter() {
    this.setData({
      dateRange: { start: '', end: '' }
    })
    this.loadDetailedStats()
  },

  // 趋势分析相关方法
  changeTrendPeriod(e) {
    const days = parseInt(e.currentTarget.dataset.days)
    this.setData({ trendDays: days })
    this.loadTrendStats()
  },

  // 刷新数据
  refreshData() {
    this.loadAllData()
  },

  // 导出数据
  async exportData(e) {
    const type = e.currentTarget.dataset.type
    const { dateRange } = this.data

    this.setData({
      exportProgress: {
        show: true,
        text: '正在准备导出数据...',
        completed: false
      }
    })

    try {
      const result = await wx.cloud.callFunction({
        name: 'application',
        data: {
          action: 'exportData',
          type: type,
          dateRange: dateRange.start && dateRange.end ? dateRange : null
        }
      })

      if (result.result.success) {
        const { data, count } = result.result
        
        // 模拟生成CSV内容
        let csvContent = ''
        if (type === 'applications') {
          csvContent = this.generateApplicationsCsv(data)
        } else if (type === 'clubs') {
          csvContent = this.generateClubsCsv(data)
        }

        this.setData({
          'exportProgress.text': `导出完成！共 ${count} 条记录`,
          'exportProgress.completed': true
        })

        // 这里可以实现文件下载或复制到剪贴板
        wx.setClipboardData({
          data: csvContent,
          success: () => {
            wx.showToast({
              title: '数据已复制到剪贴板',
              icon: 'success'
            })
          }
        })
      }
    } catch (error) {
      console.error('导出数据失败:', error)
      this.setData({
        'exportProgress.text': '导出失败：' + error.message,
        'exportProgress.completed': true
      })
    }
  },

  // 生成申请数据CSV
  generateApplicationsCsv(data) {
    const headers = ['申请人ID', '社团ID', '部门ID', '申请类型', '状态', '生活经历', '期望收获', '申请时间', '审核时间', '审核备注']
    const rows = data.map(item => [
      item._openid,
      item.clubId,
      item.departmentId,
      item.type === 'member' ? '社员' : '干事',
      this.getStatusText(item.status),
      item.lifeExperience || '',
      item.expectedGains || '',
      new Date(item.createTime).toLocaleString(),
      item.reviewTime ? new Date(item.reviewTime).toLocaleString() : '',
      item.reviewNote || ''
    ])

    return [headers, ...rows].map(row => row.join(',')).join('\n')
  },

  // 生成社团数据CSV
  generateClubsCsv(data) {
    const headers = ['社团名称', '描述', '状态', '联系信息', '创建时间', '部门数量']
    const rows = data.map(item => [
      item.name,
      item.description || '',
      item.status === 'active' ? '启用' : '禁用',
      JSON.stringify(item.contactInfo),
      new Date(item.createTime).toLocaleString(),
      item.departments ? item.departments.length : 0
    ])

    return [headers, ...rows].map(row => row.join(',')).join('\n')
  },

  // 获取状态文本
  getStatusText(status) {
    const statusMap = {
      pending: '待审核',
      approved: '已通过',
      rejected: '已拒绝',
      interview: '面试中'
    }
    return statusMap[status] || status
  },

  // 关闭导出弹窗
  closeExportModal() {
    this.setData({
      'exportProgress.show': false
    })
  }
}) 