import request from '@/utils/request'

// 管理员登录
export function login(data) {
  return request({
    url: '/auth/login',
    method: 'POST',
    data
  })
}

// 获取当前管理员信息
export function getCurrentAdmin() {
  return request({
    url: '/auth/current'
  })
}

// 修改密码
export function changePassword(data) {
  return request({
    url: '/auth/change-password',
    method: 'POST',
    data
  })
}

// 退出登录
export function logout() {
  return request({
    url: '/auth/logout',
    method: 'POST'
  })
}


