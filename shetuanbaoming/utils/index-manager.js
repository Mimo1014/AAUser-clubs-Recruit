// utils/index-manager.js - 数据库索引管理工具

/**
 * 数据库索引管理器
 * 帮助检查和建议索引优化
 */
class IndexManager {
  constructor() {
    this.recommendedIndexes = {
      clubs: [
        { field: { status: 1 }, name: '状态索引' },
        { field: { status: 1, createTime: -1 }, name: '状态+时间复合索引' },
        { field: { category: 1, status: 1 }, name: '分类+状态索引' },
        { field: { name: 'text', description: 'text' }, name: '全文搜索索引' }
      ],
      applications: [
        { field: { clubId: 1, status: 1 }, name: '社团+状态索引' },
        { field: { userId: 1, createTime: -1 }, name: '用户+时间索引' },
        { field: { status: 1, createTime: -1 }, name: '状态+时间索引' },
        { field: { clubId: 1, currentStage: 1, status: 1 }, name: '审核流程索引' }
      ],
      users: [
        { field: { _openid: 1 }, name: '用户OpenID索引' },
        { field: { role: 1 }, name: '角色索引' },
        { field: { role: 1, departmentId: 1 }, name: '角色+部门索引' }
      ]
    }
  }

  /**
   * 生成索引创建命令
   */
  generateIndexCommands() {
    const commands = []
    
    for (const [collection, indexes] of Object.entries(this.recommendedIndexes)) {
      commands.push(`\n// ${collection} 集合索引`)
      for (const index of indexes) {
        commands.push(`db.collection('${collection}').createIndex(${JSON.stringify(index.field)}) // ${index.name}`)
      }
    }
    
    return commands.join('\n')
  }

  /**
   * 检查查询性能并提供优化建议
   */
  analyzeQuery(collection, query) {
    const suggestions = []
    
    // 检查是否使用了索引字段
    if (query.where) {
      const whereFields = Object.keys(query.where)
      const hasIndexedField = this.hasIndexedField(collection, whereFields)
      
      if (!hasIndexedField) {
        suggestions.push({
          type: 'warning',
          message: `查询 ${collection} 时建议先使用索引字段（如 status）进行过滤`
        })
      }
    }
    
    // 检查正则表达式使用
    if (this.hasRegexQuery(query.where)) {
      suggestions.push({
        type: 'performance',
        message: '正则表达式查询性能较差，建议：1) 先用索引字段过滤 2) 考虑使用全文搜索索引 3) 精确匹配优先'
      })
    }
    
    // 检查字段选择
    if (!query.field || Object.keys(query.field).length === 0) {
      suggestions.push({
        type: 'optimization',
        message: '建议使用 .field() 只选择需要的字段，减少数据传输'
      })
    }
    
    // 检查限制
    if (!query.limit || query.limit > 50) {
      suggestions.push({
        type: 'optimization',
        message: '建议设置合理的 limit 值（≤50），避免返回过多数据'
      })
    }
    
    return suggestions
  }

  /**
   * 检查是否有索引字段
   */
  hasIndexedField(collection, fields) {
    const indexes = this.recommendedIndexes[collection] || []
    
    for (const field of fields) {
      for (const index of indexes) {
        if (index.field[field]) {
          return true
        }
      }
    }
    
    return false
  }

  /**
   * 检查是否有正则查询
   */
  hasRegexQuery(where) {
    if (!where) return false
    
    const checkObject = (obj) => {
      for (const [key, value] of Object.entries(obj)) {
        if (value instanceof RegExp) {
          return true
        }
        if (typeof value === 'object' && value !== null) {
          if (value.$regex || checkObject(value)) {
            return true
          }
        }
      }
      return false
    }
    
    return checkObject(where)
  }

  /**
   * 优化查询建议
   */
  optimizeQuery(collection, originalQuery) {
    const optimized = { ...originalQuery }
    
    // 如果是 clubs 查询且没有 status 过滤，添加它
    if (collection === 'clubs' && (!optimized.where || !optimized.where.status)) {
      optimized.where = { status: 'active', ...(optimized.where || {}) }
    }
    
    // 如果是 applications 查询，确保有适当的过滤
    if (collection === 'applications' && (!optimized.where || Object.keys(optimized.where).length === 0)) {
      optimized.where = { createTime: { $exists: true } }
    }
    
    // 设置合理的 limit
    if (!optimized.limit || optimized.limit > 50) {
      optimized.limit = 20
    }
    
    // 确保有字段选择
    if (!optimized.field) {
      optimized.field = this.getDefaultFields(collection)
    }
    
    return optimized
  }

  /**
   * 获取默认字段选择
   */
  getDefaultFields(collection) {
    const defaultFields = {
      clubs: {
        _id: true,
        name: true,
        status: true,
        category: true,
        createTime: true
      },
      applications: {
        _id: true,
        userId: true,
        clubId: true,
        status: true,
        createTime: true
      },
      users: {
        _id: true,
        nickName: true,
        role: true
      }
    }
    
    return defaultFields[collection] || { _id: true }
  }

  /**
   * 生成索引创建脚本（控制台用）
   */
  getIndexCreationScript() {
    return `
// 在云开发控制台执行以下命令创建索引

${this.generateIndexCommands()}

// 执行方法：
// 1. 打开云开发控制台
// 2. 进入数据库管理
// 3. 选择对应集合
// 4. 点击"索引管理"
// 5. 添加新索引，输入索引字段配置
`
  }

  /**
   * 检查当前查询性能
   */
  checkQueryPerformance(collection, query, executionTime) {
    const analysis = {
      collection,
      query,
      executionTime,
      level: 'good',
      suggestions: []
    }
    
    // 性能评级
    if (executionTime > 3000) {
      analysis.level = 'critical'
      analysis.suggestions.push('查询时间过长，需要紧急优化')
    } else if (executionTime > 1000) {
      analysis.level = 'warning'
      analysis.suggestions.push('查询时间较长，建议优化')
    }
    
    // 添加查询分析建议
    analysis.suggestions.push(...this.analyzeQuery(collection, query))
    
    return analysis
  }
}

// 查询装饰器 - 自动分析查询性能
function withQueryAnalysis(collection) {
  return function(target, propertyName, descriptor) {
    const originalMethod = descriptor.value
    
    descriptor.value = async function(...args) {
      const startTime = Date.now()
      
      try {
        const result = await originalMethod.apply(this, args)
        const executionTime = Date.now() - startTime
        
        // 分析查询性能
        const analysis = indexManager.checkQueryPerformance(collection, args[0], executionTime)
        
        if (analysis.level !== 'good') {
          console.warn(`🐌 查询性能警告 [${collection}]:`, analysis)
        }
        
        return result
      } catch (error) {
        const executionTime = Date.now() - startTime
        console.error(`❌ 查询失败 [${collection}] ${executionTime}ms:`, error)
        throw error
      }
    }
    
    return descriptor
  }
}

// 全局实例
const indexManager = new IndexManager()

module.exports = {
  IndexManager,
  indexManager,
  withQueryAnalysis
} 