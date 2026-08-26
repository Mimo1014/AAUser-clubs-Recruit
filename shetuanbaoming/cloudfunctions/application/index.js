// cloudfunctions/application/index.js
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action } = event

  try {
    switch (action) {
      case 'create':
        return await createApplication(event, openid)
      case 'review':
        return await reviewApplication(event, openid)
      case 'getMyApplications':
        return await getMyApplications(openid)
      case 'getClubApplications':
        return await getClubApplications(event, openid)
      case 'sendInterview':
        return await sendInterviewNotice(event, openid)
      case 'getApplicationsForReview':
        return await getApplicationsForReview(event, openid)
      case 'getReviewStats':
        return await getReviewStats(event, openid)
      case 'getDetailedStats':
        return await getDetailedStats(event, openid)
      case 'deleteApplication':
        return await deleteApplication(event, openid)
      case 'getClubStats':
        return await getClubStats(event, openid)
      case 'getTrendStats':
        return await getTrendStats(event, openid)
      case 'exportData':
        return await exportData(event, openid)
      case 'changeDepartment':
        return await changeDepartment(event, openid)
      case 'batchCountByClubs':
        return await batchCountByClubs(event, openid)
      case 'getApplicationsCount':
        return await getApplicationsCount(event, openid)
      default:
        throw new Error('未知操作')
    }
  } catch (error) {
    console.error('操作失败:', error)
    return { success: false, error: error.message }
  }
}

// 创建申请（支持 officer 第一/第二志愿；member 不分部门）
async function createApplication(event, openid) {
  const { clubId, type, applicationData } = event

  // 基本校验：学号为8位数字
  const studentId = (applicationData && applicationData.studentId) ? String(applicationData.studentId).trim() : ''
  if (!/^\d{8}$/.test(studentId)) {
    throw new Error('学号必须为8位数字')
  }

  // 限制检查：一个人最多只能报名四个社团（不论状态和类型）
  const allApplications = await db.collection('applications')
    .where({ _openid: openid })
    .field({ clubId: true })
    .get()
  
  // 获取已申请的不同社团数量
  const appliedClubIds = [...new Set(allApplications.data.map(app => app.clubId))]
  
  // 如果当前申请的社团不在已申请列表中，且已申请社团数量达到4个，则拒绝
  if (!appliedClubIds.includes(clubId) && appliedClubIds.length >= 4) {
    throw new Error('每人最多只能报名四个社团')
  }

  // officer：同社团 + openid 仅允许一条进行中的申请
  if (type === 'officer') {
    const dup = await db.collection('applications').where({ _openid: openid, clubId, type: 'officer', status: db.command.neq('rejected') }).count()
    if (dup.total > 0) throw new Error('已有进行中的干事申请')
  } else {
    // member：同社团 + openid 不重复提交
    const dup = await db.collection('applications').where({ _openid: openid, clubId, type: 'member' }).count()
    if (dup.total > 0) throw new Error('您已经提交过该社团的社员申请')
  }

  const appDoc = {
    _openid: openid,
    clubId,
    type, // member/officer
    // officer 志愿
    primaryDepartmentId: applicationData.primaryDepartmentId || '',
    secondaryDepartmentId: applicationData.secondaryDepartmentId || '',
    firstDecision: 'pending',
    secondDecision: applicationData.secondaryDepartmentId ? 'pending' : '',
    currentStage: 'first', // first | second
    // 申请内容
    ...applicationData,
    studentId, // 确保存储为清洗后的值
    status: 'pending',
    createTime: new Date(),
    updateTime: new Date()
  }

  const result = await db.collection('applications').add({ data: appDoc })

  await db.collection('messages').add({
    data: {
      fromOpenid: 'system',
      toOpenid: openid,
      clubId,
      applicationId: result._id,
      type: 'submit',
      title: '申请提交成功',
      content: `您的${type === 'member' ? '社员' : '干事'}申请已提交，请耐心等待审核结果。`,
      isRead: false,
      createTime: new Date()
    }
  })

  return { success: true, data: { _id: result._id, ...appDoc } }
}

