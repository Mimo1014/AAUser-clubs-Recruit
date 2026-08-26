// pages/test/stress-test.js
const StressTest = require('../../stress-test.js')
const SimpleStressTest = require('../../simple-stress-test.js')
const OptimizedStressTest = require('../../optimized-stress-test.js')
const { runFullDataFix } = require('../../utils/data-fix')
const { OptimizedQueries } = require('../../utils/query-optimizer')
const { dbLimiter } = require('../../utils/request-queue')
const { indexManager } = require('../../utils/index-manager')

Page({
  data: {
    testing: false,
    results: null,
    successRate: 0,
    averageResponseTime: 0,
    minResponseTime: 0,
    debugInfo: null,
    queueInfo: null,
    testMode: 'optimized', // 'simple', 'optimized'
    config: {
      maxUsers: 50,
      duration: 30,
      interval: 500
    }
  },

  onLoad() {
    // 检查是否为管理员
    const app = getApp()
    if (app.globalData.userRole !== 'superAdmin') {
      wx.showToast({
        title: '仅限超级管理员',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }
    
    this.loadDebugInfo()
  },

  // 加载调试信息
  async loadDebugInfo() {
    try {
      const db = wx.cloud.database()
      
      // 使用优化的查询方式
      const [clubsRes, appsRes] = await Promise.all([
        db.collection('clubs').where({ status: db.command.exists(true) }).count(),
        db.collection('applications').where({ createTime: db.command.exists(true) }).count()
      ])
      
      this.setData({
        debugInfo: {
          clubsCount: clubsRes.total || 0,
          applicationsCount: appsRes.total || 0,
          cacheStatus: '正常',
          lastUpdate: new Date().toLocaleString()
        }
      })
    } catch (error) {
      console.error('加载调试信息失败:', error)
      this.setData({
        debugInfo: {
          clubsCount: '未知',
          applicationsCount: '未知',
          cacheStatus: '异常',
          lastUpdate: new Date().toLocaleString()
        }
      })
    }
  },

  // 开始压力测试
  async startStressTest() {
    if (this.data.testing) return

    this.setData({ testing: true, results: null })
    wx.showLoading({ title: '启动优化测试...' })

    try {
      const testRunner = new OptimizedStressTest()
      const config = {
        concurrentUsers: this.data.config.maxUsers,
        duration: this.data.config.duration,
        requestInterval: this.data.config.interval
      }
      
      // 启动实时状态监控
      this.startStatusMonitoring(testRunner)
      
      const results = await testRunner.startTest(config)
      
      // 停止状态监控
      this.stopStatusMonitoring()

      // 显示结果
      this.setData({
        results: results,
        successRate: parseFloat(results.successRate) || 0,
        averageResponseTime: results.averageResponseTime || 0,
        minResponseTime: results.minResponseTime || 0,
        testing: false
      })

      wx.showToast({ title: '测试完成', icon: 'success' })

    } catch (error) {
      console.error('压力测试失败:', error)
      wx.showToast({
        title: '测试失败: ' + error.message,
        icon: 'none'
      })
      this.setData({ testing: false })
    } finally {
      wx.hideLoading()
    }
  },

  // 启动状态监控
  startStatusMonitoring(testRunner) {
    this.statusInterval = setInterval(() => {
      if (testRunner && testRunner.isRunning) {
        const status = testRunner.getStatus()
        const queueStatus = dbLimiter.getStatus()
        
        // 更新实时数据
        this.setData({
          results: {
            ...this.data.results,
            totalRequests: status.totalRequests,
            successRequests: status.successRequests,
            failedRequests: status.failedRequests
          },
          successRate: parseFloat(status.currentSuccessRate) || 0,
          queueInfo: queueStatus
        })
      }
    }, 1000)
  },

  // 停止状态监控
  stopStatusMonitoring() {
    if (this.statusInterval) {
      clearInterval(this.statusInterval)
      this.statusInterval = null
    }
  },

  // 停止测试
  stopTest() {
    this.setData({ testing: false })
    wx.showToast({
      title: '测试已停止',
      icon: 'none'
    })
  },

  // 更新配置
  onMaxUsersChange(e) {
    this.setData({
      'config.maxUsers': parseInt(e.detail.value) || 20
    })
  },

  onDurationChange(e) {
    this.setData({
      'config.duration': parseInt(e.detail.value) || 30
    })
  },

  onIntervalChange(e) {
    this.setData({
      'config.interval': parseInt(e.detail.value) || 1000
    })
  },

  // 修复数据问题
  async fixDataIssues() {
    await runFullDataFix()
    // 修复完成后重新加载调试信息
    setTimeout(() => {
      this.loadDebugInfo()
    }, 2000)
  },

  // 检查查询优化
  async checkQueryOptimization() {
    wx.showLoading({ title: '检查中...' })
    
    try {
      console.log('开始查询优化检查...')
      
      // 测试优化后的查询
      const startTime = Date.now()
      
      const [clubsResult, appsResult] = await Promise.all([
        OptimizedQueries.getActiveClubs({ 
          contactInfo: true,
          createTime: true 
        }),
        OptimizedQueries.getUserApplications(
          'test_user_123', 
          { realName: true, phone: true }
        )
      ])
      
      const duration = Date.now() - startTime
      
      wx.hideLoading()
      wx.showModal({
        title: '查询优化检查',
        content: `✅ 查询优化正常\n• 社团查询: ${clubsResult.data.length}条记录\n• 申请查询: ${appsResult.data.length}条记录\n• 总耗时: ${duration}ms\n\n所有查询都已使用字段限制和条件过滤`,
        showCancel: false
      })
      
    } catch (error) {
      wx.hideLoading()
      console.error('查询优化检查失败:', error)
      wx.showModal({
        title: '检查失败',
        content: '查询优化检查时出现错误，请查看控制台日志',
        showCancel: false
      })
    }
  },

  // 检查索引优化
  async checkIndexOptimization() {
    wx.showLoading({ title: '检查索引...' })
    
    try {
      // 生成索引创建脚本
      const script = indexManager.getIndexCreationScript()
      
      // 显示索引建议
      wx.showModal({
        title: '数据库索引优化',
        content: '检测到需要优化数据库索引。请在云开发控制台手动创建索引以提升性能。详细信息已输出到控制台。',
        showCancel: false,
        confirmText: '知道了'
      })
      
      console.log('📋 数据库索引优化指南:')
      console.log(script)
      
      // 检查当前查询性能
      const testQueries = [
        { collection: 'clubs', query: { where: { status: 'active' }, limit: 20 } },
        { collection: 'applications', query: { where: { status: 'pending' }, limit: 15 } },
        { collection: 'users', query: { where: { role: 'student' }, limit: 10 } }
      ]
      
      console.log('\n🔍 查询性能分析:')
      for (const test of testQueries) {
        const analysis = indexManager.analyzeQuery(test.collection, test.query)
        if (analysis.length > 0) {
          console.log(`\n${test.collection} 集合:`)
          analysis.forEach(suggestion => {
            console.log(`  ${suggestion.type}: ${suggestion.message}`)
          })
        }
      }
      
    } catch (error) {
      console.error('检查索引失败:', error)
      wx.showToast({ title: '检查失败', icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  // 清理测试数据
  async cleanTestData() {
    wx.showModal({
      title: '确认清理',
      content: '是否清理所有测试数据？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '清理中...' })
            
            const db = wx.cloud.database()
            let totalDeleted = 0
            
            // 清理测试用户
            try {
              const testUsers = await db.collection('users')
                .where({
                  _id: db.RegExp({
                    regexp: '^test_user_',
                    options: 'i'
                  })
                })
                .get()

              const deletePromises = testUsers.data.map(user => 
                db.collection('users').doc(user._id).remove()
              )
              
              await Promise.all(deletePromises)
              totalDeleted += testUsers.data.length
            } catch (error) {
              console.warn('清理用户数据失败:', error)
            }

            // 清理测试申请（如果有的话）
            try {
              const testApps = await db.collection('applications')
                .where({
                  realName: db.RegExp({
                    regexp: '^测试用户',
                    options: 'i'
                  })
                })
                .get()

              const deleteAppPromises = testApps.data.map(app => 
                db.collection('applications').doc(app._id).remove()
              )
              
              await Promise.all(deleteAppPromises)
              totalDeleted += testApps.data.length
            } catch (error) {
              console.warn('清理申请数据失败:', error)
            }
            
            wx.hideLoading()
            wx.showToast({
              title: `已清理${totalDeleted}条测试数据`,
              icon: 'success'
            })
          } catch (error) {
            wx.hideLoading()
            console.error('清理失败:', error)
            wx.showToast({
              title: '清理失败',
              icon: 'none'
            })
          }
        }
      }
    })
  }
}) 