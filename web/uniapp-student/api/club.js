import { get } from '@/utils/request'

/**
 * 获取社团列表
 */
export function getClubList(params) {
  return get('/clubs', params)
}

/**
 * 获取社团详情
 */
export function getClubDetail(id) {
  return get(`/clubs/${id}`)
}





