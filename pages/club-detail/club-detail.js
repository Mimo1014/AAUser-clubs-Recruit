// pages/club-detail/club-detail.js
const app = getApp()
const { getImagePath, getTempFileURL } = require('../../utils/imageManager')

Page({
  data: {
    clubInfo: {},
    showModal: false,
    defaultLogo: '',
    defaultBanner: ''
  },

  onLoad(options) {
    const { id } = options
    if (!id) {
      wx.showToast({
        title: '参数错误',
        icon: 'none'
      })
      wx.navigateBack()
      return
    }
    this.initImages()
    this.loadClubDetail(id)
  },

  async initImages() {
    try {
      const files = [
        getImagePath('system', 'defaultLogo'),
        getImagePath('system', 'defaultBanner')
      ]
      const urls = await getTempFileURL(files)
      this.setData({
        defaultLogo: urls[0]?.tempFileURL || '',
        defaultBanner: urls[1]?.tempFileURL || ''
      })
    } catch (e) {
      console.warn('初始化图片失败', e)
    }
  },

  // 加载社团详情
  loadClubDetail(clubId) {
    wx.showLoading({
      title: '加载中...'
    })

    const db = wx.cloud.database()
    db.collection('clubs').doc(clubId).get()
      .then(res => {
        wx.hideLoading()
        if (res.data) {
          this.setData({
            clubInfo: res.data
          })
          wx.setNavigationBarTitle({
            title: res.data.name
          })
        } else {
          wx.showToast({
            title: '社团不存在',
            icon: 'none'
          })
          wx.navigateBack()
        }
      })
      .catch(err => {
        wx.hideLoading()
        console.error('加载社团详情失败:', err)
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      })
  },

  // 显示部门选择弹窗
  showDepartmentPicker() {
    if (!app.globalData.userInfo) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      wx.switchTab({
        url: '/pages/index/index'
      })
      return
    }

    if (this.data.clubInfo.status !== 'active') {
      wx.showToast({
        title: '该社团暂未招新',
        icon: 'none'
      })
      return
    }

    this.setData({
      showModal: true
    })
  },

  // 隐藏弹窗
  hideModal() {
    this.setData({
      showModal: false
    })
  },

  // 阻止事件冒泡
  stopPropagation() {
    // 阻止点击模态框内容时关闭弹窗
  },

  // 选择部门
  selectDepartment(e) {
    const dept = e.currentTarget.dataset.dept
    this.goToRegister(dept)
  },

  // 确认选择部门
  confirmDepartment(e) {
    const dept = e.currentTarget.dataset.dept
    this.hideModal()
    this.goToRegister(dept)
  },

  // 跳转到报名页面
  goToRegister(department) {
    wx.navigateTo({
      url: `/pages/register/register?clubId=${this.data.clubInfo._id}&departmentId=${department.id}`
    })
  },

  // 复制联系方式
  copyContact(e) {
    const value = e.currentTarget.dataset.value
    if (!value) return
    wx.setClipboardData({
      data: value,
      success: () => wx.showToast({ title: '已复制', icon: 'success' })
    })
  }
}) 