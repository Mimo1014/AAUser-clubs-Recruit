import request from '@/utils/request'

// 获取概览数据
export function getOverview() {
  return request({
    url: '/statistics/overview'
  })
}

// 获取申请统计
export function getApplicationStats(params) {
  return request({
    url: '/statistics/applications',
    data: params
  })
}

// 获取社团统计
export function getClubStats() {
  return request({
    url: '/statistics/clubs'
  })
}

// 获取部门统计
export function getDepartmentStats(clubId) {
  return request({
    url: `/statistics/departments/${clubId}`
  })
}

// 获取趋势数据
export function getTrendData(params) {
  return request({
    url: '/statistics/trend',
    data: params
  })
}