// 审核申请：按 currentStage 更新 first/secondDecision，并决定是否流转到第二志愿
async function reviewApplication(event, openid) {
  const { applicationId, status, reviewNote, customMessage, assignedDepartmentId } = event
  const user = await db.collection('users').doc(openid).get()
  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) throw new Error('无权限进行审核操作')

  const application = await db.collection('applications').doc(applicationId).get()
  if (!application.data) throw new Error('申请不存在')
  
  // 通过时必须指定分配部门
  if (status === 'approved' && !assignedDepartmentId) {
    throw new Error('通过申请时必须指定分配部门')
  }

  // 部门管理员权限（B 方案）：若是 admin，需要 managedDepartments 或 departmentId 匹配
  if (user.data.role === 'admin') {
    const managed = user.data.managedDepartments || (user.data.departmentId ? [user.data.departmentId] : [])
    if (application.data.type === 'officer') {
      const stage = application.data.currentStage || 'first'
      const deptId = stage === 'first' ? application.data.primaryDepartmentId : application.data.secondaryDepartmentId
      if (managed.length && !managed.includes(deptId)) throw new Error('只能审核自己部门的申请')
    } else {
      // member：社团管理员均可（已在上层 clubId 判断）
    }
    if (user.data.clubId && user.data.clubId !== application.data.clubId) throw new Error('只能审核自己社团的申请')
  }

  const now = new Date()
  const stage = application.data.currentStage || 'first'
  const updates = { updateTime: now }

  if (application.data.type === 'member') {
    // member：直接对总状态生效
    updates.status = status
    // member 通过时，保存分配的部门
    if (status === 'approved' && assignedDepartmentId) {
      updates.assignedDepartmentId = assignedDepartmentId
    }
  } else {
    // officer：按轮次处理
    if (stage === 'first') {
      if (status === 'approved') {
        updates.firstDecision = 'approved'
        updates.status = 'approved'
        // 保存分配的部门
        updates.assignedDepartmentId = assignedDepartmentId
      } else if (status === 'rejected') {
        updates.firstDecision = 'rejected'
        if (application.data.secondaryDepartmentId) {
          updates.currentStage = 'second'
          updates.status = 'pending'
        } else {
          updates.status = 'rejected'
        }
      } else if (status === 'interview') {
        updates.firstDecision = 'interview'
    }
    } else {
      // second
      if (status === 'approved') {
        updates.secondDecision = 'approved'
        updates.status = 'approved'
        // 保存分配的部门
        updates.assignedDepartmentId = assignedDepartmentId
      } else if (status === 'rejected') {
        updates.secondDecision = 'rejected'
        updates.status = 'rejected'
      } else if (status === 'interview') {
        updates.secondDecision = 'interview'
      }
    }
  }

  await db.collection('applications').doc(applicationId).update({ data: updates })

  // 发送审核消息
  let msgTitle = '申请审核结果'
  let msgContent = customMessage || (status === 'approved' ? '恭喜您的申请已通过！' : status === 'rejected' ? '很抱歉，申请未能通过。' : '您的申请需要面试，请留意通知。')
  await db.collection('messages').add({
    data: {
      fromOpenid: openid,
      toOpenid: application.data._openid,
      clubId: application.data.clubId,
      applicationId,
      type: 'approval',
      title: msgTitle,
      content: msgContent + (reviewNote ? `\n\n审核备注：${reviewNote}` : ''),
      isRead: false,
      createTime: now
    }
  })

  return { success: true, message: '审核完成' }
}

