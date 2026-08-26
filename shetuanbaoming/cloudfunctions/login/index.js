// cloudfunctions/login/index.js
const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const { userInfo = {} } = event || {}
  const openid = wxContext.OPENID

  try {
    console.log('用户登录请求:', { openid, userInfo })

    // 1) 优先按 _id（=openid）获取
    let userDocById = null
    try {
      const byId = await db.collection('users').doc(openid).get()
      userDocById = byId.data || null
      if (userDocById && userInfo) {
        // 仅在数据库缺少昵称/头像时，才用微信资料补齐；避免覆盖用户在系统内自定义过的资料
        const merged = {
          nickName: userDocById.nickName || userInfo.nickName || '',
          avatarUrl: userDocById.avatarUrl || userInfo.avatarUrl || ''
        }
        if (merged.nickName !== userDocById.nickName || merged.avatarUrl !== userDocById.avatarUrl) {
          await db.collection('users').doc(openid).update({ data: { ...merged, updateTime: now } })
          userDocById = { ...userDocById, ...merged, updateTime: now }
        }
      }
    } catch (e) {
      // not found
    }

    // 2) 兼容旧数据：按字段 openid 再查一次
    let userDocByField = null
    if (!userDocById) {
      const byField = await db.collection('users').where({ openid }).limit(1).get()
      userDocByField = byField.data && byField.data[0] ? byField.data[0] : null
      if (userDocByField) {
        // 迁移前也同步一下头像昵称
        userDocByField.nickName = userInfo.nickName || userDocByField.nickName || ''
        userDocByField.avatarUrl = userInfo.avatarUrl || userDocByField.avatarUrl || ''
      }
    }

    // 组装最新资料
    const now = new Date()
    const patch = {
      openid,
      // 保持用户在系统内自定义过的昵称/头像优先
      nickName: (userDocById?.nickName) || userInfo.nickName || '',
      avatarUrl: (userDocById?.avatarUrl) || userInfo.avatarUrl || '',
      gender: userInfo.gender || (userDocById?.gender) || 0,
      country: userInfo.country || (userDocById?.country) || '',
      province: userInfo.province || (userDocById?.province) || '',
      city: userInfo.city || (userDocById?.city) || '',
      language: userInfo.language || (userDocById?.language) || 'zh_CN',
      updateTime: now,
    }

    // 3) 分支处理
    if (userDocById) {
      // 已存在 id=openid 的文档，直接更新
      await db.collection('users').doc(openid).update({ data: patch })
      return {
        success: true,
        data: {
          openid,
          userInfo: { ...userDocById, ...patch, role: userDocById.role || 'student', clubId: userDocById.clubId || null },
          isNewUser: false
        }
      }
    }

    if (userDocByField) {
      // 迁移旧文档到以 _id 为 openid 的规范结构，且优先保留旧文档里的昵称/头像
      const migrateData = {
        role: userDocByField.role || 'student',
        clubId: userDocByField.clubId || null,
        createTime: userDocByField.createTime || now,
        _id: openid,
        openid,
        nickName: userDocByField.nickName || patch.nickName || '',
        avatarUrl: userDocByField.avatarUrl || patch.avatarUrl || '',
        gender: patch.gender,
        country: patch.country,
        province: patch.province,
        city: patch.city,
        language: patch.language,
        updateTime: now
      }
      // 写入新 id 文档
      await db.collection('users').add({ data: migrateData })
      return {
        success: true,
        data: { openid, userInfo: migrateData, isNewUser: false }
      }
    }

    // 新用户：创建 id=openid 文档（若缺少昵称则落默认为空字符串，后续可在资料页完善，不强制写“微信用户”）
    //比赛结束后把role，改为student（对应的时间段角色删除）superAdmin
    const newUser = {
      _id: openid,
      role: 'student',
      clubId: null,
      createTime: now,
      ...patch,
      nickName: patch.nickName || '',
      avatarUrl: patch.avatarUrl || ''
    }
    await db.collection('users').add({ data: newUser })
    return {
      success: true,
      data: { openid, userInfo: newUser, isNewUser: true }
    }

  } catch (error) {
    console.error('登录处理失败:', error)
    return {
      success: false,
      error: error.message || '登录失败'
    }
  }
} 