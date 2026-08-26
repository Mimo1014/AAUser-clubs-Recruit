import request from '@/utils/request'

// 获取社团列表
export function getClubList(params) {
  return request({
    url: '/clubs',
    method: 'get',
    params
  })
}

// 获取社团详情
export function getClubDetail(id) {
  return request({
    url: `/clubs/${id}`,
    method: 'get'
  })
}

// 创建社团
export function createClub(data) {
  return request({
    url: '/clubs',
    method: 'post',
    data
  })
}

// 更新社团
export function updateClub(id, data) {
  return request({
    url: `/clubs/${id}`,
    method: 'put',
    data
  })
}

// 删除社团
export function deleteClub(id) {
  return request({
    url: `/clubs/${id}`,
    method: 'delete'
  })
}





