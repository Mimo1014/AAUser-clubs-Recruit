// pages/profile-edit/profile-edit.js
const app = getApp()

Page({
  data: {
    currentAvatar: '',
    previewAvatar: '',
    nickname: ''
  },

  onLoad(options) {
    const ui = app.globalData.userInfo || {}
    this.setData({
      currentAvatar: ui.avatarUrl || '',
      nickname: ui.nickName || ''
    })
    this.fromLogin = options && options.from === 'login'
  },

  onChooseAvatar(e) {
    const url = e.detail.avatarUrl
    this.setData({ previewAvatar: url })
  },

  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value })
  },

  async onSave() {
    const db = wx.cloud.database()
    const openid = app.globalData.openid
    if (!openid) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      return
    }

    wx.showLoading({ title: '保存中...' })
    try {
      let avatarUrl = this.data.currentAvatar
      if (this.data.previewAvatar) {
        const ext = this.data.previewAvatar.split('.').pop() || 'jpg'
        const res = await wx.cloud.uploadFile({
          cloudPath: `images/uploads/avatars/${openid}.${ext}`,
          filePath: this.data.previewAvatar
        })
        avatarUrl = res.fileID
      }

      const nick = this.data.nickname && this.data.nickname.trim()
      const data = {
        nickName: nick || '微信用户',
        avatarUrl,
        updateTime: new Date()
      }

      // 写入 users 文档，优先 _id=openId
      await db.collection('users').doc(openid).set({ data: { _id: openid, role: app.globalData.userRole || 'student', createTime: new Date(), ...data } })
        .catch(() => db.collection('users').doc(openid).update({ data }))

      // 更新内存
      app.globalData.userInfo = { ...(app.globalData.userInfo || {}), nickName: data.nickName, avatarUrl }

      wx.showToast({ title: '已保存' })
      setTimeout(() => {
        if (this.fromLogin) {
          // 登录首次完善后走原始流转
          wx.switchTab({ url: '/pages/index/index' })
        } else {
          wx.navigateBack({ delta: 1 })
        }
      }, 400)
    } catch (e) {
      console.error(e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  }
}) 