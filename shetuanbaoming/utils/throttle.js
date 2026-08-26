// utils/throttle.js - 防抖和节流工具

/**
 * 防抖函数 - 延迟执行，多次调用只执行最后一次
 * @param {Function} func 要执行的函数
 * @param {number} delay 延迟时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
function debounce(func, delay = 300) {
  let timeoutId = null
  
  return function (...args) {
    const context = this
    
    // 清除之前的定时器
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
    
    // 设置新的定时器
    timeoutId = setTimeout(() => {
      func.apply(context, args)
    }, delay)
  }
}

/**
 * 节流函数 - 限制执行频率，指定时间内只执行一次
 * @param {Function} func 要执行的函数
 * @param {number} delay 间隔时间（毫秒）
 * @returns {Function} 节流后的函数
 */
function throttle(func, delay = 300) {
  let lastCall = 0
  
  return function (...args) {
    const context = this
    const now = Date.now()
    
    if (now - lastCall >= delay) {
      lastCall = now
      func.apply(context, args)
    }
  }
}

/**
 * 请求限流器 - 防止重复提交
 */
class RequestLimiter {
  constructor() {
    this.pendingRequests = new Set()
  }
  
  // 检查是否可以发起请求
  canRequest(key) {
    return !this.pendingRequests.has(key)
  }
  
  // 标记请求开始
  startRequest(key) {
    this.pendingRequests.add(key)
  }
  
  // 标记请求结束
  endRequest(key) {
    this.pendingRequests.delete(key)
  }
  
  // 包装异步函数，自动管理请求状态
  wrapAsync(key, asyncFunc) {
    return async (...args) => {
      if (!this.canRequest(key)) {
        console.warn(`请求被限流: ${key}`)
        return Promise.reject(new Error('请求过于频繁，请稍后再试'))
      }
      
      this.startRequest(key)
      try {
        const result = await asyncFunc(...args)
        return result
      } finally {
        this.endRequest(key)
      }
    }
  }
}

// 全局请求限流器
const globalLimiter = new RequestLimiter()

/**
 * 页面方法装饰器 - 自动添加防抖
 */
function withDebounce(delay = 300) {
  return function(target, propertyName, descriptor) {
    const method = descriptor.value
    descriptor.value = debounce(method, delay)
  }
}

/**
 * 页面方法装饰器 - 自动添加节流
 */
function withThrottle(delay = 300) {
  return function(target, propertyName, descriptor) {
    const method = descriptor.value
    descriptor.value = throttle(method, delay)
  }
}

/**
 * 页面方法装饰器 - 自动添加请求限流
 */
function withRequestLimit(key) {
  return function(target, propertyName, descriptor) {
    const method = descriptor.value
    descriptor.value = globalLimiter.wrapAsync(key || propertyName, method)
  }
}

/**
 * 搜索防抖辅助函数
 */
function createSearchDebounce(callback, delay = 500) {
  return debounce((keyword) => {
    if (keyword && keyword.trim()) {
      callback(keyword.trim())
    }
  }, delay)
}

/**
 * 按钮点击防抖辅助函数
 */
function createButtonDebounce(callback, delay = 1000) {
  return debounce(callback, delay)
}

/**
 * 滚动事件节流辅助函数
 */
function createScrollThrottle(callback, delay = 100) {
  return throttle(callback, delay)
}

module.exports = {
  debounce,
  throttle,
  RequestLimiter,
  globalLimiter,
  withDebounce,
  withThrottle,
  withRequestLimit,
  createSearchDebounce,
  createButtonDebounce,
  createScrollThrottle
} 