// 获取我的申请
async function getMyApplications(openid) {
  const applications = await db.collection('applications')
    .where({
      _openid: openid
    })
    .field({ // 只获取需要的字段
      clubId: true,
      departmentId: true,
      primaryDepartmentId: true,
      secondaryDepartmentId: true,
      assignedDepartmentId: true,  // 分配的部门ID - 重要！
      type: true,
      status: true,
      personalPhoto: true,
      lifeExperience: true,
      expectedGains: true,
      createTime: true,
      updateTime: true,
      reviewTime: true,
      reviewNote: true
    })
    .orderBy('createTime', 'desc')
    .get()

  // 获取相关社团信息
  const clubIds = [...new Set(applications.data.map(app => app.clubId))]
  if (clubIds.length === 0) {
    return {
      success: true,
      data: []
    }
  }

  const clubs = await db.collection('clubs').where({
    _id: db.command.in(clubIds)
  }).field({ // 只获取需要的字段
    name: true,
    logo: true,
    departments: true
  }).get()

  const clubMap = {}
  clubs.data.forEach(club => {
    clubMap[club._id] = club
  })

  const result = applications.data.map(app => ({
    ...app,
    clubInfo: clubMap[app.clubId] || null
  }))

  return {
    success: true,
    data: result
  }
}

// 获取社团申请列表
async function getClubApplications(event, openid) {
  const { clubId, status } = event

  // 验证权限
  const user = await db.collection('users').doc(openid).get()

  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) {
    throw new Error('无权限查看申请列表')
  }

  if (user.data.role === 'admin' && user.data.clubId !== clubId) {
    throw new Error('只能查看自己社团的申请')
  }

  let query = db.collection('applications').where({
    clubId: clubId
  })

  if (status) {
    query = query.where({
      status: status
    })
  }

  const applications = await query.orderBy('createTime', 'desc').get()

  return {
    success: true,
    data: applications.data
  }
}

// 发送面试通知：保持不变
async function sendInterviewNotice(event, openid) {
  const { applicationId, interviewTime, interviewLocation, interviewNote } = event
  const user = await db.collection('users').doc(openid).get()
  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) throw new Error('无权限发送面试通知')
  const application = await db.collection('applications').doc(applicationId).get()
  if (!application.data) throw new Error('申请不存在')
  if (user.data.role === 'admin' && user.data.clubId !== application.data.clubId) throw new Error('只能管理自己社团的申请')

  await db.collection('applications').doc(applicationId).update({
    data: {
      updateTime: new Date(),
      // 仅标记当前轮次为面试，不改变总状态（仍为 pending）
      ...(application.data.currentStage === 'first' ? { firstDecision: 'interview' } : { secondDecision: 'interview' })
    }
  })

  await db.collection('messages').add({
    data: {
      fromOpenid: openid,
      toOpenid: application.data._openid,
      clubId: application.data.clubId,
      applicationId,
      type: 'interview',
      title: '面试通知',
      content: `您的干事申请需要面试，请按时参加！\n面试时间：${interviewTime}\n面试地点：${interviewLocation}${interviewNote ? `\n备注：${interviewNote}` : ''}`,
      isRead: false,
      createTime: new Date()
    }
  })

  return { success: true, message: '面试通知发送成功' }
}

