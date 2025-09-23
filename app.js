// app.js
App({
  onLaunch() {
    console.log('小程序启动')
    
    // 初始化云开发
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      console.log('开始初始化云开发')
      wx.cloud.init({
        env: 'mimo1314-0gp1aimk043b838e',
        traceUser: true
      })
      console.log('云开发初始化完成')
    }

    // 获取用户信息
    this.getUserProfile()
  },

  // 获取用户信息
  getUserProfile() {
    const that = this
    wx.getSetting({
      success: res => {
        if (res.authSetting['scope.userInfo']) {
          wx.getUserInfo({
            success: res => {
              that.globalData.userInfo = res.userInfo
              if (that.userInfoReadyCallback) {
                that.userInfoReadyCallback(res)
              }
            }
          })
        }
      }
    })
  },

  // 检查用户权限（优先按 _id = openid 查询）
  checkUserRole() {
    return new Promise((resolve, reject) => {
      if (!this.globalData.openid) {
        resolve({ role: this.globalData.userRole || 'student' })
        return
      }
      const db = wx.cloud.database()
      db.collection('users').doc(this.globalData.openid).get()
        .then(res => {
          const user = res.data || null
          if (user) {
            this.globalData.userRole = user.role || 'student'
            this.globalData.clubId = user.clubId || null
            resolve(user)
          } else {
            // 兼容：若 doc 不存在，回退一次 where 查询
            return db.collection('users').where({ openid: this.globalData.openid }).limit(1).get().then(r => {
              const u = (r.data && r.data[0]) || null
              if (u) {
                this.globalData.userRole = u.role || 'student'
                this.globalData.clubId = u.clubId || null
                resolve(u)
              } else {
                this.globalData.userRole = 'student'
                resolve({ role: 'student' })
              }
            })
          }
        })
        .catch(err => reject(err))
    })
  },

  globalData: {
    userInfo: null,
    openid: null,
    userRole: 'student', // student, admin, superAdmin
    clubId: null // 社团管理员所管理的社团ID
  }
}) 