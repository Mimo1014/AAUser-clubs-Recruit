// utils/query-optimizer.js - 数据库查询优化工具

/**
 * 数据库查询优化器
 * 提供常用的优化查询方法，避免性能警告
 */
class QueryOptimizer {
  constructor() {
    this.db = wx.cloud.database()
    this._ = this.db.command
    this.batchCache = new Map()
    this.pendingBatches = new Map()
    this.batchTimeout = 50 // 批处理等待时间（毫秒）
  }

  /**
   * 优化后的社团查询
   * @param {Object} options - 查询选项
   * @param {string} options.status - 社团状态，默认'active'
   * @param {Object} options.extraWhere - 额外的查询条件
   * @param {Object} options.fields - 需要的字段
   * @param {number} options.limit - 限制数量
   */
  async getClubs(options = {}) {
    const {
      status = 'active',
      extraWhere = {},
      fields = {
        name: true,
        _id: true,
        status: true,
        logo: true,
        description: true,
        category: true
      },
      limit = 100
    } = options

    const where = {
      status,
      ...extraWhere
    }

    return await this.db.collection('clubs')
      .where(where)
      .field(fields)
      .limit(limit)
      .orderBy('createTime', 'desc')
      .get()
  }

  /**
   * 优化后的申请查询
   * @param {Object} options - 查询选项
   */
  async getApplications(options = {}) {
    const {
      where = {},
      fields = {
        _id: true,
        status: true,
        type: true,
        clubId: true,
        createTime: true
      },
      limit = 50,
      orderBy = { field: 'createTime', direction: 'desc' }
    } = options

    let query = this.db.collection('applications')
      .where(where)
      .field(fields)
      .limit(limit)

    if (orderBy) {
      query = query.orderBy(orderBy.field, orderBy.direction)
    }

    return await query.get()
  }

  /**
   * 优化后的统计查询
   * @param {string} collection - 集合名
   * @param {Object} where - 查询条件
   */
  async getCount(collection, where = {}) {
    // 如果where为空对象，添加一个基本条件避免全表扫描警告
    if (Object.keys(where).length === 0) {
      if (collection === 'clubs') {
        where.status = this._.exists(true)
      } else if (collection === 'applications') {
        where.createTime = this._.exists(true)
      }
    }

    return await this.db.collection(collection)
      .where(where)
      .count()
  }

  /**
   * 检查查询是否可能导致性能问题
   * @param {string} collection - 集合名
   * @param {Object} where - 查询条件
   * @param {Object} options - 查询选项
   */
  checkQueryPerformance(collection, where, options = {}) {
    const warnings = []

    // 检查是否为空查询条件
    if (!where || Object.keys(where).length === 0) {
      warnings.push(`${collection}: 空查询条件可能导致全表扫描`)
    }

    // 检查是否缺少field限制
    if (!options.field || Object.keys(options.field).length === 0) {
      warnings.push(`${collection}: 建议使用field()限制返回字段`)
    }

    // 检查是否缺少limit
    if (!options.limit && !options.count) {
      warnings.push(`${collection}: 建议添加limit()限制返回数量`)
    }

    // 检查是否有排序但没有索引提示
    if (options.orderBy && !options.indexHint) {
      warnings.push(`${collection}: 排序查询建议确保相关字段有索引`)
    }

    return warnings
  }

  /**
   * 记录查询性能
   * @param {string} queryName - 查询名称
   * @param {Function} queryFn - 查询函数
   */
  async measureQuery(queryName, queryFn) {
    const startTime = Date.now()
    try {
      const result = await queryFn()
      const duration = Date.now() - startTime
      
      if (duration > 1000) {
        console.warn(`慢查询警告: ${queryName} 耗时 ${duration}ms`)
      } else {
        console.log(`查询 ${queryName} 完成，耗时 ${duration}ms`)
      }
      
      return result
    } catch (error) {
      const duration = Date.now() - startTime
      console.error(`查询 ${queryName} 失败，耗时 ${duration}ms:`, error)
      throw error
    }
  }

  /**
   * 批量获取文档
   */
  async batchGet(collection, ids, fields = {}) {
    const batchKey = `${collection}_${JSON.stringify(fields)}`
    
    // 如果已有批处理在进行，加入队列
    if (this.pendingBatches.has(batchKey)) {
      return new Promise((resolve, reject) => {
        this.pendingBatches.get(batchKey).requests.push({ ids, resolve, reject })
      })
    }
    
    // 创建新的批处理
    const batchInfo = {
      requests: [{ ids, resolve: null, reject: null }],
      timer: null
    }
    
    this.pendingBatches.set(batchKey, batchInfo)
    
    // 设置批处理延迟
    batchInfo.timer = setTimeout(async () => {
      await this.executeBatch(collection, batchKey, fields)
    }, this.batchTimeout)
    
    // 返回Promise
    return new Promise((resolve, reject) => {
      batchInfo.requests[0].resolve = resolve
      batchInfo.requests[0].reject = reject
    })
  }