// 获取待审核申请列表（B 方案：部门管理员只看自己部门当前轮次可审核的数据；member 全部可见）
async function getApplicationsForReview(event, openid) {
  const { status, type, clubId, departmentId, searchKeyword, offset = 0, limit = 20 } = event
  const user = await db.collection('users').doc(openid).get()
  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) throw new Error('无权限查看申请列表')

  let query = db.collection('applications')
  const conditions = []

  // 超管可指定社团过滤；普通管理员仅自己社团
  if (user.data.role === 'admin') {
    if (!user.data.clubId) throw new Error('管理员未分配社团')
      conditions.push({ clubId: user.data.clubId })
  } else if (clubId) {
    conditions.push({ clubId })
  }

  // 搜索关键词筛选（姓名、学号、手机号）
  if (searchKeyword && searchKeyword.trim()) {
    const keyword = searchKeyword.trim()
    conditions.push(db.command.or([
      { realName: new db.RegExp({ regexp: keyword, options: 'i' }) },
      { studentId: keyword },
      { phone: keyword }
    ]))
  }

  // 申请类型筛选
  if (type) conditions.push({ type })

  // 部门筛选（仅社团管理员，且仅对干事申请有效）
  if (user.data.role === 'admin' && departmentId) {
    // 部门筛选：优先匹配已分配部门，其次匹配第一志愿和第二志愿
    // 社员申请不受部门筛选限制（因为社员可能没有部门字段或部门为空）
    conditions.push(db.command.or([
      { type: 'member' },  // 社员申请始终显示
      { assignedDepartmentId: departmentId },  // 已分配到该部门
      { primaryDepartmentId: departmentId },   // 第一志愿为该部门
      { secondaryDepartmentId: departmentId }  // 第二志愿为该部门
    ]))
  }

  // 状态筛选（针对总状态）
  if (status) conditions.push({ status })

  if (conditions.length) query = query.where(db.command.and(conditions))



  const applications = await query
    .field({
      _openid: true, clubId: true, type: true,
      primaryDepartmentId: true, secondaryDepartmentId: true, assignedDepartmentId: true,
      firstDecision: true, secondDecision: true, currentStage: true,
      personalPhoto: true, lifeExperience: true, expectedGains: true,
      createTime: true, status: true,
      realName: true, studentId: true, phone: true, major: true, grade: true,
      obeyAdjustment: true  // 是否服从调剂
    })
    .orderBy('createTime', 'desc')
    .skip(offset).limit(limit).get()

  // 获取相关社团信息（包括部门列表）
  const clubIds = [...new Set(applications.data.map(app => app.clubId))]
  if (clubIds.length === 0) {
    return { success: true, data: [] }
  }

  const clubs = await db.collection('clubs').where({
    _id: db.command.in(clubIds)
  }).field({
    name: true,
    logo: true,
    departments: true
  }).get()

  const clubMap = {}
  clubs.data.forEach(club => {
    clubMap[club._id] = club
  })

  // 去重：确保每个申请ID唯一
  const uniqueApps = []
  const seenIds = new Set()
  
  applications.data.forEach(app => {
    if (!seenIds.has(app._id)) {
      seenIds.add(app._id)
      uniqueApps.push({
        ...app,
        clubInfo: clubMap[app.clubId] || null
      })
    }
  })

  return { success: true, data: uniqueApps }
}

// 获取审核统计数据
async function getReviewStats(event, openid) {
  const { clubId } = event

  // 验证权限
  const user = await db.collection('users').doc(openid).get()

  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) {
    throw new Error('无权限查看统计数据')
  }

  // 构建查询条件
  let baseCondition = {}
  
  // 普通管理员只能看自己社团的统计
  if (user.data.role === 'admin') {
    if (user.data.clubId) {
      baseCondition.clubId = user.data.clubId
    } else {
      throw new Error('管理员未分配社团')
    }
  } else if (clubId) {
    // 超级管理员可以按社团筛选
    baseCondition.clubId = clubId
  }

  try {
    // 使用聚合查询一次性获取所有统计
    const $ = db.command.aggregate
    const aggregateResult = await db.collection('applications')
      .aggregate()
      .match(baseCondition)
      .group({
        _id: '$status',
        count: $.sum(1)
      })
      .end()

    // 初始化统计结果
    const stats = {
      total: 0,
      pending: 0,
      approved: 0,
      rejected: 0
    }

    // 处理聚合结果
    aggregateResult.list.forEach(item => {
      const status = item._id
      const count = item.count
      stats.total += count
      
      if (status === 'approved' || status === 'interview') {
        stats.approved += count
      } else if (status === 'pending' || status === 'rejected') {
        stats[status] = count
      }
    })

    return {
      success: true,
      data: stats
    }
  } catch (error) {
    // 如果聚合查询失败，回退到原来的方法
    console.error('聚合查询失败，使用备用方法:', error)
    
    const [totalResult, pendingResult, approvedOnlyRes, interviewRes, rejectedResult] = await Promise.all([
      db.collection('applications').where(baseCondition).count(),
      db.collection('applications').where({ ...baseCondition, status: 'pending' }).count(),
      db.collection('applications').where({ ...baseCondition, status: 'approved' }).count(),
      db.collection('applications').where({ ...baseCondition, status: 'interview' }).count(),
      db.collection('applications').where({ ...baseCondition, status: 'rejected' }).count()
    ])

    return {
      success: true,
      data: {
        total: totalResult.total,
        pending: pendingResult.total,
        approved: (approvedOnlyRes.total || 0) + (interviewRes.total || 0),
        rejected: rejectedResult.total
      }
    }
  }
} 

