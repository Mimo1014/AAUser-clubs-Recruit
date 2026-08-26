Page({
  data: {
    loggingIn: false,
    agreedToPolicy: false, // 是否同意隐私政策
  },

  onLoad() {
    // 若已登录则直接分流
    const app = getApp()
    if (app?.globalData?.openid) {
      this.redirectAfterLogin()
    }
  },

  // 切换隐私政策同意状态
  toggleAgreement() {
    this.setData({
      agreedToPolicy: !this.data.agreedToPolicy
    })
  },

  // 显示用户服务协议
  showUserAgreement(e) {
    // catchtap 已经阻止事件冒泡，无需手动调用 stopPropagation
    wx.navigateTo({
      url: '/pages/user-agreement/user-agreement'
    })
  },

  // 显示隐私政策
  showPrivacyPolicy(e) {
    // catchtap 已经阻止事件冒泡，无需手动调用 stopPropagation
    wx.navigateTo({
      url: '/pages/privacy-policy/privacy-policy'
    })
  },

  getUserProfile() {
    // 检查是否同意隐私政策
    if (!this.data.agreedToPolicy) {
      wx.showToast({ 
        title: '请先同意隐私政策', 
        icon: 'none' 
      })
      return
    }

    wx.getUserProfile({
      desc: '用于登录',
      success: (res) => {
        const app = getApp()
        app.globalData.userInfo = res.userInfo
        this.login(res.userInfo)
      },
      fail: () => {
        wx.showToast({ title: '未授权', icon: 'none' })
      }
    })
  },

  async login(userInfo) {
    if (this.data.loggingIn) return
    this.setData({ loggingIn: true })
    const app = getApp()
    try {
      wx.showLoading({ title: '登录中...' })
      const result = await wx.cloud.callFunction({ name: 'login', data: { userInfo } })
      if (!result?.result?.success) throw new Error(result?.result?.error || '登录失败')

      // 写入全局
      app.globalData.openid = result.result.data.openid
      app.globalData.userInfo = result.result.data.userInfo

      wx.showToast({ title: '登录成功', icon: 'success' })
      // 若为新用户，或缺少头像/昵称，或昵称为默认值，先完善资料
      const userNickName = app.globalData.userInfo?.nickName
      const needEdit = result.result.data.isNewUser || 
                      !userNickName || 
                      userNickName === '微信用户' || 
                      !app.globalData.userInfo?.avatarUrl
      if (needEdit) {
        wx.redirectTo({ url: '/pages/profile-edit/profile-edit?from=login' })
        return
      }
      await this.redirectAfterLogin()
    } catch (e) {
      console.error(e)
      wx.showToast({ title: e.message || '登录失败', icon: 'none' })
    } finally {
      wx.hideLoading()
      this.setData({ loggingIn: false })
    }
  },

  async redirectAfterLogin() {
    try {
      const res = await wx.cloud.callFunction({ name: 'setup', data: { action: 'getSuperAdminCount' } })
      const total = res?.result?.data?.total || 0
      if (total === 0) {
        // 系统未初始化，引导到初始化页
        wx.redirectTo({ url: '/pages/setup/setup' })
      } else {
        // 正常进入首页 Tab
        wx.switchTab({ url: '/pages/index/index' })
      }
    } catch (e) {
      console.warn('跳转判断失败', e)
      wx.switchTab({ url: '/pages/index/index' })
    }
  },

  // 跳过登录，以游客身份浏览
  skipLogin() {
    wx.switchTab({ 
      url: '/pages/clubs/clubs' 
    })
  }
}) 