  /**
   * 执行批处理
   */
  async executeBatch(collection, batchKey, fields) {
    const batchInfo = this.pendingBatches.get(batchKey)
    if (!batchInfo) return
    
    // 清理定时器和批处理信息
    clearTimeout(batchInfo.timer)
    this.pendingBatches.delete(batchKey)
    
    try {
      // 收集所有ID
      const allIds = new Set()
      for (const request of batchInfo.requests) {
        request.ids.forEach(id => allIds.add(id))
      }
      
      // 批量查询
      const results = new Map()
      const idsArray = Array.from(allIds)
      
      // 分批查询（微信小程序单次查询限制）
      const batchSize = 20
      for (let i = 0; i < idsArray.length; i += batchSize) {
        const batchIds = idsArray.slice(i, i + batchSize)
        
        const res = await this.db.collection(collection)
          .where({ _id: this._.in(batchIds) })
          .field(fields)
          .get()
        
        res.data.forEach(doc => {
          results.set(doc._id, doc)
        })
      }
      
      // 为每个请求返回对应的结果
      for (const request of batchInfo.requests) {
        const requestResults = request.ids.map(id => results.get(id)).filter(Boolean)
        request.resolve(requestResults)
      }
      
    } catch (error) {
      // 所有请求都返回错误
      for (const request of batchInfo.requests) {
        request.reject(error)
      }
    }
  }

  /**
   * 批量计数操作
   */
  async batchCount(operations) {
    const results = []
    const batchSize = 3 // 每批3个计数操作
    
    for (let i = 0; i < operations.length; i += batchSize) {
      const batch = operations.slice(i, i + batchSize)
      
      const batchPromises = batch.map(async (op) => {
        try {
          const result = await this.db.collection(op.collection)
            .where(op.where || {})
            .count()
          return { ...op, result: result.total }
        } catch (error) {
          return { ...op, error: error.message }
        }
      })
      
      const batchResults = await Promise.all(batchPromises)
      results.push(...batchResults)
      
      // 批次间延迟
      if (i + batchSize < operations.length) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    }
    
    return results
  }

  /**
   * 智能查询缓存
   */
  async cachedQuery(cacheKey, queryFn, ttl = 5 * 60 * 1000) {
    const now = Date.now()
    const cached = this.batchCache.get(cacheKey)
    
    if (cached && (now - cached.timestamp) < ttl) {
      return cached.data
    }
    
    const result = await queryFn()
    this.batchCache.set(cacheKey, {
      data: result,
      timestamp: now
    })
    
    return result
  }

  /**
   * 清理缓存
   */
  clearCache() {
    this.batchCache.clear()
  }
}

// 创建全局实例
const queryOptimizer = new QueryOptimizer()

/**
 * 便捷的查询方法
 */
const OptimizedQueries = {
  // 获取活跃社团列表
  async getActiveClubs(extraFields = {}) {
    return await queryOptimizer.getClubs({
      fields: {
        name: true,
        _id: true,
        status: true,
        logo: true,
        description: true,
        category: true,
        ...extraFields
      }
    })
  },

  // 获取用户申请列表
  async getUserApplications(openid, extraFields = {}) {
    return await queryOptimizer.getApplications({
      where: { _openid: openid },
      fields: {
        _id: true,
        status: true,
        type: true,
        clubId: true,
        createTime: true,
        ...extraFields
      }
    })
  },

  // 获取社团申请列表
  async getClubApplications(clubId, status = null, extraFields = {}) {
    const where = { clubId }
    if (status) {
      where.status = status
    }

    return await queryOptimizer.getApplications({
      where,
      fields: {
        _id: true,
        status: true,
        type: true,
        _openid: true,
        createTime: true,
        realName: true,
        ...extraFields
      }
    })
  },

  // 统计查询
  async getStatsCounts(conditions = {}) {
    const counts = {}
    
    for (const [key, condition] of Object.entries(conditions)) {
      counts[key] = await queryOptimizer.getCount('applications', condition)
    }
    
    return counts
  },

  /**
   * 批量获取文档
   */
  async batchGetDocuments(collection, ids, fields = {}) {
    return await queryOptimizer.batchGet(collection, ids, fields)
  },

  /**
   * 批量统计操作
   */
  async batchCountOperations(operations) {
    return await queryOptimizer.batchCount(operations)
  }
}

module.exports = {
  QueryOptimizer,
  queryOptimizer,
  OptimizedQueries
} 