// 获取详细统计数据
async function getDetailedStats(event, openid) {
  const { dateRange } = event
  console.log('getDetailedStats 开始执行，参数:', { dateRange, openid })

  // 验证权限
  const user = await db.collection('users').doc(openid).get()
  console.log('用户信息:', user.data)
  
  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) {
    throw new Error('无权限查看统计数据')
  }

  // 先检查数据库中是否有申请记录
  const totalCheck = await db.collection('applications').count()
  console.log('数据库中申请记录总数:', totalCheck)

  // 构建基础查询条件
  let baseCondition = {}
  
  // 普通管理员只能看自己社团的统计
  if (user.data.role === 'admin') {
    if (user.data.clubId) {
      baseCondition.clubId = user.data.clubId
    } else {
      throw new Error('管理员未分配社团')
    }
  }

  // 时间范围筛选
  if (dateRange && dateRange.start && dateRange.end) {
    baseCondition.createTime = db.command.gte(new Date(dateRange.start)).and(db.command.lte(new Date(dateRange.end)))
  }

  console.log('查询条件:', baseCondition)

  // 检查符合条件的记录数
  const filteredCheck = await db.collection('applications').where(baseCondition).count()
  console.log('符合条件的申请记录数:', filteredCheck)

  try {
    const $ = db.command.aggregate

    // 1. 按状态统计
    console.log('开始执行状态统计查询')
    const statusStats = await db.collection('applications')
      .aggregate()
      .match(baseCondition)
      .group({
        _id: '$status',
        count: $.sum(1)
      })
      .end()
    console.log('状态统计结果:', statusStats)

    // 2. 按类型统计
    console.log('开始执行类型统计查询')
    const typeStats = await db.collection('applications')
      .aggregate()
      .match(baseCondition)
      .group({
        _id: '$type',
        count: $.sum(1)
      })
      .end()
    console.log('类型统计结果:', typeStats)

    // 3. 按社团统计（仅超级管理员）
    let clubStats = { list: [] }
    if (user.data.role === 'superAdmin') {
      console.log('开始执行社团统计查询（超级管理员）')
      clubStats = await db.collection('applications')
        .aggregate()
        .match(baseCondition)
        .group({
          _id: '$clubId',
          total: $.sum(1),
          pending: $.sum($.cond({ if: $.eq(['$status', 'pending']), then: 1, else: 0 })),
          approved: $.sum($.cond({ if: $.eq(['$status', 'approved']), then: 1, else: 0 })),
          rejected: $.sum($.cond({ if: $.eq(['$status', 'rejected']), then: 1, else: 0 }))
        })
        .end()
      console.log('社团统计结果:', clubStats)
    }

    // 4. 按部门统计
    console.log('开始执行部门统计查询')
    const departmentStats = await db.collection('applications')
      .aggregate()
      .match(baseCondition)
      .group({
        _id: {
          clubId: '$clubId',
          departmentId: '$departmentId'
        },
        count: $.sum(1)
      })
      .end()
    console.log('部门统计结果:', departmentStats)

    const result = {
      success: true,
      data: {
        statusStats: statusStats.list,
        typeStats: typeStats.list,
        clubStats: clubStats.list,
        departmentStats: departmentStats.list
      }
    }
    
    console.log('最终返回结果:', result)
    return result
  } catch (error) {
    console.error('获取详细统计失败:', error)
    throw new Error('获取详细统计失败: ' + error.message)
  }
}

