// utils/constants.js
// 统一的常量配置

// 社团分类（不含"全部"）
const CLUB_CATEGORIES = [
  '文化艺术类',
  '创新创业类',
  '思想政治类',
  '体育运动类',
  '学术科技类',
  '志愿公益类'
]

// 带有"全部"的分类列表，适合用于筛选 UI
const CLUB_CATEGORIES_WITH_ALL = ['全部', ...CLUB_CATEGORIES]

module.exports = {
  CLUB_CATEGORIES,
  CLUB_CATEGORIES_WITH_ALL
} 