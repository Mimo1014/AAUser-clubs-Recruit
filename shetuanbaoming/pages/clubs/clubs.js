// pages/clubs/clubs.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../utils/imageManager')
const { CacheUtils } = require('../../utils/cache-manager')
const { CLUB_CATEGORIES_WITH_ALL } = require('../../utils/constants')

Page({
  data: {
    clubs: [],
    filteredClubs: [],
    categories: [],
    selectedCategory: '全部',
    searchKeyword: '',
    loading: true,
    // 图片路径
    searchIcon: '',
    emptyIcon: '',
    defaultLogo: '',
    defaultBanner: '',
    contactIcon: ''
  },

  onLoad() {
    // 设置分类
    this.setData({ categories: CLUB_CATEGORIES_WITH_ALL })
    this.initImages()
    this.loadClubs()
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setSelected(1)
    }

    // 页面显示时刷新数据
    this.loadClubs()
  },

  // 初始化图片
  async initImages() {
    try {
      const imageFiles = [
        getImagePath('icons', 'search'),
        getImagePath('system', 'empty'),
        getImagePath('system', 'defaultLogo'),
        getImagePath('system', 'defaultBanner'),
        getImagePath('icons', 'contact')
      ]

      const tempUrls = await getTempFileURL(imageFiles)
      
      this.setData({
        searchIcon: (tempUrls[0] && tempUrls[0].tempFileURL) || '',
        emptyIcon: (tempUrls[1] && tempUrls[1].tempFileURL) || '',
        defaultLogo: (tempUrls[2] && tempUrls[2].tempFileURL) || '',
        defaultBanner: (tempUrls[3] && tempUrls[3].tempFileURL) || '',
        contactIcon: (tempUrls[4] && tempUrls[4].tempFileURL) || ''
      })
    } catch (error) {
      console.error('初始化图片失败:', error)
    }
  },

    // 加载社团列表 - 使用缓存优化
  async loadClubs() {
    this.setData({ loading: true })
    
    try {
      // 使用缓存获取社团列表
      const clubs = await CacheUtils.getCachedClubs()
      
      // 格式化联系方式
      const formattedClubs = clubs.map(c => ({
        ...c,
        contactText: this.formatContact(c.contactInfo)
      }))

      // 批量获取成员数（优化版）
      const clubsWithCounts = await this.batchGetMemberCounts(formattedClubs)

      this.setData({
        clubs: clubsWithCounts,
        filteredClubs: clubsWithCounts,
        loading: false
      })
    } catch (error) {
      console.error('加载社团失败:', error)
      this.fallbackLoadClubs()
    }
  },

  // 批量获取成员数（简化版）
  async batchGetMemberCounts(clubs) {
    const db = wx.cloud.database()
    const _ = db.command
    
    try {
      console.log('开始批量统计成员数...')
      
      // 使用Promise.all并发查询，但限制并发数量
      const batchSize = 5 // 每批处理5个社团
      const batches = []
      
      for (let i = 0; i < clubs.length; i += batchSize) {
        const batch = clubs.slice(i, i + batchSize)
        batches.push(batch)
      }
      
      const results = []
      for (const batch of batches) {
        const batchPromises = batch.map(async (club) => {
          try {
            const countRes = await db.collection('applications')
              .where({
                clubId: club._id,
                status: _.in(['approved', 'interview'])
              })
              .count()
            
            return {
              ...club,
              memberCount: countRes.total || 0
            }
          } catch (error) {
            console.warn(`统计社团 ${club.name} 成员数失败:`, error)
            return {
              ...club,
              memberCount: 0
            }
          }
        })
        
        const batchResults = await Promise.all(batchPromises)
        results.push(...batchResults)
        
        // 批次间稍作延迟，避免并发过高
        if (batches.indexOf(batch) < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100))
        }
      }
      
      console.log('批量统计完成')
      return results
      
    } catch (error) {
      console.warn('批量统计成员数失败，使用降级方案:', error)
      return this.fallbackGetMemberCounts(clubs)
    }
  },

  // 降级方案：单独查询每个社团成员数
  async fallbackGetMemberCounts(clubs) {
    const db = wx.cloud.database()
    const _ = db.command

    const withCounts = await Promise.all(clubs.map(async (c) => {
      try {
        const cnt = await db.collection('applications')
          .where({ clubId: c._id, status: _.in(['approved', 'interview']) })
          .count()
        return { ...c, memberCount: (cnt && cnt.total) || 0 }
      } catch (err) {
        console.warn('统计成员数失败:', err)
        return { ...c, memberCount: 0 }
      }
    }))

    return withCounts
  },

  // 降级加载方案
  async fallbackLoadClubs() {
    const db = wx.cloud.database()
    const _ = db.command
    const MAX_LIMIT = 20 // 小程序端单次查询最大限制为20条
    
    try {
      // 先获取总数
      const countRes = await db.collection('clubs')
        .where({ status: 'active' })
        .count()
      
      const total = countRes.total
      // console.log(`降级方案：社团总数 ${total}`)
      
      // 分批获取所有社团
      let allClubs = []
      const batchTimes = Math.ceil(total / MAX_LIMIT)
      // console.log(`降级方案：需要分${batchTimes}批查询，每批${MAX_LIMIT}条`)
      
      for (let i = 0; i < batchTimes; i++) {
        // console.log(`降级方案：正在查询第${i + 1}批，跳过${i * MAX_LIMIT}条`)
        const res = await db.collection('clubs')
          .where({ status: 'active' })
          .field({
            name: true,
            category: true,
            description: true,
            logo: true,
            bannerImage: true,
            contactInfo: true,
            departments: true,
            createTime: true
          })
          .orderBy('createTime', 'desc')
          .skip(i * MAX_LIMIT)
          .limit(MAX_LIMIT)
          .get()
        
        // console.log(`降级方案：第${i + 1}批查询结果: ${res.data.length}条`)
        allClubs = allClubs.concat(res.data || [])
        // console.log(`降级方案：当前累计: ${allClubs.length}条`)
      }
      
      const baseClubs = allClubs.map(c => ({
        ...c,
        contactText: this.formatContact(c.contactInfo),
        memberCount: 0 // 降级时不统计成员数
      }))

      this.setData({
        clubs: baseClubs,
        filteredClubs: baseClubs,
        loading: false
      })
      
      // console.log(`降级方案加载完成: ${baseClubs.length}个社团`)
    } catch (err) {
      console.error('降级方案加载失败:', err)
      
      // 如果权限错误，尝试不带条件的查询
      if (err.errCode === -502001 || err.errCode === 1) {
        console.log('尝试无条件查询...')
        try {
          const res2 = await db.collection('clubs').get()
          const activeClubs = res2.data.filter(club => club.status === 'active').map(c => ({
            ...c,
            contactText: this.formatContact(c.contactInfo)
          }))

          // 动态统计成员数
          const withCounts = await Promise.all(activeClubs.map(async (c) => {
            try {
              const cnt = await db.collection('applications')
                .where({ clubId: c._id, status: _.in(['approved', 'interview']) })
                .count()
              return { ...c, memberCount: (cnt && cnt.total) || 0 }
            } catch (err2) {
              console.warn('统计成员数失败:', err2)
              return { ...c, memberCount: 0 }
            }
          }))

          this.setData({
            clubs: withCounts,
            filteredClubs: withCounts,
            loading: false
          })
        } catch (err3) {
          console.error('无条件查询也失败:', err3)
          this.setData({
            clubs: [],
            filteredClubs: [],
            loading: false
          })
          
          wx.showToast({
            title: '数据库尚未初始化，请联系管理员',
            icon: 'none',
            duration: 3000
          })
        }
      } else {
        // 如果还是失败，显示空数据和错误信息
        this.setData({
          clubs: [],
          filteredClubs: [],
          loading: false
        })
        
        wx.showToast({
          title: '数据库尚未初始化，请联系管理员',
          icon: 'none',
          duration: 3000
        })
      }
    }
  },

  // 搜索社团
  onSearchInput(e) {
    const keyword = e.detail.value
    this.setData({
      searchKeyword: keyword
    })
    this.filterClubs()
  },

  // 选择分类
  onCategoryChange(e) {
    const category = e.currentTarget.dataset.category
    this.setData({
      selectedCategory: category
    })
    this.filterClubs()
  },

  // 过滤社团
  filterClubs() {
    const { clubs, selectedCategory, searchKeyword } = this.data
    let filtered = clubs

    // 按分类过滤
    if (selectedCategory !== '全部') {
      filtered = filtered.filter(club => club.category === selectedCategory)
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

  // 跳转到社团详情
  goToClubDetail(e) {
    const clubId = e.currentTarget.dataset.clubId
    if (!clubId) {
      wx.showToast({
        title: '社团信息错误',
        icon: 'none'
      })
      return
    }
    
    wx.navigateTo({
      url: `/pages/club-detail/club-detail?id=${clubId}`
    })
  },

  // 联系社团
  contactClub(e) {
    e.stopPropagation() // 阻止事件冒泡
    
    const club = e.currentTarget.dataset.club
    if (!club || !club.contactInfo) {
      wx.showToast({
        title: '联系方式不可用',
        icon: 'none'
      })
      return
    }

    const { qq, wechat, email } = club.contactInfo
    let contactOptions = []
    
    if (qq) contactOptions.push(`QQ: ${qq}`)
    if (wechat) contactOptions.push(`微信: ${wechat}`)
    if (email) contactOptions.push(`邮箱: ${email}`)
    
    if (contactOptions.length === 0) {
      wx.showToast({
        title: '暂无联系方式',
        icon: 'none'
      })
      return
    }

    wx.showActionSheet({
      itemList: contactOptions,
      success: (res) => {
        const selectedOption = contactOptions[res.tapIndex]
        
        // 复制到剪贴板
        const contactValue = selectedOption.split(': ')[1]
        wx.setClipboardData({
          data: contactValue,
          success: () => {
            wx.showToast({
              title: '已复制到剪贴板',
              icon: 'success'
            })
          }
        })
      }
    })
  },

  // 将联系信息对象转为可读字符串
  formatContact(contact) {
    if (!contact) return ''
    const parts = []
    if (contact.qq) parts.push(`QQ: ${contact.qq}`)
    if (contact.wechat) parts.push(`微信: ${contact.wechat}`)
    if (contact.email) parts.push(`邮箱: ${contact.email}`)
    return parts.join('  ')
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadClubs()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  }
}) 