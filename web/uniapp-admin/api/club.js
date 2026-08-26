import request from '@/utils/request'

// 获取社团列表
export function getClubs(params) {
  return request({
    url: '/clubs',
    data: params
  })
}

// 获取社团详情
export function getClubDetail(id) {
  return request({
    url: `/clubs/${id}`
  })
}

// 创建社团
export function createClub(data) {
  return request({
    url: '/clubs',
    method: 'POST',
    data
  })
}

// 更新社团
export function updateClub(id, data) {
  return request({
    url: `/clubs/${id}`,
    method: 'PUT',
    data
  })
}

// 删除社团
export function deleteClub(id) {
  return request({
    url: `/clubs/${id}`,
    method: 'DELETE'
  })
}

// 更新社团状态
export function updateClubStatus(id, status) {
  return request({
    url: `/clubs/${id}/status`,
    method: 'PUT',
    data: { status }
  })
}



