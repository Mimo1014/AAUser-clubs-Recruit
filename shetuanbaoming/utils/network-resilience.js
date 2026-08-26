// utils/network-resilience.js - 网络韧性工具

/**
 * 网络韧性管理器
 * 提供重试、超时、熔断等机制
 */
class NetworkResilience {
  constructor() {
    this.circuitBreakers = new Map()
    this.requestStats = new Map()
    this.config = {
      defaultTimeout: 8000,
      maxRetries: 3,
      retryDelay: 1000,
      circuitBreakerThreshold: 5,
      circuitBreakerTimeout: 30000
    }
  }

  /**
   * 具有重试和超时的请求包装器
   */
  async resilientRequest(requestFn, options = {}) {
    const {
      timeout = this.config.defaultTimeout,
      maxRetries = this.config.maxRetries,
      retryDelay = this.config.retryDelay,
      circuitBreakerKey = null,
      onRetry = null
    } = options

    // 检查熔断器
    if (circuitBreakerKey && this.isCircuitOpen(circuitBreakerKey)) {
      throw new Error(`Circuit breaker is open for ${circuitBreakerKey}`)
    }

    let lastError
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.withTimeout(requestFn(), timeout)
        
        // 记录成功
        if (circuitBreakerKey) {
          this.recordSuccess(circuitBreakerKey)
        }
        
        return result
      } catch (error) {
        lastError = error
        
        // 记录失败
        if (circuitBreakerKey) {
          this.recordFailure(circuitBreakerKey)
        }
        
        // 如果是最后一次尝试，抛出错误
        if (attempt === maxRetries) {
          break
        }
        
        // 如果是不可重试的错误，直接抛出
        if (this.isNonRetryableError(error)) {
          break
        }
        
        // 调用重试回调
        if (onRetry) {
          onRetry(attempt + 1, error)
        }
        
        // 等待后重试
        await this.delay(retryDelay * Math.pow(2, attempt)) // 指数退避
      }
    }
    
    throw lastError
  }

  /**
   * 超时包装器
   */
  withTimeout(promise, timeout) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Request timeout after ${timeout}ms`))
      }, timeout)
      
      promise
        .then(resolve)
        .catch(reject)
        .finally(() => clearTimeout(timer))
    })
  }

  /**
   * 熔断器检查
   */
  isCircuitOpen(key) {
    const breaker = this.circuitBreakers.get(key)
    if (!breaker) return false
    
    const now = Date.now()
    
    // 如果在熔断期内
    if (breaker.state === 'open' && now < breaker.openUntil) {
      return true
    }
    
    // 如果熔断期已过，进入半开状态
    if (breaker.state === 'open' && now >= breaker.openUntil) {
      breaker.state = 'half-open'
      breaker.halfOpenRequests = 0
    }
    
    return false
  }

  /**
   * 记录成功
   */
  recordSuccess(key) {
    const breaker = this.circuitBreakers.get(key) || this.createCircuitBreaker(key)
    
    if (breaker.state === 'half-open') {
      breaker.halfOpenRequests++
      // 半开状态下连续成功一定次数后关闭熔断器
      if (breaker.halfOpenRequests >= 3) {
        breaker.state = 'closed'
        breaker.failures = 0
      }
    } else if (breaker.state === 'closed') {
      breaker.failures = Math.max(0, breaker.failures - 1)
    }
    
    this.circuitBreakers.set(key, breaker)
  }

  /**
   * 记录失败
   */
  recordFailure(key) {
    const breaker = this.circuitBreakers.get(key) || this.createCircuitBreaker(key)
    
    breaker.failures++
    
    // 如果失败次数超过阈值，打开熔断器
    if (breaker.failures >= this.config.circuitBreakerThreshold) {
      breaker.state = 'open'
      breaker.openUntil = Date.now() + this.config.circuitBreakerTimeout
    }
    
    this.circuitBreakers.set(key, breaker)
  }

  /**
   * 创建熔断器
   */
  createCircuitBreaker(key) {
    return {
      state: 'closed', // closed, open, half-open
      failures: 0,
      openUntil: 0,
      halfOpenRequests: 0
    }
  }

  /**
   * 判断是否为不可重试的错误
   */
  isNonRetryableError(error) {
    const nonRetryableMessages = [
      'permission denied',
      'unauthorized',
      'invalid parameter',
      'document not found'
    ]
    
    const message = error.message.toLowerCase()
    return nonRetryableMessages.some(msg => message.includes(msg))
  }

  /**
   * 延迟函数
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 获取熔断器状态
   */
  getCircuitBreakerStatus() {
    const status = {}
    for (const [key, breaker] of this.circuitBreakers.entries()) {
      status[key] = {
        state: breaker.state,
        failures: breaker.failures,
        isOpen: this.isCircuitOpen(key)
      }
    }
    return status
  }

  /**
   * 重置熔断器
   */
  resetCircuitBreaker(key) {
    if (key) {
      this.circuitBreakers.delete(key)
    } else {
      this.circuitBreakers.clear()
    }
  }
}

/**
 * 云函数调用包装器
 */
class ResilientCloudFunction {
  constructor(networkResilience) {
    this.resilience = networkResilience
  }

  /**
   * 韧性云函数调用
   */
  async call(name, data = {}, options = {}) {
    const requestFn = () => wx.cloud.callFunction({ name, data })
    
    return await this.resilience.resilientRequest(requestFn, {
      ...options,
      circuitBreakerKey: `cloud_function_${name}`,
      onRetry: (attempt, error) => {
        console.log(`云函数 ${name} 第${attempt}次重试:`, error.message)
      }
    })
  }
}

/**
 * 数据库操作包装器
 */
class ResilientDatabase {
  constructor(networkResilience) {
    this.resilience = networkResilience
    this.db = wx.cloud.database()
  }

  /**
   * 韧性数据库查询
   */
  async query(collection, operation, options = {}) {
    const requestFn = () => {
      let query = this.db.collection(collection)
      
      if (operation.where) query = query.where(operation.where)
      if (operation.field) query = query.field(operation.field)
      if (operation.limit) query = query.limit(operation.limit)
      if (operation.skip) query = query.skip(operation.skip)
      if (operation.orderBy) {
        query = query.orderBy(operation.orderBy.field, operation.orderBy.direction)
      }
      
      switch (operation.type) {
        case 'get':
          return query.get()
        case 'count':
          return query.count()
        case 'add':
          return query.add({ data: operation.data })
        case 'update':
          return this.db.collection(collection).doc(operation.docId).update({ data: operation.data })
        case 'delete':
          return this.db.collection(collection).doc(operation.docId).remove()
        default:
          throw new Error(`Unknown operation type: ${operation.type}`)
      }
    }
    
    return await this.resilience.resilientRequest(requestFn, {
      ...options,
      circuitBreakerKey: `database_${collection}_${operation.type}`,
      onRetry: (attempt, error) => {
        console.log(`数据库操作 ${collection}.${operation.type} 第${attempt}次重试:`, error.message)
      }
    })
  }
}

/**
 * 批量操作管理器
 */
class BatchOperationManager {
  constructor(networkResilience) {
    this.resilience = networkResilience
    this.batches = new Map()
  }

  /**
   * 添加操作到批次
   */
  addToBatch(batchKey, operation) {
    if (!this.batches.has(batchKey)) {
      this.batches.set(batchKey, [])
    }
    this.batches.get(batchKey).push(operation)
  }

  /**
   * 执行批次操作
   */
  async executeBatch(batchKey, options = {}) {
    const operations = this.batches.get(batchKey) || []
    if (operations.length === 0) return []
    
    const {
      batchSize = 5,
      delayBetweenBatches = 200,
      maxConcurrency = 3
    } = options
    
    const results = []
    
    // 分批执行
    for (let i = 0; i < operations.length; i += batchSize) {
      const batch = operations.slice(i, i + batchSize)
      
      // 限制并发数
      const semaphore = new Semaphore(maxConcurrency)
      const batchPromises = batch.map(async (operation) => {
        await semaphore.acquire()
        try {
          return await this.resilience.resilientRequest(operation, {
            circuitBreakerKey: `batch_${batchKey}`,
            timeout: 10000
          })
        } finally {
          semaphore.release()
        }
      })
      
      const batchResults = await Promise.allSettled(batchPromises)
      results.push(...batchResults)
      
      // 批次间延迟
      if (i + batchSize < operations.length) {
        await this.resilience.delay(delayBetweenBatches)
      }
    }
    
    // 清理批次
    this.batches.delete(batchKey)
    
    return results
  }
}

/**
 * 信号量实现
 */
class Semaphore {
  constructor(capacity) {
    this.capacity = capacity
    this.available = capacity
    this.waitQueue = []
  }

  async acquire() {
    if (this.available > 0) {
      this.available--
      return
    }
    
    return new Promise(resolve => {
      this.waitQueue.push(resolve)
    })
  }

  release() {
    if (this.waitQueue.length > 0) {
      const next = this.waitQueue.shift()
      next()
    } else {
      this.available++
    }
  }
}

// 全局实例
const networkResilience = new NetworkResilience()
const resilientCloudFunction = new ResilientCloudFunction(networkResilience)
const resilientDatabase = new ResilientDatabase(networkResilience)
const batchManager = new BatchOperationManager(networkResilience)

module.exports = {
  NetworkResilience,
  ResilientCloudFunction,
  ResilientDatabase,
  BatchOperationManager,
  Semaphore,
  networkResilience,
  resilientCloudFunction,
  resilientDatabase,
  batchManager
} 