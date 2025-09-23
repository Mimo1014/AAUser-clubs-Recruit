// utils/imageManager.js
// 统一的云存储图片管理工具

const ENV_ID = 'mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336'

// 图片路径配置
const IMAGE_PATHS = {
  // TabBar 图标
  icons: {
    home: `cloud://${ENV_ID}/images/icons/home.png`,
    homeActive: `cloud://${ENV_ID}/images/icons/home-active.png`,
    clubs: `cloud://${ENV_ID}/images/icons/clubs.png`,
    clubsActive: `cloud://${ENV_ID}/images/icons/clubs-active.png`,
    profile: `cloud://${ENV_ID}/images/icons/profile.png`,
    profileActive: `cloud://${ENV_ID}/images/icons/profile-active.png`,
    search: `cloud://${ENV_ID}/images/icons/search.png`,
    camera: `cloud://${ENV_ID}/images/icons/camera.png`,
    contact: `cloud://${ENV_ID}/images/icons/contact.png`,
    wechat: `cloud://${ENV_ID}/images/icons/wechat.png`,
    admin: `cloud://${ENV_ID}/images/icons/admin.png`
  },
  
  // 系统默认图片
  system: {
    banner: `cloud://${ENV_ID}/images/system/banner.jpg`,
    defaultAvatar: `cloud://${ENV_ID}/images/system/default-avatar.png`,
    defaultLogo: `cloud://${ENV_ID}/images/system/default-logo.png`,
    defaultBanner: `cloud://${ENV_ID}/images/system/default-banner.jpg`,
    empty: `cloud://${ENV_ID}/images/system/empty.png`
  },
  
  // 上传目录
  uploads: {
    avatars: `images/uploads/avatars/`,
    applications: `images/uploads/applications/`,
    clubLogos: `images/clubs/logos/`,
    clubBanners: `images/clubs/banners/`
  }
}

/**
 * 获取图片路径
 * @param {string} category - 图片分类 (icons/system)
 * @param {string} name - 图片名称
 * @returns {string} 图片路径
 */
const getImagePath = (category, name) => {
  if (IMAGE_PATHS[category] && IMAGE_PATHS[category][name]) {
    return IMAGE_PATHS[category][name]
  }
  console.warn(`图片路径不存在: ${category}.${name}`)
  return IMAGE_PATHS.system.defaultLogo // 返回默认图片
}

/**
 * 获取云存储文件的临时链接
 * @param {Array|string} fileList - 文件ID数组或单个文件ID
 * @returns {Promise} 返回临时链接
 */
