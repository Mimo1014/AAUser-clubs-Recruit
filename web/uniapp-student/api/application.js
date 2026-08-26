import { post, get } from '@/utils/request'

/**
 * 提交申请
 */
export function submitApplication(data) {
  return post('/applications', data)
}

/**
 * 获取我的申请列表
 */
export function getMyApplications(params) {
  return get('/applications/my', params)
}

/**
 * 获取申请详情
 */
export function getApplicationDetail(id) {
  return get(`/applications/${id}`)
}





