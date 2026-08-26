// utils/advanced-cache.js - 高级缓存系统

/**
 * 高级缓存管理器
 * 支持多级缓存、智能预取、内存管理
 */
class AdvancedCache {
  constructor(options = {}) {
    this.maxMemorySize = options.maxMemorySize || 50 * 1024 * 1024 // 50MB
    this.maxItems = options.maxItems || 1000
    this.defaultTTL = options.defaultTTL || 10 * 60 * 1000 // 10分钟
    
    // 多级缓存
    this.memoryCache = new Map() // 内存缓存
    this.storageCache = new Map() // 本地存储缓存
    
    // 缓存统计
    this.stats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      prefetches: 0
    }
    
    // 预取队列
    this.prefetchQueue = new Set()
    this.prefetchInProgress = new Set()
    
    this.initStorageCache()
  }

  /**
   * 初始化本地存储缓存
   */
  initStorageCache() {
    try {
      const stored = wx.getStorageSync('advanced_cache')
      if (stored && stored.data) {
        // 恢复有效的缓存项
        const now = Date.now()
        for (const [key, item] of Object.entries(stored.data)) {
          if (!item.expireTime || item.expireTime > now) {
            this.storageCache.set(key, item)
          }
        }
      }
    } catch (error) {
      console.warn('初始化存储缓存失败:', error)
    }
  }

  /**
   * 获取缓存项
   */
  get(key) {
    const now = Date.now()
    
    // 先检查内存缓存
    if (this.memoryCache.has(key)) {
      const item = this.memoryCache.get(key)
      if (!item.expireTime || item.expireTime > now) {
        this.stats.hits++
        item.lastAccess = now
        item.accessCount++
        return item.data
      } else {
        this.memoryCache.delete(key)
      }
    }
    
    // 检查存储缓存
    if (this.storageCache.has(key)) {
      const item = this.storageCache.get(key)
      if (!item.expireTime || item.expireTime > now) {
        this.stats.hits++
        // 提升到内存缓存
        this.memoryCache.set(key, {
          ...item,
          lastAccess: now,
          accessCount: (item.accessCount || 0) + 1
        })
        return item.data
      } else {
        this.storageCache.delete(key)
      }
    }
    
    this.stats.misses++
    return null
  }

  /**
   * 设置缓存项
   */
  set(key, data, options = {}) {
    const now = Date.now()
    const ttl = options.ttl || this.defaultTTL
    const priority = options.priority || 1
    
    const item = {
      data,
      createTime: now,
      lastAccess: now,
      expireTime: ttl > 0 ? now + ttl : null,
      size: this.calculateSize(data),
      priority,
      accessCount: 0,
      persistent: options.persistent || false
    }
    
    // 内存缓存管理
    this.memoryCache.set(key, item)
    this.manageMemoryCache()
    
    // 持久化缓存
    if (item.persistent || options.persistent) {
      this.storageCache.set(key, item)
      this.persistStorageCache()
    }
    
    // 触发预取相关数据
    if (options.prefetchRelated) {
      this.schedulePrefetch(options.prefetchRelated)
    }
  }

  /**
   * 内存缓存管理
   */
  manageMemoryCache() {
    // 检查内存使用量
    let totalSize = 0
    for (const item of this.memoryCache.values()) {
      totalSize += item.size
    }
    
    // 如果超出限制，执行清理
    if (totalSize > this.maxMemorySize || this.memoryCache.size > this.maxItems) {
      this.evictMemoryCache()
    }
  }

  /**
   * 内存缓存清理 - 使用LRU + 优先级策略
   */
  evictMemoryCache() {
    const items = Array.from(this.memoryCache.entries())
    
    // 按优先级和访问时间排序
    items.sort(([, a], [, b]) => {
      const priorityDiff = a.priority - b.priority
      if (priorityDiff !== 0) return priorityDiff
      return a.lastAccess - b.lastAccess
    })
    
    // 删除低优先级和久未访问的项
    const toEvict = Math.ceil(items.length * 0.3) // 清理30%
    for (let i = 0; i < toEvict; i++) {
      const [key] = items[i]
      this.memoryCache.delete(key)
      this.stats.evictions++
    }
  }

  /**
   * 持久化存储缓存
   */
  persistStorageCache() {
    try {
      const data = {}
      for (const [key, item] of this.storageCache.entries()) {
        data[key] = item
      }
      wx.setStorageSync('advanced_cache', { data, version: '1.0' })
    } catch (error) {
      console.warn('持久化缓存失败:', error)
    }
  }

  /**
   * 计算数据大小
   */
  calculateSize(data) {
    try {
      return JSON.stringify(data).length * 2 // 估算字节数
    } catch {
      return 1024 // 默认1KB
    }
  }

  /**
   * 预取数据
   */
  async prefetch(key, dataFetcher, options = {}) {
    if (this.prefetchInProgress.has(key) || this.get(key)) {
      return
    }
    
    this.prefetchInProgress.add(key)
    this.stats.prefetches++
    
    try {
      const data = await dataFetcher()
      this.set(key, data, { ...options, priority: 2 })
    } catch (error) {
      console.warn(`预取失败 ${key}:`, error)
    } finally {
      this.prefetchInProgress.delete(key)
    }
  }

  /**
   * 调度预取
   */
  schedulePrefetch(keys) {
    for (const key of keys) {
      this.prefetchQueue.add(key)
    }
    
    // 延迟执行预取，避免阻塞主要操作
    setTimeout(() => this.processPrefetchQueue(), 100)
  }

  /**
   * 处理预取队列
   */
  async processPrefetchQueue() {
    const batch = Array.from(this.prefetchQueue).slice(0, 5) // 每批5个
    this.prefetchQueue.clear()
    
    for (const key of batch) {
      if (PrefetchStrategies[key]) {
        await this.prefetch(key, PrefetchStrategies[key].fetcher, PrefetchStrategies[key].options)
      }
    }
  }

  /**
   * 批量获取
   */
  async getBatch(keys, fetcher) {
    const results = {}
    const missingKeys = []
    
    // 检查缓存
    for (const key of keys) {
      const cached = this.get(key)
      if (cached) {
        results[key] = cached
      } else {
        missingKeys.push(key)
      }
    }
    
    // 获取缺失的数据
    if (missingKeys.length > 0 && fetcher) {
      try {
        const fetchedData = await fetcher(missingKeys)
        for (const [key, data] of Object.entries(fetchedData)) {
          results[key] = data
          this.set(key, data)
        }
      } catch (error) {
        console.warn('批量获取失败:', error)
      }
    }
    
    return results
  }

  /**
   * 清理过期项
   */
  cleanup() {
    const now = Date.now()
    let cleaned = 0
    
    // 清理内存缓存
    for (const [key, item] of this.memoryCache.entries()) {
      if (item.expireTime && item.expireTime <= now) {
        this.memoryCache.delete(key)
        cleaned++
      }
    }
    
    // 清理存储缓存
    for (const [key, item] of this.storageCache.entries()) {
      if (item.expireTime && item.expireTime <= now) {
        this.storageCache.delete(key)
        cleaned++
      }
    }
    
    if (cleaned > 0) {
      this.persistStorageCache()
    }
    
    return cleaned
  }

  /**
   * 获取缓存统计
   */
  getStats() {
    return {
      ...this.stats,
      memoryItems: this.memoryCache.size,
      storageItems: this.storageCache.size,
      hitRate: this.stats.hits / (this.stats.hits + this.stats.misses) * 100
    }
  }

  /**
   * 清空缓存
   */
  clear() {
    this.memoryCache.clear()
    this.storageCache.clear()
    try {
      wx.removeStorageSync('advanced_cache')
    } catch (error) {
      console.warn('清理存储缓存失败:', error)
    }
  }
}

