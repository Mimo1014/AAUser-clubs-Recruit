import request from '@/utils/request'

// 提交申请
export function submitApplication(data) {
  return request({
    url: '/applications',
    method: 'post',
    data
  })
}

// 获取我的申请列表
export function getMyApplications(params) {
  return request({
    url: '/applications/my',
    method: 'get',
    params
  })
}

// 获取管理的申请列表
export function getManagedApplications(params) {
  return request({
    url: '/applications/manage',
    method: 'get',
    params
  })
}

// 获取申请详情
export function getApplicationDetail(id) {
  return request({
    url: `/applications/${id}`,
    method: 'get'
  })
}

// 审核申请
export function reviewApplication(id, data) {
  return request({
    url: `/applications/${id}/review`,
    method: 'put',
    data
  })
}

// 发送面试通知
export function sendInterviewNotice(id, data) {
  return request({
    url: `/applications/${id}/interview`,
    method: 'put',
    data
  })
}





