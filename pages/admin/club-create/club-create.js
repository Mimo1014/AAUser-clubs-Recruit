// pages/admin/club-create/club-create.js
const app = getApp()
const { getImagePath, getTempFileURL, uploadFile, previewImage } = require('../../../utils/imageManager')
const { CLUB_CATEGORIES } = require('../../../utils/constants')
const { globalCache } = require('../../../utils/cache-manager')

Page({
  data: {
    formData: {
      name: '',
      category: '',
      description: '',
      introduction: '',
      requirements: '',
      logo: '',
      bannerImage: '',
      contactInfo: {
        qq: '',
        wechat: '',
        email: ''
      },
      departments: [
        {
          id: 'dept_' + Date.now() + '_default', // 添加默认部门ID
          name: '',
          description: '',
          requirements: '',
          maxMembers: '',
          maxOfficers: ''
        }
      ]
    },
    categories: CLUB_CATEGORIES,
    categoryIndex: -1,
    submitting: false,
    // 图片资源
    cameraIcon: ''
  },

  onLoad() {
    this.initUserCheck()
    this.initImages()
  },

  // 用户权限检查
  initUserCheck() {
    const userRole = app.globalData.userRole
    if (userRole !== 'superAdmin') {
      wx.showToast({
        title: '无权限访问',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  // 初始化图片
  async initImages() {
    try {
      const tempUrl = await getTempFileURL(getImagePath('icons', 'camera'))
      this.setData({
        cameraIcon: tempUrl
      })
    } catch (error) {
      console.error('初始化图片失败:', error)
      // 设置为空，页面可以显示默认图标或文字
      this.setData({
        cameraIcon: ''
      })
    }
  },

  // 基本信息输入
  onInputChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    this.setData({
      [`formData.${field}`]: value
    })
  },

  // 分类选择
  onCategoryChange(e) {
    const index = e.detail.value
    this.setData({
      categoryIndex: index,
      'formData.category': this.data.categories[index]
    })
  },

  // 联系方式输入
  onContactChange(e) {
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    this.setData({
      [`formData.contactInfo.${field}`]: value
    })
  },

  // 部门信息修改
  onDepartmentChange(e) {
    const index = e.currentTarget.dataset.index
    const field = e.currentTarget.dataset.field
    const value = e.detail.value
    
    const departments = [...this.data.formData.departments]
    departments[index][field] = value
    
    this.setData({
      'formData.departments': departments
    })
  },

  // 生成部门唯一ID
  generateDepartmentId() {
    return 'dept_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
  },

  // 添加部门
  addDepartment() {
    const departments = [...this.data.formData.departments]
    departments.push({
      id: this.generateDepartmentId(), // 添加唯一ID
      name: '',
      description: '',
      requirements: '',
      maxMembers: '',
      maxOfficers: ''
    })
    
    this.setData({
      'formData.departments': departments
    })
  },

  // 删除部门
  deleteDepartment(e) {
    const index = e.currentTarget.dataset.index
    const departments = [...this.data.formData.departments]
    
    if (departments.length <= 1) {
      wx.showToast({
        title: '至少需要一个部门',
        icon: 'none'
      })
      return
    }
    
    departments.splice(index, 1)
    this.setData({
      'formData.departments': departments
    })
  },

  // 上传Logo
  uploadLogo() {
    this.chooseAndUploadImage('logo', 'clubLogos')
  },

  // 上传横幅
  uploadBanner() {
    this.chooseAndUploadImage('bannerImage', 'clubBanners')
  },

  // 通用图片选择和上传
  chooseAndUploadImage(field, uploadDir) {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        try {
          wx.showLoading({ title: '上传中...' })
          
          const result = await uploadFile(res.tempFilePaths[0], uploadDir)
          
          // 获取临时链接用于预览
          const tempUrl = await getTempFileURL(result.fileID)
          
          this.setData({
            [`formData.${field}`]: result.fileID,
            [`${field}Preview`]: tempUrl
          })
          
          wx.hideLoading()
          wx.showToast({
            title: '上传成功',
            icon: 'success'
          })
        } catch (error) {
          wx.hideLoading()
          console.error('上传失败:', error)
          wx.showToast({
            title: '上传失败',
            icon: 'none'
          })
        }
      }
    })
  },

  // 删除Logo
  deleteLogo() {
    this.setData({
      'formData.logo': '',
      'logoPreview': ''
    })
  },

  // 删除横幅
  deleteBanner() {
    this.setData({
      'formData.bannerImage': '',
      'bannerImagePreview': ''
    })
  },

  // 预览Logo
  previewLogo() {
    if (this.data.formData.logo) {
      previewImage(this.data.formData.logo)
    }
  },

  // 预览横幅
  previewBanner() {
    if (this.data.formData.bannerImage) {
      previewImage(this.data.formData.bannerImage)
    }
  },

  // 表单验证
  validateForm() {
    const { formData } = this.data
    
    if (!formData.name.trim()) {
      wx.showToast({ title: '请输入社团名称', icon: 'none' })
      return false
    }
    
    if (!formData.category) {
      wx.showToast({ title: '请选择社团分类', icon: 'none' })
      return false
    }
    
    if (!formData.description.trim()) {
      wx.showToast({ title: '请输入社团描述', icon: 'none' })
      return false
    }
    
    // 验证部门信息
    for (let i = 0; i < formData.departments.length; i++) {
      const dept = formData.departments[i]
      if (!dept.name.trim()) {
        wx.showToast({ title: `请输入部门${i+1}的名称`, icon: 'none' })
        return false
      }
      const m = Number(dept.maxMembers)
      const o = Number(dept.maxOfficers)
      if (!Number.isInteger(m) || m <= 0) {
        wx.showToast({ title: `部门${i+1}的社员名额需为正整数`, icon: 'none' })
        return false
      }
      if (!Number.isInteger(o) || o <= 0) {
        wx.showToast({ title: `部门${i+1}的干事名额需为正整数`, icon: 'none' })
        return false
      }
    }
    
    return true
  },

  // 提交表单
  async submitForm() {
    if (!this.validateForm()) return
    if (this.data.submitting) return
    
    this.setData({ submitting: true })
    
    try {
      const { formData } = this.data
      
      // 构造社团数据
      const clubData = {
        name: formData.name.trim(),
        category: formData.category,
        description: formData.description.trim(),
        introduction: formData.introduction.trim() || '',
        requirements: formData.requirements.trim() || '',
        logo: formData.logo || '',
        bannerImage: formData.bannerImage || '',
        contactInfo: {
          qq: formData.contactInfo.qq.trim() || '',
          wechat: formData.contactInfo.wechat.trim() || '',
          email: formData.contactInfo.email.trim() || ''
        },
        departments: formData.departments.map(dept => ({
          name: dept.name.trim(),
          description: dept.description.trim() || '',
          requirements: dept.requirements.trim() || '',
          maxMembers: Number(dept.maxMembers),
          maxOfficers: Number(dept.maxOfficers)
        })).filter(dept => dept.name), // 过滤掉空名称的部门
        status: 'active',
        memberCount: 0,
        adminOpenid: app.globalData.openid,
        createTime: new Date(),
        updateTime: new Date()
      }
      
      wx.showLoading({ title: '创建中...' })
      
      // 保存到数据库
      const db = wx.cloud.database()
      const result = await db.collection('clubs').add({
        data: clubData
      })
      
      wx.hideLoading()
      
      if (result._id) {
        // 清除社团相关缓存
        globalCache.delete('clubs_manage_all')
        globalCache.delete('clubs_active')
        console.log('创建社团成功，已清除缓存')
        
        wx.showToast({
          title: '创建成功',
          icon: 'success'
        })
        
        // 延迟跳转回管理页面
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        throw new Error('创建失败')
      }
      
    } catch (error) {
      wx.hideLoading()
      console.error('创建社团失败:', error)
      wx.showToast({
        title: error.message || '创建失败',
        icon: 'none'
      })
    } finally {
      this.setData({ submitting: false })
    }
  }
}) 