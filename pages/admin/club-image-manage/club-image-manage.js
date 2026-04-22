const app = getApp()
const { getImagePath, getTempFileURL, uploadFile } = require('../../../utils/imageManager')
const { globalCache } = require('../../../utils/cache-manager')

Page({
  data: {
    clubs: [],
    filteredClubs: [],
    searchKeyword: '',
    selectedClubId: '',
    selectedClubName: '',
    logoFileId: '',
    bannerFileId: '',
    logoPreview: '',
    bannerPreview: '',
    defaultLogo: '',
    defaultBanner: '',
    saving: false
  },

  onLoad() {
    this.guard()
    this.initImages()
    this.loadClubs()
  },

  onShow() {
    this.loadClubs()
  },

  guard() {
    const role = app.globalData.userRole || 'student'
    if (role === 'student') {
      wx.showToast({ title: '无权限访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1200)
    }
  },

  async initImages() {
    try {
      const urls = await getTempFileURL([
        getImagePath('system', 'defaultLogo'),
        getImagePath('system', 'defaultBanner')
      ])
      this.setData({
        defaultLogo: urls[0]?.tempFileURL || '',
        defaultBanner: urls[1]?.tempFileURL || ''
      })
    } catch (error) {
      console.warn('图片管理页初始化默认图失败:', error)
    }
  },

  async loadClubs() {
    try {
      wx.showLoading({ title: '加载中...' })
      const db = wx.cloud.database()
      const countRes = await db.collection('clubs').count()
      const total = countRes.total || 0
      const MAX_LIMIT = 20
      const batchTimes = Math.ceil(total / MAX_LIMIT)
      let allClubs = []

      for (let i = 0; i < batchTimes; i++) {
        const res = await db.collection('clubs')
          .field({ name: true, category: true, logo: true, bannerImage: true, createTime: true })
          .orderBy('createTime', 'desc')
          .skip(i * MAX_LIMIT)
          .limit(MAX_LIMIT)
          .get()
        allClubs = allClubs.concat(res.data || [])
      }

      this.setData({ clubs: allClubs, filteredClubs: allClubs })
      wx.hideLoading()
    } catch (error) {
      wx.hideLoading()
      console.error('加载社团列表失败:', error)
      wx.showToast({ title: '加载社团失败', icon: 'none' })
    }
  },

  onSearchInput(e) {
    const keyword = (e.detail.value || '').trim()
    const lowerKeyword = keyword.toLowerCase()
    const filteredClubs = lowerKeyword
      ? this.data.clubs.filter(club => (club.name || '').toLowerCase().includes(lowerKeyword))
      : this.data.clubs

    this.setData({
      searchKeyword: keyword,
      filteredClubs
    })
  },

  async selectClub(e) {
    const clubId = e.currentTarget.dataset.id
    const club = this.data.clubs.find(item => item._id === clubId)
    if (!club) return

    let logoPreview = ''
    let bannerPreview = ''

    try {
      const fileList = []
      if (club.logo) fileList.push(club.logo)
      if (club.bannerImage) fileList.push(club.bannerImage)

      if (fileList.length) {
        const urls = await getTempFileURL(fileList)
        const urlMap = {}
        ;(urls || []).forEach(item => {
          if (item && item.fileID) {
            urlMap[item.fileID] = item.tempFileURL || ''
          }
        })
        logoPreview = urlMap[club.logo] || ''
        bannerPreview = urlMap[club.bannerImage] || ''
      }
    } catch (error) {
      console.warn('读取社团图片预览失败，将显示默认图:', error)
    }

    this.setData({
      selectedClubId: club._id,
      selectedClubName: club.name || '',
      logoFileId: club.logo || '',
      bannerFileId: club.bannerImage || '',
      logoPreview,
      bannerPreview
    })
  },

  uploadLogo() {
    this.chooseAndUploadImage('logo')
  },

  uploadBanner() {
    this.chooseAndUploadImage('banner')
  },

  chooseAndUploadImage(type) {
    if (!this.data.selectedClubId) {
      wx.showToast({ title: '请先选择社团', icon: 'none' })
      return
    }

    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async res => {
        try {
          const uploadDir = type === 'logo' ? 'clubLogos' : 'clubBanners'
          const result = await uploadFile(res.tempFilePaths[0], uploadDir)
          const preview = await getTempFileURL(result.fileID)

          if (type === 'logo') {
            this.setData({ logoFileId: result.fileID, logoPreview: preview })
          } else {
            this.setData({ bannerFileId: result.fileID, bannerPreview: preview })
          }
        } catch (error) {
          console.error('上传图片失败:', error)
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      }
    })
  },

  clearLogo() {
    this.setData({ logoFileId: '', logoPreview: '' })
  },

  clearBanner() {
    this.setData({ bannerFileId: '', bannerPreview: '' })
  },

  async saveImages() {
    if (!this.data.selectedClubId) {
      wx.showToast({ title: '请先选择社团', icon: 'none' })
      return
    }
    if (this.data.saving) return

    this.setData({ saving: true })

    try {
      const db = wx.cloud.database()
      await db.collection('clubs').doc(this.data.selectedClubId).update({
        data: {
          logo: this.data.logoFileId,
          bannerImage: this.data.bannerFileId,
          updateTime: new Date()
        }
      })

      const updatedClubs = this.data.clubs.map(club => {
        if (club._id !== this.data.selectedClubId) return club
        return {
          ...club,
          logo: this.data.logoFileId,
          bannerImage: this.data.bannerFileId
        }
      })

      globalCache.delete('clubs_manage_all')
      globalCache.delete('clubs_active')
      globalCache.delete(`club_detail_${this.data.selectedClubId}`)
      const userOpenid = app.globalData.openid
      if (userOpenid) {
        globalCache.delete(`clubs_manage_admin_${userOpenid}`)
      }

      this.setData({ clubs: updatedClubs })
      this.onSearchInput({ detail: { value: this.data.searchKeyword } })

      wx.showToast({ title: '图片已保存', icon: 'success' })
    } catch (error) {
      console.error('保存社团图片失败:', error)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  }
})
