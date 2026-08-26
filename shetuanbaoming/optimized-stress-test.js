// optimized-stress-test.js - 优化的压力测试脚本
const { DatabaseOperations } = require('./utils/request-queue.js')
const { advancedCache } = require('./utils/advanced-cache.js')
const { resilientDatabase } = require('./utils/network-resilience.js')
const { OptimizedQueries } = require('./utils/query-optimizer.js')

/**
 * 优化的压力测试类
 * 使用请求队列和智能限流
 */
class OptimizedStressTest {
  constructor() {
    this.isRunning = false
    this.isStressTesting = false // 新增：压力测试标志
    this.results = {
      totalRequests: 0,
      successRequests: 0,
      failedRequests: 0,
      responseTimes: [],
      errors: [],
      startTime: null,
      endTime: null
    }
    this.testConfig = {
      concurrentUsers: 50,
      duration: 30,
      requestInterval: 800
    }
  }

  /**
   * 启动优化的压力测试
   */
  async startTest(config = {}) {
    if (this.isRunning) {
      throw new Error('测试已在运行中')
    }

    this.testConfig = { ...this.testConfig, ...config }
    this.isRunning = true
    this.isStressTesting = true // 标记为压力测试模式
    this.resetResults()
    
    console.log(`🚀 启动优化压力测试: ${this.testConfig.concurrentUsers}个并发用户`)
    console.log('⚠️  压力测试模式：绕过缓存，测试真实数据库性能')
    
    // 清空缓存，确保真实的数据库访问
    advancedCache.clear()
    
    try {
      await this.runOptimizedTest()
    } catch (error) {
      console.error('压力测试失败:', error)
      throw error
    } finally {
      this.isRunning = false
      this.isStressTesting = false // 退出压力测试模式
      console.log('✅ 压力测试完成，缓存功能已恢复正常')
    }
    
    return this.getResults()
  }

  /**
   * 运行优化测试
   */
  async runOptimizedTest() {
    this.results.startTime = Date.now()
    const endTime = this.results.startTime + (this.testConfig.duration * 1000)
    
    // 创建用户会话池
    const userSessions = this.createUserSessions()
    
    // 分批启动用户会话，避免瞬间高并发
    const batchSize = Math.min(10, this.testConfig.concurrentUsers)
    const batches = []
    
    for (let i = 0; i < userSessions.length; i += batchSize) {
      batches.push(userSessions.slice(i, i + batchSize))
    }
    
    // 逐批启动
    const allPromises = []
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i]
      const batchPromises = batch.map(session => 
        this.runUserSession(session, endTime)
      )
      allPromises.push(...batchPromises)
      