// 获取社团统计数据
async function getClubStats(event, openid) {
  // 验证权限
  const user = await db.collection('users').doc(openid).get()
  if (!user.data || user.data.role !== 'superAdmin') {
    throw new Error('无权限查看社团统计数据')
  }

  try {
    const $ = db.command.aggregate

    // 获取所有社团的申请统计
    const clubApplicationStats = await db.collection('applications')
      .aggregate()
      .group({
        _id: '$clubId',
        totalApplications: $.sum(1),
        pendingCount: $.sum($.cond({ if: $.eq(['$status', 'pending']), then: 1, else: 0 })),
        approvedCount: $.sum($.cond({ if: $.eq(['$status', 'approved']), then: 1, else: 0 })),
        rejectedCount: $.sum($.cond({ if: $.eq(['$status', 'rejected']), then: 1, else: 0 })),
        memberApplications: $.sum($.cond({ if: $.eq(['$type', 'member']), then: 1, else: 0 })),
        officerApplications: $.sum($.cond({ if: $.eq(['$type', 'officer']), then: 1, else: 0 }))
      })
      .end()

    // 获取社团基本信息
    const clubs = await db.collection('clubs')
      .field({
        name: true,
        logo: true,
        status: true,
        createTime: true,
        departments: true
      })
      .get()

    // 合并数据
    const clubStatsMap = {}
    clubApplicationStats.list.forEach(stat => {
      clubStatsMap[stat._id] = stat
    })

    const result = clubs.data.map(club => {
      const stats = clubStatsMap[club._id] || {
        totalApplications: 0,
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        memberApplications: 0,
        officerApplications: 0
      }

      return {
        ...club,
        ...stats,
        approvalRate: stats.totalApplications > 0 
          ? ((stats.approvedCount / stats.totalApplications) * 100).toFixed(1)
          : '0.0'
      }
    })

    return {
      success: true,
      data: result
    }
  } catch (error) {
    console.error('获取社团统计失败:', error)
    throw new Error('获取社团统计失败')
  }
}

// 获取趋势统计数据
async function getTrendStats(event, openid) {
  const { days = 30 } = event

  // 验证权限
  const user = await db.collection('users').doc(openid).get()
  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) {
    throw new Error('无权限查看趋势数据')
  }

  // 构建基础查询条件
  let baseCondition = {}
  
  // 普通管理员只能看自己社团的统计
  if (user.data.role === 'admin') {
    if (user.data.clubId) {
      baseCondition.clubId = user.data.clubId
    } else {
      throw new Error('管理员未分配社团')
    }
  }

  // 时间范围
  const endDate = new Date()
  const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000)
  baseCondition.createTime = db.command.gte(startDate).and(db.command.lte(endDate))

  try {
    const $ = db.command.aggregate

    // 按日期统计申请数量
    const dailyStats = await db.collection('applications')
      .aggregate()
      .match(baseCondition)
      .addFields({
        dateStr: $.dateToString({
          date: '$createTime',
          format: '%Y-%m-%d'
        })
      })
      .group({
        _id: '$dateStr',
        total: $.sum(1),
        pending: $.sum($.cond({ if: $.eq(['$status', 'pending']), then: 1, else: 0 })),
        approved: $.sum($.cond({ if: $.eq(['$status', 'approved']), then: 1, else: 0 })),
        rejected: $.sum($.cond({ if: $.eq(['$status', 'rejected']), then: 1, else: 0 })),
        members: $.sum($.cond({ if: $.eq(['$type', 'member']), then: 1, else: 0 })),
        officers: $.sum($.cond({ if: $.eq(['$type', 'officer']), then: 1, else: 0 }))
      })
      .sort({ _id: 1 })
      .end()

    // 填充缺失的日期
    const dateMap = {}
    dailyStats.list.forEach(item => {
      dateMap[item._id] = item
    })

    const result = []
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000)
      const dateStr = date.toISOString().split('T')[0]
      
      result.push({
        date: dateStr,
        ...(dateMap[dateStr] || {
          total: 0,
          pending: 0,
          approved: 0,
          rejected: 0,
          members: 0,
          officers: 0
        })
      })
    }

    return {
      success: true,
      data: result
    }
  } catch (error) {
    console.error('获取趋势统计失败:', error)
    throw new Error('获取趋势统计失败')
  }
}

