// utils/data-fix.js - 数据修复工具

/**
 * 修复社团数据缺失的字段
 */
async function fixClubsData() {
  try {
    console.log('开始修复社团数据...')
    const db = wx.cloud.database()
    
    // 获取所有社团（只获取需要修复的字段）
    const clubs = await db.collection('clubs')
      .field({
        _id: true,
        contactInfo: true,
        createTime: true
      })
      .get()
    
    for (const club of clubs.data) {
      const updates = {}
      
      // 确保contactInfo字段存在
      if (!club.contactInfo) {
        updates.contactInfo = {
          qq: '',
          wechat: '',
          email: ''
        }
      }
      
      // 确保createTime字段存在
      if (!club.createTime) {
        updates.createTime = new Date()
      }
      
      // 如果有需要更新的字段
      if (Object.keys(updates).length > 0) {
        await db.collection('clubs').doc(club._id).update({
          data: updates
        })
        console.log(`已修复社团: ${club.name}`)
      }
    }
    
    console.log('社团数据修复完成')
    return true
  } catch (error) {
    console.error('修复社团数据失败:', error)
    return false
  }
}

/**
 * 修复申请数据缺失的字段
 */
async function fixApplicationsData() {
  try {
    console.log('开始修复申请数据...')
    const db = wx.cloud.database()
    
    // 获取缺少createTime的申请记录
    const applications = await db.collection('applications')
      .where({
        createTime: db.command.exists(false)
      })
      .field({
        _id: true
      })
      .limit(50) // 限制查询数量
      .get()
    
    for (const app of applications.data) {
      // 从ObjectId中提取时间戳
      let createTime
      try {
        const timestamp = parseInt(app._id.toString().substring(0, 8), 16)
        createTime = new Date(timestamp * 1000)
      } catch (error) {
        createTime = new Date() // 如果提取失败，使用当前时间
      }
      
      await db.collection('applications').doc(app._id).update({
        data: {
          createTime: createTime
        }
      })
      console.log(`已修复申请记录: ${app._id}`)
    }
    
    // 同时检查并修复createTime格式异常的记录（限制查询数量）
    const invalidTimeApps = await db.collection('applications')
      .where({
        createTime: db.command.exists(true)
      })
      .field({
        _id: true,
        createTime: true
      })
      .limit(100) // 限制查询数量，避免性能问题
      .get()
    
    for (const app of invalidTimeApps.data) {
      if (app.createTime && isNaN(new Date(app.createTime).getTime())) {
        // 时间格式异常，重新设置
        let createTime
        try {
          const timestamp = parseInt(app._id.toString().substring(0, 8), 16)
          createTime = new Date(timestamp * 1000)
        } catch (error) {
          createTime = new Date()
        }
        
        await db.collection('applications').doc(app._id).update({
          data: {
            createTime: createTime
          }
        })
        console.log(`已修复时间格式异常的申请记录: ${app._id}`)
      }
    }
    
    console.log('申请数据修复完成')
    return true
  } catch (error) {
    console.error('修复申请数据失败:', error)
    return false
  }
}

/**
 * 清除缓存并重新加载数据
 */
function clearCacheAndReload() {
  try {
    // 清除全局缓存
    if (typeof require !== 'undefined') {
      const { globalCache } = require('./cache-manager')
      globalCache.clear()
    }
    
    // 清除小程序存储缓存
    wx.clearStorageSync()
    
    console.log('缓存清除完成')
    return true
  } catch (error) {
    console.error('清除缓存失败:', error)
    return false
  }
}

/**
 * 格式化时间显示
 */
function formatTime(date) {
  if (!date) return '未知时间'
  
  try {
    const time = new Date(date)
    if (isNaN(time.getTime())) {
      return '时间格式错误'
    }
    
    const year = time.getFullYear()
    const month = String(time.getMonth() + 1).padStart(2, '0')
    const day = String(time.getDate()).padStart(2, '0')
    const hours = String(time.getHours()).padStart(2, '0')
    const minutes = String(time.getMinutes()).padStart(2, '0')
    
    return `${year}-${month}-${day} ${hours}:${minutes}`
  } catch (error) {
    console.error('时间格式化失败:', error)
    return '时间显示异常'
  }
}

/**
 * 格式化联系方式
 */
function formatContactInfo(contactInfo) {
  if (!contactInfo || typeof contactInfo !== 'object') {
    return '暂无联系方式'
  }
  
  const parts = []
  if (contactInfo.qq) parts.push(`QQ: ${contactInfo.qq}`)
  if (contactInfo.wechat) parts.push(`微信: ${contactInfo.wechat}`)
  if (contactInfo.email) parts.push(`邮箱: ${contactInfo.email}`)
  
  return parts.length > 0 ? parts.join('  ') : '暂无联系方式'
}

/**
 * 完整的数据修复流程
 */
async function runFullDataFix() {
  wx.showLoading({ title: '修复数据中...' })
  
  try {
    // 1. 修复社团数据
    await fixClubsData()
    
    // 2. 修复申请数据
    await fixApplicationsData()
    
    // 3. 清除缓存
    clearCacheAndReload()
    
    wx.hideLoading()
    wx.showToast({
      title: '数据修复完成',
      icon: 'success'
    })
    
    // 4. 重新加载当前页面
    setTimeout(() => {
      const pages = getCurrentPages()
      const currentPage = pages[pages.length - 1]
      if (currentPage && currentPage.onLoad) {
        currentPage.onLoad(currentPage.options)
      }
    }, 1000)
    
  } catch (error) {
    wx.hideLoading()
    wx.showToast({
      title: '修复失败',
      icon: 'none'
    })
    console.error('数据修复失败:', error)
  }
}

module.exports = {
  fixClubsData,
  fixApplicationsData,
  clearCacheAndReload,
  formatTime,
  formatContactInfo,
  runFullDataFix
} 