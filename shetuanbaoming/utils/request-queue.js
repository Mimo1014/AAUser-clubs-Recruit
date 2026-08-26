// utils/request-queue.js - 请求队列和限流管理

/**
 * 请求队列管理器
 * 控制并发请求数量，防止系统过载
 */
class RequestQueue {
  constructor(options = {}) {
    this.maxConcurrent = options.maxConcurrent || 10 // 最大并发数
    this.queue = [] // 等待队列
    this.running = new Set() // 正在执行的请求
    this.requestDelay = options.requestDelay || 100 // 请求间隔
    this.timeout = options.timeout || 10000 // 请求超时时间
    this.retryCount = options.retryCount || 2 // 重试次数
  }

  /**
   * 添加请求到队列
   * @param {Function} requestFn - 请求函数
   * @param {Object} options - 选项
   */
  async add(requestFn, options = {}) {
    return new Promise((resolve, reject) => {
      const request = {
        id: Date.now() + Math.random(),
        fn: requestFn,
        resolve,
        reject,
        retries: 0,
        priority: options.priority || 0,
        timeout: options.timeout || this.timeout,
        startTime: null
      }

      // 按优先级插入队列
      this.insertByPriority(request)
      this.processQueue()
    })
  }

  /**
   * 按优先级插入队列
   */
  insertByPriority(request) {
    let insertIndex = this.queue.length
    for (let i = 0; i < this.queue.length; i++) {
      if (this.queue[i].priority < request.priority) {
        insertIndex = i
        break
      }
    }
    this.queue.splice(insertIndex, 0, request)
  }

  /**
   * 处理队列
   */
  async processQueue() {
    if (this.running.size >= this.maxConcurrent || this.queue.length === 0) {
      return
    }

    const request = this.queue.shift()
    this.running.add(request)
    request.startTime = Date.now()

    try {
      // 设置超时
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), request.timeout)
      })

      // 执行请求
      const result = await Promise.race([
        request.fn(),
        timeoutPromise
      ])

      request.resolve(result)
      
    } catch (error) {
      // 重试逻辑
      if (request.retries < this.retryCount) {
        request.retries++
        console.log(`请求重试 ${request.retries}/${this.retryCount}:`, error.message)
        
        // 重新加入队列
        this.insertByPriority(request)
      } else {
        request.reject(error)
      }
    } finally {
      this.running.delete(request)
      
      // 添加请求间隔
      if (this.requestDelay > 0) {
        setTimeout(() => this.processQueue(), this.requestDelay)
      } else {
        this.processQueue()
      }
    }
  }

  /**
   * 获取队列状态
   */
  getStatus() {
    return {
      waiting: this.queue.length,
      running: this.running.size,
      maxConcurrent: this.maxConcurrent
    }
  }

  /**
   * 清空队列
   */
  clear() {
    this.queue.forEach(request => {
      request.reject(new Error('Queue cleared'))
    })
    this.queue = []
  }
}

/**
 * 数据库请求限流器
 */
class DatabaseLimiter {
  constructor() {
    // 不同类型的请求使用不同的队列
    this.queues = {
      read: new RequestQueue({ 
        maxConcurrent: 15, 
        requestDelay: 50,
        timeout: 8000 
      }),
      write: new RequestQueue({ 
        maxConcurrent: 5, 
        requestDelay: 200,
        timeout: 15000 
      }),
      count: new RequestQueue({ 
        maxConcurrent: 8, 
        requestDelay: 100,
        timeout: 5000 
      })
    }
  }

  /**
   * 执行读操作
   */
  async read(requestFn, priority = 0) {
    return this.queues.read.add(requestFn, { priority })
  }

  /**
   * 执行写操作
   */
  async write(requestFn, priority = 1) {
    return this.queues.write.add(requestFn, { priority })
  }

  /**
   * 执行统计操作
   */
  async count(requestFn, priority = 0) {
    return this.queues.count.add(requestFn, { priority })
  }

  /**
   * 获取所有队列状态
   */
  getStatus() {
    return {
      read: this.queues.read.getStatus(),
      write: this.queues.write.getStatus(),
      count: this.queues.count.getStatus()
    }
  }
}

// 全局实例
const dbLimiter = new DatabaseLimiter()

/**
 * 数据库操作包装器
 */
const DatabaseOperations = {
  /**
   * 安全的数据库读取
   */
  async safeRead(collection, options = {}) {
    const { where = {}, field = {}, limit = 20, orderBy = null } = options
    
    return await dbLimiter.read(async () => {
      const db = wx.cloud.database()
      let query = db.collection(collection).where(where)
      
      if (Object.keys(field).length > 0) {
        query = query.field(field)
      }
      
      if (limit) {
        query = query.limit(limit)
      }
      
      if (orderBy) {
        query = query.orderBy(orderBy.field, orderBy.direction || 'desc')
      }
      
      return await query.get()
    })
  },

  /**
   * 安全的数据库写入
   */
  async safeWrite(collection, operation, data) {
    return await dbLimiter.write(async () => {
      const db = wx.cloud.database()
      
      switch (operation) {
        case 'add':
          return await db.collection(collection).add({ data })
        case 'update':
          return await db.collection(collection).doc(data._id).update({ data })
        case 'delete':
          return await db.collection(collection).doc(data._id).remove()
        default:
          throw new Error(`Unknown operation: ${operation}`)
      }
    })
  },

  /**
   * 安全的数据库统计
   */
  async safeCount(collection, where = {}) {
    return await dbLimiter.count(async () => {
      const db = wx.cloud.database()
      return await db.collection(collection).where(where).count()
    })
  },

  /**
   * 批量操作
   */
  async batchOperation(operations) {
    const results = []
    const batchSize = 3 // 每批处理3个操作
    
    for (let i = 0; i < operations.length; i += batchSize) {
      const batch = operations.slice(i, i + batchSize)
      const batchResults = await Promise.all(
        batch.map(op => this.executeOperation(op))
      )
      results.push(...batchResults)
      
      // 批次间延迟
      if (i + batchSize < operations.length) {
        await new Promise(resolve => setTimeout(resolve, 300))
      }
    }
    
    return results
  },

  async executeOperation(operation) {
    const { type, collection, ...params } = operation
    
    switch (type) {
      case 'read':
        return await this.safeRead(collection, params)
      case 'count':
        return await this.safeCount(collection, params.where)
      case 'write':
        return await this.safeWrite(collection, params.operation, params.data)
      default:
        throw new Error(`Unknown operation type: ${type}`)
    }
  }
}

module.exports = {
  RequestQueue,
  DatabaseLimiter,
  dbLimiter,
  DatabaseOperations
} 