// 导出数据
async function exportData(event, openid) {
  const { type, dateRange } = event

  // 验证权限
  const user = await db.collection('users').doc(openid).get()
  if (!user.data || (user.data.role !== 'admin' && user.data.role !== 'superAdmin')) {
    throw new Error('无权限导出数据')
  }

  // 构建查询条件
  let baseCondition = {}
  
  // 普通管理员只能导出自己社团的数据
  if (user.data.role === 'admin') {
    if (user.data.clubId) {
      baseCondition.clubId = user.data.clubId
    } else {
      throw new Error('管理员未分配社团')
    }
  }

  // 时间范围
  if (dateRange && dateRange.start && dateRange.end) {
    baseCondition.createTime = db.command.gte(new Date(dateRange.start)).and(db.command.lte(new Date(dateRange.end)))
  }

  try {
    let data = []
    
    if (type === 'applications') {
      // 导出申请数据
      const applications = await db.collection('applications')
        .where(baseCondition)
        .field({
          _openid: true,
          clubId: true,
          departmentId: true,
          type: true,
          status: true,
          lifeExperience: true,
          expectedGains: true,
          createTime: true,
          reviewTime: true,
          reviewNote: true
        })
        .orderBy('createTime', 'desc')
        .limit(1000) // 限制导出数量
        .get()
      
      data = applications.data
    } else if (type === 'clubs') {
      // 导出社团数据（仅超级管理员）
      if (user.data.role !== 'superAdmin') {
        throw new Error('无权限导出社团数据')
      }
      
      const clubs = await db.collection('clubs')
        .field({
          name: true,
          description: true,
          status: true,
          contactInfo: true,
          departments: true,
          createTime: true
        })
        .get()
      
      data = clubs.data
    }

    return {
      success: true,
      data: data,
      count: data.length
    }
  } catch (error) {
    console.error('导出数据失败:', error)
    throw new Error('导出数据失败')
  }
}

// 删除申请
async function deleteApplication(event, openid) {
  const { applicationId } = event
  
  if (!applicationId) {
    throw new Error('缺少申请ID参数')
  }
  
  try {
    // 获取申请信息
    const appResult = await db.collection('applications').doc(applicationId).get()
    if (!appResult.data) {
      throw new Error('申请不存在')
    }
    
    const application = appResult.data
    
    // 权限验证：获取用户信息
    const userResult = await db.collection('users').doc(openid).get()
    if (!userResult.data) {
      throw new Error('用户不存在')
    }
    
    const user = userResult.data
    const userRole = user.role || 'student'
    
    // 权限检查：只有管理员可以删除申请
    if (userRole === 'student') {
      throw new Error('无权限删除申请')
    }
    
    // 普通管理员只能删除自己社团的申请
    if (userRole === 'admin' && user.clubId !== application.clubId) {
      throw new Error('只能删除本社团的申请')
    }
    
    // 超级管理员可以删除任何申请，普通管理员只能删除自己社团的申请
    
    // 执行删除操作
    await db.collection('applications').doc(applicationId).remove()
    
    return { 
      success: true, 
      message: '申请删除成功',
      deletedApplicationId: applicationId
    }
    
  } catch (error) {
    console.error('删除申请失败:', error)
    throw new Error(error.message || '删除申请失败')
  }
}