      // 批次间延迟，避免同时启动过多会话
      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 200))
      }
    }
    
    // 等待所有会话完成
    await Promise.allSettled(allPromises)
    this.results.endTime = Date.now()
  }

  /**
   * 创建用户会话
   */
  createUserSessions() {
    const sessions = []
    for (let i = 0; i < this.testConfig.concurrentUsers; i++) {
      sessions.push({
        id: i,
        requestCount: 0,
        lastRequestTime: 0
      })
    }
    return sessions
  }

  /**
   * 运行单个用户会话
   */
  async runUserSession(session, endTime) {
    while (Date.now() < endTime && this.isRunning) {
      try {
        // 智能请求间隔
        const now = Date.now()
        const timeSinceLastRequest = now - session.lastRequestTime
        if (timeSinceLastRequest < this.testConfig.requestInterval) {
          await new Promise(resolve => 
            setTimeout(resolve, this.testConfig.requestInterval - timeSinceLastRequest)
          )
        }
        
        await this.executeUserAction(session)
        session.lastRequestTime = Date.now()
        session.requestCount++
        
      } catch (error) {
        this.recordError(error)
      }
    }
  }

  /**
   * 执行用户操作
   */
  async executeUserAction(session) {
    // 根据用户行为权重选择操作
    const actions = [
      { name: 'loadClubs', weight: 40, fn: () => this.testLoadClubs() },
      { name: 'loadApplications', weight: 25, fn: () => this.testLoadApplications() },
      { name: 'loadUserProfile', weight: 20, fn: () => this.testLoadUserProfile() },
      { name: 'loadStats', weight: 10, fn: () => this.testLoadStats() },
      { name: 'searchClubs', weight: 5, fn: () => this.testSearchClubs() }
    ]
    
    const selectedAction = this.selectWeightedAction(actions)
    const startTime = Date.now()
    
    try {
      await selectedAction.fn()
      this.recordSuccess(Date.now() - startTime)
    } catch (error) {
      this.recordFailure(error, Date.now() - startTime)
    }
  }

  /**
   * 按权重选择操作
   */
  selectWeightedAction(actions) {
    const totalWeight = actions.reduce((sum, action) => sum + action.weight, 0)
    let random = Math.random() * totalWeight
    
    for (const action of actions) {
      random -= action.weight
      if (random <= 0) {
        return action
      }
    }
    
    return actions[0] // 默认返回第一个
  }

  /**
   * 测试加载社团列表 - 智能缓存控制
   */
  async testLoadClubs() {
    // 智能缓存：压力测试时绕过，正常使用时启用
    if (!this.isStressTesting) {
      const cacheKey = 'clubs_list_optimized'
      const cached = advancedCache.get(cacheKey)
      if (cached) {
        return cached
      }
    }
    
    // 访问数据库
    const result = await resilientDatabase.query('clubs', {
      type: 'get',
      where: { status: 'active' },
      field: {
        _id: true,
        name: true,
        description: true,
        category: true,
        tags: true,
        recruitmentInfo: true,
        contactInfo: true,
        logoUrl: true,
        createTime: true
      },
      limit: 20,
      orderBy: { field: 'createTime', direction: 'desc' }
    }, { timeout: 6000, maxRetries: 2 })

    // 正常使用时缓存结果
    if (!this.isStressTesting && result && result.data) {
      advancedCache.set('clubs_list_optimized', result.data, {
        ttl: 5 * 60 * 1000, // 5分钟
        priority: 3
      })
    }

    return result
  }

  /**
   * 测试加载申请列表 - 智能缓存控制
   */
  async testLoadApplications() {
    if (!this.isStressTesting) {
      const cacheKey = 'applications_list_optimized'
      const cached = advancedCache.get(cacheKey)
      if (cached) {
        return cached
      }
    }
    
    const result = await resilientDatabase.query('applications', {
      type: 'get',
      where: { status: 'pending' },
      field: {
        _id: true,
        userId: true,
        clubId: true,
        status: true,
        createTime: true,
        type: true
      },
      limit: 15
    }, { timeout: 5000, maxRetries: 2 })

    if (!this.isStressTesting && result && result.data) {
      advancedCache.set('applications_list_optimized', result.data, {
        ttl: 2 * 60 * 1000, // 2分钟
        priority: 2
      })
    }

    return result
  }

  /**
   * 测试加载用户资料 - 智能缓存控制
   */
  async testLoadUserProfile() {
    // 模拟随机用户ID查询
    const mockUserId = this.isStressTesting 
      ? 'test_user_' + Math.floor(Math.random() * 1000)
      : 'test_user_common'
    
    if (!this.isStressTesting) {
      const cacheKey = `user_profile_${mockUserId}`
      const cached = advancedCache.get(cacheKey)
      if (cached) {
        return cached
      }
    }
    
    const result = await resilientDatabase.query('users', {
      type: 'get',
      where: { _id: mockUserId },
      field: {
        _id: true,
        nickName: true,
        avatarUrl: true,
        role: true,
        createTime: true
      },
      limit: 1
    }, { timeout: 4000, maxRetries: 1 })

    if (!this.isStressTesting && result && result.data) {
      advancedCache.set(`user_profile_${mockUserId}`, result.data, {
        ttl: 10 * 60 * 1000, // 10分钟
        priority: 1
      })
    }

    return result
  }

  /**
   * 测试加载统计数据 - 智能缓存控制
   */
  async testLoadStats() {
    if (!this.isStressTesting) {
      const cacheKey = 'stats_optimized'
      const cached = advancedCache.get(cacheKey)
      if (cached) {
        return cached
      }
    }
    
    // 根据测试模式选择查询方式
    let results
    if (this.isStressTesting) {
      // 压力测试：串行执行确保每个都访问数据库
      results = []
      const operations = [
        { collection: 'clubs', where: { status: 'active' } },
        { collection: 'applications', where: { status: 'pending' } },
        { collection: 'users', where: { role: 'student' } }
      ]
      
      for (const op of operations) {
        try {
          const result = await resilientDatabase.query(op.collection, {
            type: 'count',
            where: op.where
          }, { timeout: 3000, maxRetries: 1 })
          results.push({ ...op, result: result.total })
        } catch (error) {
          results.push({ ...op, error: error.message })
        }
      }
    } else {
      // 正常使用：使用批量优化
      const operations = [
        { collection: 'clubs', where: { status: 'active' } },
        { collection: 'applications', where: { status: 'pending' } },
        { collection: 'users', where: { role: 'student' } }
      ]
      results = await OptimizedQueries.batchCountOperations(operations)
    }
    
    if (!this.isStressTesting && results) {
      advancedCache.set('stats_optimized', results, {
        ttl: 15 * 60 * 1000, // 15分钟
        priority: 1
      })
    }
    
    return results
  }

  /**
   * 测试搜索社团 - 智能缓存控制
   */
  async testSearchClubs() {
    const searchCategories = ['技术', '文艺', '体育', '学术', '社会']
    const category = searchCategories[Math.floor(Math.random() * searchCategories.length)]
    
    if (!this.isStressTesting) {
      const cacheKey = `search_clubs_${category}`
      const cached = advancedCache.get(cacheKey)
      if (cached) {
        return cached
      }
    }
    
    const result = await resilientDatabase.query('clubs', {
      type: 'get',
      where: {
        status: 'active',
        category: category
      },
      field: {
        _id: true,
        name: true,
        description: true,
        category: true,
        tags: true
      },
      limit: 10
    }, { timeout: 4000, maxRetries: 2 })

    if (!this.isStressTesting && result && result.data) {
      advancedCache.set(`search_clubs_${category}`, result.data, {
        ttl: 8 * 60 * 1000, // 8分钟
        priority: 2
      })
    }

    return result
  }

  /**
   * 记录成功请求
   */
  recordSuccess(responseTime) {
    this.results.totalRequests++
    this.results.successRequests++
    this.results.responseTimes.push(responseTime)
  }

  /**
   * 记录失败请求
   */
  recordFailure(error, responseTime) {
    this.results.totalRequests++
    this.results.failedRequests++
    this.results.responseTimes.push(responseTime)
    this.recordError(error)
  }

  /**
   * 记录错误
   */
  recordError(error) {
    this.results.errors.push({
      message: error.message,
      timestamp: Date.now()
    })
  }

  /**
   * 重置测试结果
   */
  resetResults() {
    this.results = {
      totalRequests: 0,
      successRequests: 0,
      failedRequests: 0,
      responseTimes: [],
      errors: [],
      startTime: null,
      endTime: null
    }
  }

  /**
   * 获取测试结果
   */
  getResults() {
    const duration = (this.results.endTime - this.results.startTime) / 1000
    const responseTimes = this.results.responseTimes
    
    return {
      ...this.results,
      duration,
      successRate: this.results.totalRequests > 0 
        ? (this.results.successRequests / this.results.totalRequests * 100).toFixed(2)
        : '0.00',
      averageResponseTime: responseTimes.length > 0 
        ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
        : 0,
      minResponseTime: responseTimes.length > 0 
        ? Math.min(...responseTimes) 
        : 0,
      maxResponseTime: responseTimes.length > 0 
        ? Math.max(...responseTimes) 
        : 0,
      requestsPerSecond: this.results.totalRequests > 0 && duration > 0
        ? (this.results.totalRequests / duration).toFixed(2)
        : '0.00'
    }
  }

  /**
   * 停止测试
   */
  stopTest() {
    this.isRunning = false
  }

  /**
   * 获取实时状态
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      totalRequests: this.results.totalRequests,
      successRequests: this.results.successRequests,
      failedRequests: this.results.failedRequests,
      currentSuccessRate: this.results.totalRequests > 0 
        ? (this.results.successRequests / this.results.totalRequests * 100).toFixed(1)
        : '0.0'
    }
  }

  /**
   * 清理测试数据
   */
  async cleanTestData() {
    console.log('🧹 清理测试数据...')
    
    try {
      // 清理可能的测试用户数据
      const testUserPattern = /^test_user_/
      await DatabaseOperations.safeRead('users', {
        where: { _id: testUserPattern },
        field: { _id: true },
        limit: 50
      }).then(async (res) => {
        if (res.data && res.data.length > 0) {
          const deleteOperations = res.data.map(user => ({
            type: 'write',
            collection: 'users',
            operation: 'delete',
            data: { _id: user._id }
          }))
          await DatabaseOperations.batchOperation(deleteOperations)
        }
      })
      
      console.log('✅ 测试数据清理完成')
      return { success: true, message: '测试数据已清理' }
    } catch (error) {
      console.error('❌ 清理测试数据失败:', error)
      return { success: false, message: '清理失败: ' + error.message }
    }
  }
}

module.exports = OptimizedStressTest 