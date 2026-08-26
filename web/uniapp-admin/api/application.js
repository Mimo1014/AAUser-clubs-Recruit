import request from '@/utils/request'

// 获取申请列表
export function getApplications(params) {
  return request({
    url: '/applications',
    method: 'GET',
    data: params
  })
}

// 获取申请详情
export function getApplicationDetail(id) {
  return request({
    url: `/applications/${id}`
  })
}

// 审核申请
export function reviewApplication(id, data) {
  return request({
    url: `/applications/${id}/review`,
    method: 'PUT',
    data
  })
}

// 批量审核
export function batchReview(data) {
  return request({
    url: '/applications/batch-review',
    method: 'POST',
    data
  })
}

// 发送面试通知
export function sendInterviewNotice(id, data) {
  return request({
    url: `/applications/${id}/interview`,
    method: 'POST',
    data
  })
}

// 导出申请数据
export function exportApplications(params) {
  return request({
    url: '/applications/export',
    data: params
  })
}


