import { post, get } from '@/utils/request'

/**
 * 用户登录
 */
export function login(data) {
  return post('/auth/login', data)
}

/**
 * 用户注册
 */
export function register(data) {
  return post('/auth/register', data)
}

/**
 * 获取当前用户信息
 */
export function getCurrentUser() {
  return get('/auth/me')
}

/**
 * 修改密码
 */
export function changePassword(data) {
  return post('/auth/change-password', data)
}





