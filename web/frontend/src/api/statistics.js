import request from '@/utils/request'

// 获取社团统计数据
export function getClubStatistics(clubId) {
  return request({
    url: `/statistics/club/${clubId}`,
    method: 'get'
  })
}

// 获取系统统计数据（仅超级管理员）
export function getSystemStatistics() {
  return request({
    url: '/statistics/system',
    method: 'get'
  })
}





