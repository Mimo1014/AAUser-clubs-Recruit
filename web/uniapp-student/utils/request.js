// 请求基础配置
const BASE_URL = process.env.NODE_ENV === 'development' 
  ? 'http://localhost:3000/api' 
  : 'https://your-domain.com/api'

// 请求拦截器
function request(options = {}) {
  return new Promise((resolve, reject) => {
    // 获取token
    const token = uni.getStorageSync('token')
    
    // 设置请求头
    const header = {
      'Content-Type': 'application/json',
      ...options.header
    }
    
    if (token) {
      header.Authorization = `Bearer ${token}`
    }
    
    // 完整的URL
    const url = options.url.startsWith('http') 
      ? options.url 
      : BASE_URL + options.url
    
    // 显示加载提示
    if (options.loading !== false) {
      uni.showLoading({
        title: '加载中...',
        mask: true
      })
    }
    
    // 发起请求
    uni.request({
      url,
      method: options.method || 'GET',
      data: options.data || {},
      header,
      timeout: options.timeout || 10000,
      success: (res) => {
        // 隐藏加载提示
        uni.hideLoading()
        
        // 处理响应
        if (res.statusCode === 200) {
          const data = res.data
          
          if (data.success) {
            resolve(data)
          } else {
            // 业务错误
            uni.showToast({
              title: data.message || '请求失败',
              icon: 'none',
              duration: 2000
            })
            reject(data)
          }
        } else if (res.statusCode === 401) {
          // 未登录或token过期
          uni.showToast({
            title: '请先登录',
            icon: 'none'
          })
          
          // 清除token
          uni.removeStorageSync('token')
          uni.removeStorageSync('user')
          
          // 跳转到登录页
          setTimeout(() => {
            uni.reLaunch({
              url: '/pages/login/login'
            })
          }, 1500)
          
          reject(res)
        } else {
          // HTTP错误
          uni.showToast({
            title: `请求失败(${res.statusCode})`,
            icon: 'none'
          })
          reject(res)
        }
      },
      fail: (err) => {
        uni.hideLoading()
        
        // 网络错误
        uni.showToast({
          title: '网络错误，请检查网络连接',
          icon: 'none',
          duration: 2000
        })
        
        reject(err)
      }
    })
  })
}

// GET请求
export function get(url, data = {}, options = {}) {
  return request({
    url,
    method: 'GET',
    data,
    ...options
  })
}

// POST请求
export function post(url, data = {}, options = {}) {
  return request({
    url,
    method: 'POST',
    data,
    ...options
  })
}

// PUT请求
export function put(url, data = {}, options = {}) {
  return request({
    url,
    method: 'PUT',
    data,
    ...options
  })
}

// DELETE请求
export function del(url, data = {}, options = {}) {
  return request({
    url,
    method: 'DELETE',
    data,
    ...options
  })
}

// 上传文件
export function uploadFile(filePath, name = 'image') {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync('token')
    
    uni.showLoading({
      title: '上传中...',
      mask: true
    })
    
    uni.uploadFile({
      url: BASE_URL.replace('/api', '') + '/api/upload/image',
      filePath,
      name,
      header: {
        Authorization: `Bearer ${token}`
      },
      success: (res) => {
        uni.hideLoading()
        
        if (res.statusCode === 200) {
          const data = JSON.parse(res.data)
          if (data.success) {
            resolve(data)
          } else {
            uni.showToast({
              title: data.message || '上传失败',
              icon: 'none'
            })
            reject(data)
          }
        } else {
          uni.showToast({
            title: '上传失败',
            icon: 'none'
          })
          reject(res)
        }
      },
      fail: (err) => {
        uni.hideLoading()
        uni.showToast({
          title: '上传失败',
          icon: 'none'
        })
        reject(err)
      }
    })
  })
}

export default request





