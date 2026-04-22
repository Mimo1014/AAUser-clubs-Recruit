// utils/auth.js - 统一登录检查工具

/**
 * 检查用户是否已登录
 * @returns {boolean} 是否已登录
 */
function checkLogin() {
  const app = getApp()
  return !!(app.globalData && app.globalData.openid)
}

/**
 * 需要登录时的统一处理
 * @param {string} message - 提示信息
 * @param {string} fromPage - 来源页面路径（用于登录后返回）
 * @returns {boolean} 是否已登录
 */
function requireLogin(message = '请先登录', fromPage = '') {
  if (checkLogin()) {
    return true
  }
  
  // 未登录，显示提示并跳转登录页
  wx.showToast({
    title: message,
    icon: 'none',
    duration: 1500
  })
  
  setTimeout(() => {
    const url = fromPage ? `/pages/login/login?from=${encodeURIComponent(fromPage)}` : '/pages/login/login'
    wx.navigateTo({ url })
  }, 1500)
  
  return false
}

/**
 * 显示登录引导弹窗
 * @param {Object} options - 配置选项
 * @param {string} options.title - 弹窗标题
 * @param {string} options.content - 弹窗内容
 * @param {Function} options.success - 用户点击确定的回调
 * @param {Function} options.cancel - 用户点击取消的回调
 */
function showLoginGuide(options = {}) {
  const {
    title = '需要登录',
    content = '此功能需要登录后才能使用，是否立即登录？',
    success,
    cancel
  } = options
  
  wx.showModal({
    title,
    content,
    confirmText: '去登录',
    cancelText: '暂不登录',
    success: (res) => {
      if (res.confirm) {
        // 用户点击"去登录"
        wx.navigateTo({ url: '/pages/login/login' })
        if (typeof success === 'function') {
          success()
        }
      } else if (res.cancel) {
        // 用户点击"暂不登录"
        if (typeof cancel === 'function') {
          cancel()
        }
      }
    }
  })
}

/**
 * 获取当前用户信息
 * @returns {Object|null} 用户信息
 */
function getUserInfo() {
  const app = getApp()
  return app.globalData ? app.globalData.userInfo : null
}

/**
 * 获取当前用户角色
 * @returns {string} 用户角色：guest/student/admin/superAdmin
 */
function getUserRole() {
  if (!checkLogin()) {
    return 'guest'
  }
  const app = getApp()
  return app.globalData ? (app.globalData.userRole || 'student') : 'guest'
}

/**
 * 检查是否是管理员
 * @returns {boolean}
 */
function isAdmin() {
  const role = getUserRole()
  return role === 'admin' || role === 'superAdmin'
}

/**
 * 检查是否是超级管理员
 * @returns {boolean}
 */
function isSuperAdmin() {
  return getUserRole() === 'superAdmin'
}

module.exports = {
  checkLogin,
  requireLogin,
  showLoginGuide,
  getUserInfo,
  getUserRole,
  isAdmin,
  isSuperAdmin
}


