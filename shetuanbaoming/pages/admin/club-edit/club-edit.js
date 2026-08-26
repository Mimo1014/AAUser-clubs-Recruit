// pages/admin/club-edit/club-edit.js
const app = getApp()
const { getImagePath, getTempFileURL, uploadFile, previewImage } = require('../../../utils/imageManager')
const { CLUB_CATEGORIES } = require('../../../utils/constants')
const { globalCache } = require('../../../utils/cache-manager')

Page({
  data: {
    clubId: '',
    categories: CLUB_CATEGORIES,
    categoryIndex: -1,
    submitting: false,
    // 资源
    cameraIcon: '',
    defaultLogo: '',
    defaultBanner: '',
    // 表单
    formData: {
      name: '',
      category: '',
      description: '',
      introduction: '',
      requirements: '',
      logo: '',
      bannerImage: '',
      contactInfo: { qq: '', wechat: '', email: '' },
      departments: []
    },
    logoPreview: '',
    bannerImagePreview: ''
  },

  onLoad(options) {
    const { id } = options || {}
    if (!id) {
      wx.showToast({ title: '缺少社团ID', icon: 'none' })
      wx.navigateBack()
      return
    }
    this.setData({ clubId: id })
    this.initImages()
    this.guard()
    this.loadClub()
  },

  async guard() {
    const role = app.globalData.userRole || 'student'
    if (role === 'student') {
      wx.showToast({ title: '无权限访问', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1200)
      return
    }
  },

  async initImages() {
    try {
      const files = [
        getImagePath('icons', 'camera'),
        getImagePath('system', 'defaultLogo'),
        getImagePath('system', 'defaultBanner')
      ]
      const urls = await getTempFileURL(files)
      this.setData({
        cameraIcon: urls[0]?.tempFileURL || '',
        defaultLogo: urls[1]?.tempFileURL || '',
        defaultBanner: urls[2]?.tempFileURL || ''
      })
    } catch (e) {
      console.warn('编辑页图片初始化失败', e)
    }
  },

  async loadClub() {
    try {
      wx.showLoading({ title: '加载中...' })
      const db = wx.cloud.database()
      const res = await db.collection('clubs').doc(this.data.clubId).get()
      const club = res.data
      if (!club) throw new Error('社团不存在')

      // 权限：若为普通管理员，仅允许编辑自己管理的社团
      if ((app.globalData.userRole || 'student') === 'admin') {
        // 获取当前用户信息，检查clubId
        const userRes = await db.collection('users').doc(app.globalData.openid).get()
        if (!userRes.data || userRes.data.clubId !== this.data.clubId) {
          wx.hideLoading()
          wx.showToast({ title: '无权限编辑此社团', icon: 'none' })
          setTimeout(() => wx.navigateBack(), 1200)
          return
        }
      }

      // 预览链接
      const [logoUrl, bannerUrl] = await Promise.all([
        club.logo ? getTempFileURL(club.logo) : Promise.resolve(''),
        club.bannerImage ? getTempFileURL(club.bannerImage) : Promise.resolve('')
      ])

      const categoryIndex = this.data.categories.indexOf(club.category)

      this.setData({
        formData: {
          name: club.name || '',
          category: club.category || '',
          description: club.description || '',
          introduction: club.introduction || '',
          requirements: club.requirements || '',
          logo: club.logo || '',
          bannerImage: club.bannerImage || '',
          contactInfo: club.contactInfo || { qq: '', wechat: '', email: '' },
          departments: Array.isArray(club.departments) ? 
            club.departments.map(dept => this.ensureDepartmentId({...dept})) : []
        },
        categoryIndex: categoryIndex >= 0 ? categoryIndex : -1,
        logoPreview: logoUrl,
        bannerImagePreview: bannerUrl
      })
      wx.hideLoading()
    } catch (e) {
      wx.hideLoading()
      console.error(e)
      wx.showToast({ title: e.message || '加载失败', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1200)
    }
  },

  // 表单输入
  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    this.setData({ [`formData.${field}`]: value })
  },

  onCategoryChange(e) {
    const index = Number(e.detail.value)
    this.setData({ categoryIndex: index, 'formData.category': this.data.categories[index] })
  },

  onContactChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    this.setData({ [`formData.contactInfo.${field}`]: value })
  },

  onDepartmentChange(e) {
    const index = e.currentTarget.dataset.index
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    const departments = [...this.data.formData.departments]
    departments[index][field] = value
    this.setData({ 'formData.departments': departments })
  },

  // 生成部门唯一ID
  generateDepartmentId() {
    return 'dept_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
  },

  // 确保部门有ID
  ensureDepartmentId(department) {
    if (!department.id) {
      department.id = this.generateDepartmentId()
    }
    return department
  },

  addDepartment() {
    const departments = [...this.data.formData.departments]
    departments.push({ 
      id: this.generateDepartmentId(), // 添加唯一ID
      name: '', 
      description: '', 
      requirements: '' 
    })
    this.setData({ 'formData.departments': departments })
  },

  deleteDepartment(e) {
    const index = e.currentTarget.dataset.index
    const departments = [...this.data.formData.departments]
    departments.splice(index, 1)
    this.setData({ 'formData.departments': departments })
  },

  // 图片处理
  uploadLogo() { this.chooseAndUploadImage('logo', 'clubLogos') },
  uploadBanner() { this.chooseAndUploadImage('bannerImage', 'clubBanners') },

  chooseAndUploadImage(field, uploadDir) {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        try {
          wx.showLoading({ title: '上传中...' })
          const result = await uploadFile(res.tempFilePaths[0], uploadDir)
          const tempUrl = await getTempFileURL(result.fileID)
          this.setData({ [`formData.${field}`]: result.fileID, [`${field}Preview`]: tempUrl })
          wx.hideLoading()
          wx.showToast({ title: '上传成功', icon: 'success' })
        } catch (e) {
          wx.hideLoading()
          console.error(e)
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      }
    })
  },

  previewLogo() { if (this.data.formData.logo) previewImage(this.data.formData.logo) },
  previewBanner() { if (this.data.formData.bannerImage) previewImage(this.data.formData.bannerImage) },

  deleteLogo() { this.setData({ 'formData.logo': '', logoPreview: '' }) },
  deleteBanner() { this.setData({ 'formData.bannerImage': '', bannerImagePreview: '' }) },

  // 校验
  validateForm() {
    const f = this.data.formData
    if (!f.name.trim()) return wx.showToast({ title: '请输入社团名称', icon: 'none' }), false
    if (!f.category) return wx.showToast({ title: '请选择分类', icon: 'none' }), false
    if (!f.description.trim()) return wx.showToast({ title: '请输入描述', icon: 'none' }), false
    for (let i = 0; i < (f.departments || []).length; i++) {
      if (!f.departments[i].name.trim()) {
        wx.showToast({ title: `部门${i + 1}缺少名称`, icon: 'none' })
        return false
      }
    }
    return true
  },

  // 保存
  async saveClub() {
    if (this.data.submitting) return
    if (!this.validateForm()) return
    this.setData({ submitting: true })

    try {
      const db = wx.cloud.database()
      const data = { ...this.data.formData, updateTime: new Date() }
      await db.collection('clubs').doc(this.data.clubId).update({ data })
      
      // 清除社团相关缓存
      globalCache.delete('clubs_manage_all')
      globalCache.delete('clubs_active')
      globalCache.delete(`club_detail_${this.data.clubId}`)
      // 清除所有社团管理员的缓存
      const keys = Array.from(globalCache.cache.keys())
      keys.forEach(key => {
        if (key.startsWith('clubs_manage_admin_')) {
          globalCache.delete(key)
        }
      })
      console.log('编辑社团成功，已清除缓存')
      
      wx.showToast({ title: '已保存', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1200)
    } catch (e) {
      console.error('保存失败', e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ submitting: false })
    }
  }
})