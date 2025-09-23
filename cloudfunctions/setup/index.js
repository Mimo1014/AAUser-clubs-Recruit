// cloudfunctions/setup/index.js
const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

/**
 * actions:
 * - getAdmins: 返回管理员与超级管理员的精简列表
 * - getSelf: 返回自己信息
 * - getSuperAdminCount: 返回系统内超管数量
 * - setRole: 自身设置角色（仅用于系统尚无超管时的首次初始化；若已有超管，则仅超管可再次设置自己）
 * - searchUsers: 超管按关键字搜索用户（nickName 包含或 openid 精确匹配）
 * - setUserRole: 超管设置指定用户角色
 */
exports.main = async (event, context) => {
  const { action, role, keyword = '', targetOpenid } = event || {}
  const { OPENID } = cloud.getWXContext()

  try {
    if (action === 'getAdmins') {
      const res = await db.collection('users')
        .where({ role: db.command.in(['admin', 'superAdmin']) })
        .field({ _id: true, openid: true, nickName: true, role: true, avatarUrl: true })
        .get()
      return { success: true, data: res.data || [] }
    }

    if (action === 'getSelf') {
      const self = await db.collection('users').doc(OPENID).get()
      return { success: true, data: self.data }
    }

    if (action === 'getSuperAdminCount') {
      const countRes = await db.collection('users').where({ role: 'superAdmin' }).count()
      return { success: true, data: { total: countRes.total || 0 } }
    }

    if (action === 'setRole') {
      if (!role || !['admin', 'superAdmin'].includes(role)) {
        return { success: false, error: '非法的角色参数' }
      }

      const superCountRes = await db.collection('users').where({ role: 'superAdmin' }).count()
      const superCount = superCountRes.total || 0

      if (role === 'superAdmin') {
        if (superCount > 0) {
          const self = await db.collection('users').doc(OPENID).get().catch(() => ({ data: null }))
          if (!self.data || self.data.role !== 'superAdmin') {
            return { success: false, error: '已有超级管理员，只有超级管理员可以再次设置' }
          }
        }
        await db.collection('users').doc(OPENID).update({ data: { role: 'superAdmin', updateTime: new Date() } })
        return { success: true, data: { role: 'superAdmin' } }
      }

      if (role === 'admin') {
        if (superCount > 0) {
          const self = await db.collection('users').doc(OPENID).get().catch(() => ({ data: null }))
          if (!self.data || !['admin', 'superAdmin'].includes(self.data.role)) {
            return { success: false, error: '权限不足' }
          }
        }
        await db.collection('users').doc(OPENID).update({ data: { role: 'admin', updateTime: new Date() } })
        return { success: true, data: { role: 'admin' } }
      }
    }

    if (action === 'searchUsers') {
      // 仅超管可搜索
      const self = await db.collection('users').doc(OPENID).get().catch(() => ({ data: null }))
      if (!self.data || self.data.role !== 'superAdmin') {
        return { success: false, error: '权限不足' }
      }
      const _ = db.command
      const conds = []
      if (keyword && keyword.trim()) {
        conds.push({ nickName: db.RegExp({ regexp: keyword, options: 'i' }) })
        conds.push({ _id: keyword }) // openid 精确
        conds.push({ openid: keyword })
      }
      const res = await db.collection('users')
        .where(conds.length ? _.or(conds) : {})
        .limit(20)
        .field({ _id: true, openid: true, nickName: true, role: true, avatarUrl: true, clubId: true, createTime: true })
        .get()
      return { success: true, data: res.data || [] }
    }

    if (action === 'searchUsersWithClubInfo') {
      // 仅超管可搜索
      const self = await db.collection('users').doc(OPENID).get().catch(() => ({ data: null }))
      if (!self.data || self.data.role !== 'superAdmin') {
        return { success: false, error: '权限不足' }
      }
      const _ = db.command
      const conds = []
      if (keyword && keyword.trim()) {
        conds.push({ nickName: db.RegExp({ regexp: keyword, options: 'i' }) })
        conds.push({ _id: keyword }) // openid 精确
        conds.push({ openid: keyword })
      }
      const userRes = await db.collection('users')
        .where(conds.length ? _.or(conds) : {})
        .limit(20)
        .field({ _id: true, openid: true, nickName: true, role: true, avatarUrl: true, clubId: true, createTime: true, departmentId: true })
        .get()

      // 获取社团信息
      const users = userRes.data || []
      const clubIds = users.filter(user => user.clubId).map(user => user.clubId)
      let clubMap = {}
      
      if (clubIds.length > 0) {
        const clubRes = await db.collection('clubs')
          .where({ _id: _.in(clubIds) })
          .field({ _id: true, name: true })
          .get()
        clubRes.data.forEach(club => { clubMap[club._id] = club.name })
      }

      const usersWithClubInfo = users.map(user => ({ ...user, clubName: user.clubId ? clubMap[user.clubId] : null }))
      return { success: true, data: usersWithClubInfo }
    }

    if (action === 'setUserRole') {
      // 仅超管可设置他人角色
      if (!targetOpenid || !role || !['student', 'admin', 'superAdmin'].includes(role)) {
        return { success: false, error: '参数错误' }
      }
      const self = await db.collection('users').doc(OPENID).get().catch(() => ({ data: null }))
      if (!self.data || self.data.role !== 'superAdmin') {
        return { success: false, error: '权限不足' }
      }
      const updateData = { role, updateTime: new Date() }
      if (role === 'student') { updateData.clubId = null }
      await db.collection('users').doc(targetOpenid).update({ data: updateData })
      return { success: true, data: { openid: targetOpenid, role } }
    }

    if (action === 'assignClubToAdmin') {
      const { targetOpenid, clubId } = event
      if (!targetOpenid) return { success: false, error: '缺少用户ID参数' }
      const self = await db.collection('users').doc(OPENID).get().catch(() => ({ data: null }))
      if (!self.data || self.data.role !== 'superAdmin') return { success: false, error: '权限不足' }

      const targetUser = await db.collection('users').doc(targetOpenid).get().catch(() => ({ data: null }))
      if (!targetUser.data) return { success: false, error: '用户不存在' }
      if (targetUser.data.role !== 'admin') return { success: false, error: '只能为社团管理员分配社团' }

      if (clubId) {
        const club = await db.collection('clubs').doc(clubId).get().catch(() => ({ data: null }))
        if (!club.data) return { success: false, error: '社团不存在' }
      }

      await db.collection('users').doc(targetOpenid).update({ data: { clubId: clubId || null, updateTime: new Date() } })
      return { success: true, data: { openid: targetOpenid, clubId: clubId || null } }
    }

    if (action === 'assignDepartmentToAdmin') {
      const { targetOpenid, departmentName } = event
      if (!targetOpenid || !departmentName) return { success: false, error: '缺少参数' }
      const self = await db.collection('users').doc(OPENID).get().catch(() => ({ data: null }))
      if (!self.data || self.data.role !== 'superAdmin') return { success: false, error: '权限不足' }

      const targetUser = await db.collection('users').doc(targetOpenid).get().catch(() => ({ data: null }))
      if (!targetUser.data) return { success: false, error: '用户不存在' }
      if (targetUser.data.role !== 'admin') return { success: false, error: '仅能为管理员设置部门' }
      if (!targetUser.data.clubId) return { success: false, error: '请先为管理员分配社团' }

      // 按名称保存 departmentId 字段（即名称字符串）
      await db.collection('users').doc(targetOpenid).update({ data: { departmentId: departmentName, updateTime: new Date() } })
      return { success: true }
    }

    return { success: false, error: '未知操作' }
  } catch (err) {
    console.error('setup 云函数失败:', err)
    return { success: false, error: err.message || '操作失败' }
  }
} 