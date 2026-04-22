// pages/register/register.js
const app = getApp()
const { uploadFile, getTempFileURL, previewImage, getImagePath } = require('../../utils/imageManager')
const { createButtonDebounce } = require('../../utils/throttle')

Page({
  data: {
    clubInfo: {},
    selectedDepartment: {},
    applicationType: 'member', // member 或 officer
    personalPhoto: '',
    personalPhotoPreview: '',
    formData: {
      realName: '',
      studentId: '',
      phone: '',
      major: '',
      grade: '',
      politicalStatus: '', // 政治面貌
      gender: '',          // 性别
      college: '',         // 学院
      lifeExperience: '',
      expectedGain: '',
      selfIntroduction: '',
      specialSkills: ''
    },
    gradeOptions: ['大一', '大二', '大三', '大四','研一','研二','研三'],
    gradeIndex: -1,
    // 政治面貌选项
    politicalOptions: ['群众', '共青团员', '民主党派', '无党派人士', '其他'],
    politicalIndex: -1,
    // 性别选项
    genderOptions: ['男', '女'],
    genderIndex: -1,
    submitting: false,
    // 图片资源
    cameraIcon: '',
    // 部门选择
    departmentNames: [],
    primaryIndex: -1,
    secondaryIndex: -1,
    primaryDepartmentId: '',
    secondaryDepartmentId: '',
    primaryDepartmentName: '',
    secondaryDepartmentName: '',
    // 是否服从调剂
    obeyAdjustment: null // null表示未选择，true表示服从，false表示不服从
  },

  onLoad(options) {
    const { clubId, departmentId } = options
    if (!clubId) {
      wx.showToast({ title: '参数错误', icon: 'none' })
      wx.navigateBack()
      return
    }

    // 创建防抖提交函数
    this.debouncedSubmit = createButtonDebounce(this.doSubmitApplication.bind(this), 2000)

    this.loadClubInfo(clubId, departmentId)
    this.loadUserInfo()
    this.initImages()
  },

  // 初始化图片
  async initImages() {
    try {
      const cameraUrl = await getTempFileURL(getImagePath('icons', 'camera'))
      this.setData({ cameraIcon: cameraUrl })
    } catch (error) {
      console.error('初始化图片失败:', error)
      // 设置为空，页面可以显示文字提示
      this.setData({ cameraIcon: '' })
    }
  },

  // 生成部门唯一ID
  generateDepartmentId() {
    return 'dept_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
  },

  // 确保部门有ID（兼容旧数据）
  ensureDepartmentsHaveId(departments) {
    return (departments || []).map((dept, index) => {
      if (!dept.id) {
        // 为旧数据生成ID，使用索引确保一致性
        dept.id = `dept_legacy_${index}_${dept.name.replace(/[^a-zA-Z0-9]/g, '')}`
      }
      return dept
    })
  },

  // 加载社团和部门信息
  loadClubInfo(clubId, departmentId) {
    const db = wx.cloud.database()
    db.collection('clubs').doc(clubId).get()
      .then(res => {
        if (res.data) {
          // 确保所有部门都有ID
          const departmentsWithId = this.ensureDepartmentsHaveId(res.data.departments)
          const names = departmentsWithId.map(d => d.name)
          const department = departmentId ? departmentsWithId.find(dept => dept.id === departmentId) : null
          
          this.setData({
            clubInfo: {...res.data, departments: departmentsWithId},
            selectedDepartment: department || {},
            departmentNames: names
          })
        }
      })
      .catch(err => {
        console.error('加载社团信息失败:', err)
        wx.showToast({ title: '加载失败', icon: 'none' })
      })
  },

  // 加载用户信息
  loadUserInfo() {
    if (app.globalData.userInfo) {
      this.setData({
        'formData.realName': app.globalData.userInfo.realName || '',
        'formData.studentId': app.globalData.userInfo.studentId || '',
        'formData.phone': app.globalData.userInfo.phone || '',
        'formData.major': app.globalData.userInfo.major || '',
        'formData.grade': app.globalData.userInfo.grade || '',
        'formData.politicalStatus': app.globalData.userInfo.politicalStatus || '',
        'formData.gender': app.globalData.userInfo.gender || '',
        'formData.college': app.globalData.userInfo.college || ''
      })
      // 设置年级索引
      if (app.globalData.userInfo.grade) {
        const gradeIndex = this.data.gradeOptions.indexOf(app.globalData.userInfo.grade)
        this.setData({ gradeIndex: gradeIndex >= 0 ? gradeIndex : -1 })
      }
      // 设置政治面貌索引
      if (app.globalData.userInfo.politicalStatus) {
        const politicalIndex = this.data.politicalOptions.indexOf(app.globalData.userInfo.politicalStatus)
        this.setData({ politicalIndex: politicalIndex >= 0 ? politicalIndex : -1 })
      }
      // 设置性别索引
      if (app.globalData.userInfo.gender) {
        const genderIndex = this.data.genderOptions.indexOf(app.globalData.userInfo.gender)
        this.setData({ genderIndex: genderIndex >= 0 ? genderIndex : -1 })
      }
    }
  },

  // 选择报名类型
  selectType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({ applicationType: type })
  },

  onPrimaryChange(e){
    const idx = parseInt(e.detail.value)
    const dept = (this.data.clubInfo.departments || [])[idx]
    this.setData({ 
      primaryIndex: idx, 
      primaryDepartmentId: dept ? dept.id : '',
      primaryDepartmentName: dept ? dept.name : ''
    })
  },
  onSecondaryChange(e){
    const idx = parseInt(e.detail.value)
    const dept = (this.data.clubInfo.departments || [])[idx]
    this.setData({ 
      secondaryIndex: idx, 
      secondaryDepartmentId: dept ? dept.id : '',
      secondaryDepartmentName: dept ? dept.name : ''
    })
  },

  // 选择是否服从调剂
  selectAdjustment(e) {
    const value = e.currentTarget.dataset.value
    console.log('选择调剂选项:', value, typeof value)
    this.setData({ 
      obeyAdjustment: value === 'true'
    })
    console.log('设置后的值:', this.data.obeyAdjustment)
  },

  // 上传照片
  uploadPhoto() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const filePath = res.tempFilePaths[0]
        this.uploadToCloud(filePath)
      },
      fail: (err) => {
        console.error('选择图片失败:', err)
      }
    })
  },

  // 上传到云存储
  async uploadToCloud(filePath) {
    wx.showLoading({ title: '上传中...' })
    try {
      // 统一到 images/uploads/applications/
      const result = await uploadFile(filePath, 'applications')
      const tempUrl = await getTempFileURL(result.fileID)
      this.setData({ personalPhoto: result.fileID, personalPhotoPreview: tempUrl })
      wx.showToast({ title: '上传成功', icon: 'success' })
    } catch (err) {
      console.error('上传失败:', err)
      wx.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  // 预览照片
  async previewPhoto() {
    if (!this.data.personalPhoto) return
    try {
      await previewImage(this.data.personalPhoto)
    } catch (e) {
      const url = await getTempFileURL(this.data.personalPhoto)
      wx.previewImage({ urls: [url] })
    }
  },

  // 删除照片
  deletePhoto() {
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这张照片吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ personalPhoto: '', personalPhotoPreview: '' })
        }
      }
    })
  },

  // 表单输入
  onFieldInput(e) {
    const field = e.currentTarget.dataset.field
    let value = e.detail.value
    if (field === 'studentId') {
      // 仅保留数字，限制为8位
      value = (value || '').replace(/\D/g, '').slice(0, 8)
    }
    this.setData({ [`formData.${field}`]: value })
  },

  // 年级选择
  onGradeChange(e) {
    const index = e.detail.value
    this.setData({ gradeIndex: index, 'formData.grade': this.data.gradeOptions[index] })
  },

  // 政治面貌选择
  onPoliticalChange(e) {
    const index = e.detail.value
    this.setData({ politicalIndex: index, 'formData.politicalStatus': this.data.politicalOptions[index] })
  },

  // 性别选择
  onGenderChange(e) {
    const index = e.detail.value
    this.setData({ genderIndex: index, 'formData.gender': this.data.genderOptions[index] })
  },

  // 验证表单
  validateForm() {
    const { formData, personalPhoto, applicationType, primaryDepartmentId, obeyAdjustment } = this.data
    // 个人照片改为非必填项
    // if (!personalPhoto) { wx.showToast({ title: '请上传个人照片', icon: 'none' }); return false }
    if (!formData.realName.trim()) { wx.showToast({ title: '请填写真实姓名', icon: 'none' }); return false }
    if (!formData.studentId.trim()) { wx.showToast({ title: '请填写学号', icon: 'none' }); return false }
    if (!/^\d{8}$/.test(formData.studentId)) { wx.showToast({ title: '学号必须为8位数字', icon: 'none' }); return false }
    if (!formData.phone.trim() || !/^1[3-9]\d{9}$/.test(formData.phone)) { wx.showToast({ title: '请填写正确的手机号', icon: 'none' }); return false }
    if (!formData.major.trim()) { wx.showToast({ title: '请填写专业', icon: 'none' }); return false }
    if (!formData.grade) { wx.showToast({ title: '请选择年级', icon: 'none' }); return false }
    if (!formData.politicalStatus) { wx.showToast({ title: '请选择政治面貌', icon: 'none' }); return false }
    if (!formData.gender) { wx.showToast({ title: '请选择性别', icon: 'none' }); return false }
    if (!formData.college.trim()) { wx.showToast({ title: '请填写学院', icon: 'none' }); return false }
    if (!formData.lifeExperience.trim()) { wx.showToast({ title: '请填写个人简历', icon: 'none' }); return false }
    if (!formData.selfIntroduction.trim()) { wx.showToast({ title: '请填写自我介绍及对社团的认识', icon: 'none' }); return false }
    // 想要的收获改为选填项
    // if (!formData.expectedGain.trim()) { wx.showToast({ title: '请填写想要的收获', icon: 'none' }); return false }
    if (applicationType === 'officer' && !primaryDepartmentId) { wx.showToast({ title: '请选择第一志愿部门', icon: 'none' }); return false }
    if (applicationType === 'officer' && obeyAdjustment === null) { wx.showToast({ title: '请选择是否服从调剂', icon: 'none' }); return false }
    return true
  },

  // 提交申请 - 使用防抖版本
  submitApplication() {
    this.debouncedSubmit()
  },

  // 实际提交逻辑
  doSubmitApplication() {
    if (!this.validateForm()) { return }
    this.setData({ submitting: true })

    const applicationData = {
      personalPhoto: this.data.personalPhoto,
      // 基本信息快照，便于管理员审核
      realName: this.data.formData.realName.trim(),
      studentId: this.data.formData.studentId.trim(),
      phone: this.data.formData.phone.trim(),
      major: this.data.formData.major.trim(),
      grade: this.data.formData.grade,
      politicalStatus: this.data.formData.politicalStatus,
      gender: this.data.formData.gender,
      college: this.data.formData.college.trim(),
      // 报名文本
      lifeExperience: this.data.formData.lifeExperience.trim(),
      expectedGains: this.data.formData.expectedGain.trim(),
      selfIntroduction: this.data.formData.selfIntroduction.trim(),
      specialSkills: this.data.formData.specialSkills.trim(),
      // officer 志愿
      primaryDepartmentId: this.data.primaryDepartmentId || '',
      secondaryDepartmentId: this.data.secondaryDepartmentId || '',
      // 是否服从调剂
      obeyAdjustment: this.data.applicationType === 'officer' ? this.data.obeyAdjustment : null
    }

    wx.cloud.callFunction({
      name: 'application',
      data: {
        action: 'create',
        clubId: this.data.clubInfo._id,
        // 兼容旧字段，后端忽略 departmentId
        departmentId: this.data.selectedDepartment.id,
        type: this.data.applicationType,
        applicationData
      }
    }).then(res => {
      this.setData({ submitting: false })
      if (res.result.success) {
        this.updateUserInfo()
        wx.showModal({
          title: '申请提交成功',
          content: '您的申请已提交，请耐心等待管理员审核结果。',
          showCancel: false,
          success: () => { wx.navigateBack() }
        })
      } else {
        wx.showToast({ title: res.result.error || '申请失败', icon: 'none' })
      }
    }).catch(err => {
      this.setData({ submitting: false })
      console.error('提交申请失败:', err)
      wx.showToast({ title: '提交失败', icon: 'none' })
    })
  },

  // 更新用户基本信息
  updateUserInfo() {
    const db = wx.cloud.database()
    db.collection('users').where({ _openid: app.globalData.openid }).update({
      data: {
        realName: this.data.formData.realName,
        studentId: this.data.formData.studentId,
        phone: this.data.formData.phone,
        major: this.data.formData.major,
        grade: this.data.formData.grade,
        politicalStatus: this.data.formData.politicalStatus,
        gender: this.data.formData.gender,
        college: this.data.formData.college,
        updateTime: new Date()
      }
    }).catch(err => { console.error('更新用户信息失败:', err) })
  }
}) 