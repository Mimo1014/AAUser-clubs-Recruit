import { get, put, del } from '@/utils/request'

/**
 * 获取消息列表
 */
export function getMessageList(params) {
  return get('/messages', params)
}

/**
 * 获取未读消息数量
 */
export function getUnreadCount() {
  return get('/messages/unread-count')
}

/**
 * 标记消息为已读
 */
export function markAsRead(id) {
  return put(`/messages/${id}/read`)
}

/**
 * 标记所有消息为已读
 */
export function markAllAsRead() {
  return put('/messages/read-all')
}

/**
 * 删除消息
 */
export function deleteMessage(id) {
  return del(`/messages/${id}`)
}





