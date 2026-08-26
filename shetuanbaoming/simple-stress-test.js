// simple-stress-test.js - 简化版压力测试
// 只测试查询现有数据，不创建测试用户

const SimpleStressTest = {
  // 测试配置
  config: {
    maxConcurrentUsers: 20,
    testDuration: 30000,
    apiCallInterval: 2000,
    enableLogging: false
  },

  // 测试结果
  results: {
    totalRequests: 0,
    successRequests: 0,
    failedRequests: 0,
    averageResponseTime: 0,
    maxResponseTime: 0,
    minResponseTime: Infinity,
    errors: []
  },

  // 开始压力测试
  async startTest() {
    console.log('开始简化压力测试...')
    console.log(`并发用户数: ${this.config.maxConcurrentUsers}`)
    console.log(`测试时长: ${this.config.testDuration/1000}秒`)
    
    const startTime = Date.now()
    const promises = []

    // 创建多个并发用户
    for (let i = 0; i < this.config.maxConcurrentUsers; i++) {
      promises.push(this.simulateUser(i, startTime))
    }

    // 等待所有用户测试完成
    await Promise.all(promises)
    
    // 计算测试结果
    this.calculateResults()
    this.printResults()
  },

  // 模拟单个用户行为
  async simulateUser(userId, startTime) {
    while (Date.now() - startTime < this.config.testDuration) {
      try {
        await this.performRandomAction(userId)
        await this.sleep(this.config.apiCallInterval)
      } catch (error) {
        this.results.errors.push(`User${userId}: ${error.message}`)
      }
    }
  },

  // 执行随机操作
  async performRandomAction(userId) {
    const actions = [
      'loadClubs',
      'loadClubs', // 增加权重
      'loadClubs', // 再增加权重
      'loadApplications',
      'testLogin'
    ]

    const actionType = actions[Math.floor(Math.random() * actions.length)]
    
    switch (actionType) {
      case 'loadClubs':
        await this.testLoadClubs(userId)
        break
      case 'loadApplications':
        await this.testLoadApplications(userId)
        break
      case 'testLogin':
        await this.testLogin(userId)
        break
    }
  },

  // 测试加载社团列表
  async testLoadClubs(userId) {
    const startTime = Date.now()
    
    try {
      const db = wx.cloud.database()
      const result = await db.collection('clubs')
        .where({ status: 'active' })
        .field({
          name: true,
          category: true,
          description: true,
          memberCount: true
        })
        .limit(20)
        .get()
      
      const responseTime = Date.now() - startTime
      this.recordResponse(responseTime, true)
      
      if (this.config.enableLogging) {
        console.log(`User${userId} 加载社团成功, 响应时间: ${responseTime}ms, 数量: ${result.data.length}`)
      }
    } catch (error) {
      const responseTime = Date.now() - startTime
      this.recordResponse(responseTime, false)
      throw error
    }
  },

  // 测试加载申请记录
  async testLoadApplications(userId) {
    const startTime = Date.now()
    
    try {
      const db = wx.cloud.database()
      const result = await db.collection('applications')
        .field({
          clubId: true,
          status: true,
          createTime: true,
          type: true
        })
        .limit(15)
        .orderBy('createTime', 'desc')
        .get()
      
      const responseTime = Date.now() - startTime
      this.recordResponse(responseTime, true)
      
      if (this.config.enableLogging) {
        console.log(`User${userId} 查询申请成功, 响应时间: ${responseTime}ms, 数量: ${result.data.length}`)
      }
    } catch (error) {
      const responseTime = Date.now() - startTime
      this.recordResponse(responseTime, false)
      throw error
    }
  },

  // 测试登录云函数
  async testLogin(userId) {
    const startTime = Date.now()
    
    try {
      const result = await wx.cloud.callFunction({
        name: 'login',
        data: {
          test: true,
          mockUser: true
        }
      })
      
      const responseTime = Date.now() - startTime
      this.recordResponse(responseTime, true)
      
      if (this.config.enableLogging) {
        console.log(`User${userId} 测试登录成功, 响应时间: ${responseTime}ms`)
      }
    } catch (error) {
      const responseTime = Date.now() - startTime
      this.recordResponse(responseTime, false)
      throw error
    }
  },

  // 记录响应结果
  recordResponse(responseTime, success) {
    this.results.totalRequests++
    
    if (success) {
      this.results.successRequests++
    } else {
      this.results.failedRequests++
    }
    
    if (responseTime > this.results.maxResponseTime) {
      this.results.maxResponseTime = responseTime
    }
    if (responseTime < this.results.minResponseTime) {
      this.results.minResponseTime = responseTime
    }
  },

  // 计算测试结果
  calculateResults() {
    if (this.results.totalRequests > 0) {
      this.results.averageResponseTime = (this.results.maxResponseTime + this.results.minResponseTime) / 2
    }
  },

  // 打印测试结果
  printResults() {
    console.log('\n=== 简化压力测试结果 ===')
    console.log(`总请求数: ${this.results.totalRequests}`)
    console.log(`成功请求数: ${this.results.successRequests}`)
    console.log(`失败请求数: ${this.results.failedRequests}`)
    console.log(`成功率: ${((this.results.successRequests / this.results.totalRequests) * 100).toFixed(2)}%`)
    console.log(`平均响应时间: ${this.results.averageResponseTime.toFixed(2)}ms`)
    console.log(`最大响应时间: ${this.results.maxResponseTime}ms`)
    console.log(`最小响应时间: ${this.results.minResponseTime === Infinity ? 0 : this.results.minResponseTime}ms`)
    
    if (this.results.errors.length > 0) {
      console.log('\n=== 错误信息 ===')
      this.results.errors.slice(0, 5).forEach((error, index) => {
        console.log(`${index + 1}. ${error}`)
      })
      if (this.results.errors.length > 5) {
        console.log(`... 还有 ${this.results.errors.length - 5} 个错误`)
      }
    }
  },

  // 辅助函数：延时
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

module.exports = SimpleStressTest 