/**
 * 预取策略
 */
const PrefetchStrategies = {
  'clubs_popular': {
    fetcher: async () => {
      const db = wx.cloud.database()
      const res = await db.collection('clubs')
        .where({ status: 'active' })
        .orderBy('memberCount', 'desc')
        .limit(10)
        .field({
          _id: true,
          name: true,
          logoUrl: true,
          memberCount: true
        })
        .get()
      return res.data
    },
    options: { ttl: 5 * 60 * 1000, persistent: true }
  },
  
  'user_applications': {
    fetcher: async () => {
      const app = getApp()
      if (!app.globalData.openid) return []
      
      const db = wx.cloud.database()
      const res = await db.collection('applications')
        .where({ userId: app.globalData.openid })
        .orderBy('createTime', 'desc')
        .limit(20)
        .get()
      return res.data
    },
    options: { ttl: 2 * 60 * 1000 }
  }
}

/**
 * 智能缓存装饰器
 */
function withSmartCache(key, options = {}) {
  return function(target, propertyName, descriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = async function(...args) {
      const cacheKey = typeof key === 'function' ? key(...args) : key
      
      // 检查缓存
      const cached = advancedCache.get(cacheKey)
      if (cached && !options.bypassCache) {
        return cached
      }
      
      // 执行原方法
      const result = await originalMethod.apply(this, args)
      
      // 缓存结果
      if (result) {
        advancedCache.set(cacheKey, result, options)
      }
      
      return result
    }
    
    return descriptor
  }
}

// 全局实例
const advancedCache = new AdvancedCache({
  maxMemorySize: 30 * 1024 * 1024, // 30MB
  maxItems: 800,
  defaultTTL: 8 * 60 * 1000 // 8分钟
})

// 定期清理
setInterval(() => {
  advancedCache.cleanup()
}, 5 * 60 * 1000) // 每5分钟清理一次

module.exports = {
  AdvancedCache,
  advancedCache,
  withSmartCache,
  PrefetchStrategies
} 