// 修改分配的部门
async function changeDepartment(event, openid) {
  const { applicationId, newDepartmentId, reason } = event
  
  if (!applicationId) {
    throw new Error('缺少申请ID参数')
  }
  
  if (!newDepartmentId) {
    throw new Error('缺少新部门ID参数')
  }
  
  try {
    // 获取申请信息
    const appResult = await db.collection('applications').doc(applicationId).get()
    if (!appResult.data) {
      throw new Error('申请不存在')
    }
    
    const application = appResult.data
    
    // 只能修改已通过的申请
    if (application.status !== 'approved') {
      throw new Error('只能修改已通过的申请')
    }
    
    // 权限验证
    const userResult = await db.collection('users').doc(openid).get()
    if (!userResult.data) {
      throw new Error('用户不存在')
    }
    
    const user = userResult.data
    const userRole = user.role || 'student'
    
    // 只有管理员可以修改
    if (userRole === 'student') {
      throw new Error('无权限修改部门')
    }
    
    // 普通管理员只能修改自己社团的申请
    if (userRole === 'admin' && user.clubId !== application.clubId) {
      throw new Error('只能修改本社团的申请')
    }
    
    // 更新分配的部门
    const updateData = {
      assignedDepartmentId: newDepartmentId,
      updateTime: new Date()
    }
    
    // 如果有修改原因，记录下来
    if (reason) {
      updateData.departmentChangeReason = reason
      updateData.departmentChangeTime = new Date()
      updateData.departmentChangedBy = openid
    }
    
    await db.collection('applications').doc(applicationId).update({
      data: updateData
    })
    
    // 发送通知给学生
    await db.collection('messages').add({
      data: {
        fromOpenid: openid,
        toOpenid: application._openid,
        clubId: application.clubId,
        applicationId,
        type: 'department_change',
        title: '部门调整通知',
        content: `您在社团的部门分配已调整。${reason ? '调整原因：' + reason : ''}`,
        isRead: false,
        createTime: new Date()
      }
    })
    
    return { 
      success: true, 
      message: '部门修改成功'
    }
    
  } catch (error) {
    console.error('修改部门失败:', error)
    throw new Error(error.message || '修改部门失败')
  }
}

/**
 * ✅ 批量统计多个社团的成员数
 * 优化：使用聚合管道一次性统计所有社团，减少数据库调用
 * @param {Object} event - { clubIds: string[] }
 * @returns {Object} { success: true, data: { clubId: count, ... } }
 */
async function batchCountByClubs(event, openid) {
  try {
    const { clubIds } = event
    
    if (!clubIds || !Array.isArray(clubIds) || clubIds.length === 0) {
      return { success: true, data: {} }
    }
    
    const _ = db.command
    
    // 使用聚合管道批量统计
    const result = await db.collection('applications')
      .aggregate()
      .match({
        clubId: _.in(clubIds),
        status: _.in(['approved', 'interview'])
      })
      .group({
        _id: '$clubId',
        count: _.sum(1)
      })
      .end()
    
    // 转换为 { clubId: count } 格式
    const countMap = {}
    clubIds.forEach(id => {
      countMap[id] = 0 // 默认为0
    })
    
    result.list.forEach(item => {
      countMap[item._id] = item.count
    })
    
    return {
      success: true,
      data: countMap
    }
    
  } catch (error) {
    console.error('批量统计失败:', error)
    return { 
      success: false, 
      error: error.message,
      data: {}
    }
  }
}

/**
 * ✅ 获取申请总数（用于分页）
 * @param {Object} event - { status, type, clubId, departmentId, searchKeyword }
 * @returns {Object} { success: true, count: number }
 */
async function getApplicationsCount(event, openid) {
  try {
    const { status, type, clubId, departmentId, searchKeyword } = event
    
    // 构建查询条件
    const where = {}
    const _ = db.command
    
    if (status) where.status = status
    if (type) where.type = type
    if (clubId) where.clubId = clubId
    if (departmentId) {
      where[_.or([
        { primaryDepartmentId: departmentId },
        { secondaryDepartmentId: departmentId },
        { assignedDepartmentId: departmentId }
      ])] = true
    }
    
    // 搜索关键词
    if (searchKeyword && searchKeyword.trim()) {
      const keyword = searchKeyword.trim()
      where[_.or([
        { realName: db.RegExp({ regexp: keyword, options: 'i' }) },
        { phone: db.RegExp({ regexp: keyword, options: 'i' }) },
        { studentId: db.RegExp({ regexp: keyword, options: 'i' }) }
      ])] = true
    }
    
    const countResult = await db.collection('applications')
      .where(where)
      .count()
    
    return {
      success: true,
      count: countResult.total
    }
    
  } catch (error) {
    console.error('获取申请总数失败:', error)
    return {
      success: false,
      error: error.message,
      count: 0
    }
  }
} 