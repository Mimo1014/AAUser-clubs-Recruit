import request from '@/utils/request'

// 更新用户信息
export function updateUserInfo(data) {
  return request({
    url: '/users/profile',
    method: 'put',
    data
  })
}

// 获取用户列表（仅超级管理员）
export function getUserList(params) {
  return request({
    url: '/users',
    method: 'get',
    params
  })
}

// 设置用户角色（仅超级管理员）
export function setUserRole(id, data) {
  return request({
    url: `/users/${id}/role`,
    method: 'put',
    data
  })
}





