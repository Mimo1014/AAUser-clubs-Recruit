// utils/cache-manager.js - 缓存管理工具
// 用于减少数据库查询，提高性能

class CacheManager {
  constructor() {
    this.cache = new Map()
    this.timeouts = new Map()
  }

  // 设置缓存
  set(key, value, ttl = 300000) { // 默认5分钟过期
    this.cache.set(key, {
      value: value,
      timestamp: Date.now(),
      ttl: ttl
    })

    // 清除旧的定时器
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key))
    }

    // 设置新的过期定时器
    const timeout = setTimeout(() => {
      this.delete(key)
    }, ttl)
    
    this.timeouts.set(key, timeout)
  }

  // 获取缓存
  get(key) {
    const item = this.cache.get(key)
    if (!item) return null

    const now = Date.now()
    if (now - item.timestamp > item.ttl) {
      this.delete(key)
      return null
    }

    return item.value
  }

  // 删除缓存
  delete(key) {
    this.cache.delete(key)
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key))
      this.timeouts.delete(key)
    }
  }

  // 清空所有缓存
  clear() {
    this.timeouts.forEach(timeout => clearTimeout(timeout))
    this.cache.clear()
    this.timeouts.clear()
  }

  // 获取缓存统计
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }
}

// 创建全局缓存实例
const globalCache = new CacheManager()

// 缓存装饰器函数
function withCache(key, ttl = 300000) {
  return function(target, propertyName, descriptor) {
    const method = descriptor.value

    descriptor.value = async function(...args) {
      const cacheKey = `${key}_${JSON.stringify(args)}`
      
      // 尝试从缓存获取
      const cached = globalCache.get(cacheKey)
      if (cached !== null) {
        console.log(`缓存命中: ${cacheKey}`)
        return cached
      }

      // 执行原方法
      const result = await method.apply(this, args)
      
      // 存入缓存
      globalCache.set(cacheKey, result, ttl)
      console.log(`缓存存储: ${cacheKey}`)
      
      return result
    }
  }
}

// 常用缓存功能
const CacheUtils = {
  // 缓存社团列表
  async getCachedClubs() {
    const cacheKey = 'clubs_active'
    let clubs = globalCache.get(cacheKey)
    
    if (!clubs) {
      try {
        const db = wx.cloud.database()
        const MAX_LIMIT = 20 // 小程序端单次查询最大限制为20条（云函数端可以100条）
        
        // 先获取总数
        const countRes = await db.collection('clubs')
          .where({ status: 'active' })
          .count()
        
        const total = countRes.total
        // console.log(`社团总数: ${total}`)
        
        // 分批获取所有社团
        clubs = []
        const batchTimes = Math.ceil(total / MAX_LIMIT)
        // console.log(`需要分${batchTimes}批查询，每批${MAX_LIMIT}条`)
        
        for (let i = 0; i < batchTimes; i++) {
          // console.log(`正在查询第${i + 1}批，跳过${i * MAX_LIMIT}条`)
          const res = await db.collection('clubs')
            .where({ status: 'active' })
            .field({
              name: true,
              category: true,
              description: true,
              logo: true,
              bannerImage: true,
              contactInfo: true,
              departments: true,
              createTime: true
            })
            .orderBy('createTime', 'desc')
            .skip(i * MAX_LIMIT)
            .limit(MAX_LIMIT)
            .get()
          
          // console.log(`第${i + 1}批查询结果: ${res.data.length}条`)
          clubs = clubs.concat(res.data || [])
          // console.log(`当前累计: ${clubs.length}条`)
        }
        
        globalCache.set(cacheKey, clubs, 300000) // 5分钟缓存
        // console.log(`缓存社团列表完成: ${clubs.length}个社团`)
      } catch (error) {
        console.error('获取社团列表失败:', error)
        return []
      }
    } else {
      console.log('使用缓存的社团列表')
    }
    
    return clubs
  },

  // 缓存用户信息
  async getCachedUser(openid) {
    const cacheKey = `user_${openid}`
    let user = globalCache.get(cacheKey)
    
    if (!user) {
      const db = wx.cloud.database()
      const res = await db.collection('users').doc(openid).get()
      user = res.data
      globalCache.set(cacheKey, user, 600000) // 10分钟缓存
    }
    
    return user
  },

  // 缓存社团详情
  async getCachedClubDetail(clubId) {
    const cacheKey = `club_detail_${clubId}`
    let club = globalCache.get(cacheKey)
    
    if (!club) {
      const db = wx.cloud.database()
      const res = await db.collection('clubs').doc(clubId).get()
      club = res.data
      globalCache.set(cacheKey, club, 300000) // 5分钟缓存
    }
    
    return club
  },

  // 缓存统计数据
  async getCachedStats(key, calculator, ttl = 60000) {
    const cacheKey = `stats_${key}`
    let stats = globalCache.get(cacheKey)
    
    if (!stats) {
      stats = await calculator()
      globalCache.set(cacheKey, stats, ttl) // 1分钟缓存
    }
    
    return stats
  },

  // 清除相关缓存
  clearRelatedCache(prefix) {
    const keys = Array.from(globalCache.cache.keys())
    keys.forEach(key => {
      if (key.startsWith(prefix)) {
        globalCache.delete(key)
      }
    })
  }
}

module.exports = {
  CacheManager,
  globalCache,
  withCache,
  CacheUtils
} 