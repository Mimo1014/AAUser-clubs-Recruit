import request from '@/utils/request'

// 获取用户列表
export function getUsers(params) {
  return request({
    url: '/users',
    data: params
  })
}

// 获取用户详情
export function getUserDetail(id) {
  return request({
    url: `/users/${id}`
  })
}

// 更新用户角色
export function updateUserRole(id, role) {
  return request({
    url: `/users/${id}/role`,
    method: 'PUT',
    data: { role }
  })
}

// 禁用/启用用户
export function updateUserStatus(id, status) {
  return request({
    url: `/users/${id}/status`,
    method: 'PUT',
    data: { status }
  })
}

// 重置用户密码
export function resetPassword(id) {
  return request({
    url: `/users/${id}/reset-password`,
    method: 'POST'
  })
}