const getTempFileURL = (fileList) => {
  return new Promise((resolve, reject) => {
    const files = Array.isArray(fileList) ? fileList : [fileList]
    
    wx.cloud.getTempFileURL({
      fileList: files,
      success: res => {
        console.log('获取临时链接成功:', res.fileList)
        if (Array.isArray(fileList)) {
          resolve(res.fileList)
        } else {
          resolve((res.fileList && res.fileList[0] && res.fileList[0].tempFileURL) || '')
        }
      },
      fail: err => {
        console.error('获取临时链接失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 上传文件到云存储
 * @param {string} localPath - 本地文件路径
 * @param {string} cloudDir - 云存储目录 (avatars/applications/clubLogos/clubBanners)
 * @param {string} fileName - 文件名（可选，不传则自动生成）
 * @returns {Promise} 返回上传结果
 */
const uploadFile = (localPath, cloudDir, fileName) => {
  return new Promise((resolve, reject) => {
    if (!IMAGE_PATHS.uploads[cloudDir]) {
      reject(new Error(`不支持的上传目录: ${cloudDir}`))
      return
    }
    
    // 生成唯一文件名
    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substr(2, 9)
    const extension = localPath.split('.').pop()
    const finalFileName = fileName || `${timestamp}_${randomStr}.${extension}`
    
    const cloudPath = `${IMAGE_PATHS.uploads[cloudDir]}${finalFileName}`
    
    wx.showLoading({ title: '上传中...' })
    
    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: localPath,
      success: res => {
        wx.hideLoading()
        console.log('文件上传成功:', res)
        resolve({
          fileID: res.fileID,
          cloudPath: cloudPath,
          fileName: finalFileName
        })
      },
      fail: err => {
        wx.hideLoading()
        console.error('文件上传失败:', err)
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

/**
 * 下载云存储文件到本地临时目录
 * @param {string} fileID - 云存储文件ID
 * @returns {Promise} 返回本地临时路径
 */
const downloadFile = (fileID) => {
  return new Promise((resolve, reject) => {
    wx.cloud.downloadFile({
      fileID: fileID,
      success: res => {
        console.log('文件下载成功:', res.tempFilePath)
        resolve(res.tempFilePath)
      },
      fail: err => {
        console.error('文件下载失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 设置 TabBar 图标
 */
const setTabBarIcons = async () => {
  try {
    console.log('开始设置 TabBar 图标...')
    
    // 需要下载的图标
    const iconFiles = [
      IMAGE_PATHS.icons.home,
      IMAGE_PATHS.icons.homeActive,
      IMAGE_PATHS.icons.clubs,
      IMAGE_PATHS.icons.clubsActive,
      IMAGE_PATHS.icons.profile,
      IMAGE_PATHS.icons.profileActive
    ]

    // 下载所有图标到本地临时目录
    const downloadPromises = iconFiles.map(fileID => 
      downloadFile(fileID).then(tempPath => ({
        fileID,
        tempPath
      }))
    )

    const downloadResults = await Promise.all(downloadPromises)
    
    // 创建图标映射
    const iconMap = {}
    downloadResults.forEach(result => {
      const fileName = result.fileID.split('/').pop()
      iconMap[fileName] = result.tempPath
    })

    // 设置 TabBar 图标
    const tabBarItems = [
      {
        index: 0,
        iconPath: iconMap['home.png'],
        selectedIconPath: iconMap['home-active.png']
      },
      {
        index: 1,
        iconPath: iconMap['clubs.png'],
        selectedIconPath: iconMap['clubs-active.png']
      },
      {
        index: 2,
        iconPath: iconMap['profile.png'],
        selectedIconPath: iconMap['profile-active.png']
      }
    ]

    // 批量设置 TabBar 项
    for (const item of tabBarItems) {
      wx.setTabBarItem(item)
    }

    console.log('TabBar 图标设置完成')
    
  } catch (error) {
    console.error('设置 TabBar 图标失败:', error)
  }
}

/**
 * 删除云存储文件
 * @param {Array|string} fileList - 要删除的文件ID数组或单个文件ID
 * @returns {Promise} 返回删除结果
 */
const deleteFiles = (fileList) => {
  return new Promise((resolve, reject) => {
    const files = Array.isArray(fileList) ? fileList : [fileList]
    
    wx.cloud.deleteFile({
      fileList: files,
      success: res => {
        console.log('文件删除成功:', res)
        resolve(res)
      },
      fail: err => {
        console.error('文件删除失败:', err)
        reject(err)
      }
    })
  })
}

/**
 * 预览图片
 * @param {string|Array} urls - 图片URL或URL数组
 * @param {number} current - 当前显示图片的索引
 */
const previewImage = async (urls, current = 0) => {
  try {
    let imageUrls = Array.isArray(urls) ? urls : [urls]
    
    // 如果是云存储路径，先获取临时链接
    const tempUrls = []
    for (const url of imageUrls) {
      if (url.startsWith('cloud://')) {
        const tempUrl = await getTempFileURL(url)
        tempUrls.push(tempUrl)
      } else {
        tempUrls.push(url)
      }
    }
    
    wx.previewImage({
      urls: tempUrls,
      current: tempUrls[current]
    })
  } catch (error) {
    console.error('预览图片失败:', error)
  }
}

module.exports = {
  IMAGE_PATHS,
  getImagePath,
  getTempFileURL,
  uploadFile,
  downloadFile,
  setTabBarIcons,
  deleteFiles,
  previewImage
} 