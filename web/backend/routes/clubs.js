const express = require('express');
const router = express.Router();
const { Club, User, Application } = require('../models');
const { authMiddleware, requireAdmin } = require('../middleware/auth');
const { Op } = require('sequelize');

// 获取社团列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, keyword, status = 'active' } = req.query;
    const offset = (page - 1) * limit;

    const where = { status };
    if (keyword) {
      where.name = { [Op.like]: `%${keyword}%` };
    }

    const { count, rows } = await Club.findAndCountAll({
      where,
      include: [{
        model: User,
        as: 'admin',
        attributes: ['id', 'username', 'realName']
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createTime', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        clubs: rows,
        total: count,
        page: parseInt(page),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('获取社团列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取社团列表失败'
    });
  }
});

// 获取社团详情
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const club = await Club.findByPk(id, {
      include: [{
        model: User,
        as: 'admin',
        attributes: ['id', 'username', 'realName', 'phone', 'email']
      }]
    });

    if (!club) {
      return res.status(404).json({
        success: false,
        message: '社团不存在'
      });
    }

    // 获取申请统计
    const applicationStats = await Application.findAll({
      where: { clubId: id },
      attributes: [
        'type',
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count']
      ],
      group: ['type', 'status'],
      raw: true
    });

    res.json({
      success: true,
      data: {
        ...club.toJSON(),
        applicationStats
      }
    });
  } catch (error) {
    console.error('获取社团详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取社团详情失败'
    });
  }
});

// 创建社团（管理员及以上）
router.post('/', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { name, description, logo, bannerImage, contactInfo, departments } = req.body;

    // 超级管理员可以指定管理员，普通管理员只能创建自己管理的社团
    let adminUserId = req.body.adminUserId;
    if (req.user.role === 'admin') {
      adminUserId = req.user.id;
    }

    const club = await Club.create({
      name,
      description,
      logo,
      bannerImage,
      contactInfo,
      adminUserId,
      departments: departments || [],
      status: 'active'
    });

    res.status(201).json({
      success: true,
      message: '社团创建成功',
      data: club
    });
  } catch (error) {
    console.error('创建社团失败:', error);
    res.status(500).json({
      success: false,
      message: '创建社团失败'
    });
  }
});

// 更新社团信息
router.put('/:id', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, logo, bannerImage, contactInfo, departments, status } = req.body;

    const club = await Club.findByPk(id);
    if (!club) {
      return res.status(404).json({
        success: false,
        message: '社团不存在'
      });
    }

    // 普通管理员只能修改自己管理的社团
    if (req.user.role === 'admin' && club.adminUserId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: '无权操作此社团'
      });
    }

    await club.update({
      name,
      description,
      logo,
      bannerImage,
      contactInfo,
      departments,
      status
    });

    res.json({
      success: true,
      message: '社团信息更新成功',
      data: club
    });
  } catch (error) {
    console.error('更新社团信息失败:', error);
    res.status(500).json({
      success: false,
      message: '更新社团信息失败'
    });
  }
});

// 删除社团（仅超级管理员）
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'superAdmin') {
      return res.status(403).json({
        success: false,
        message: '需要超级管理员权限'
      });
    }

    const { id } = req.params;
    const club = await Club.findByPk(id);
    
    if (!club) {
      return res.status(404).json({
        success: false,
        message: '社团不存在'
      });
    }

    await club.destroy();

    res.json({
      success: true,
      message: '社团删除成功'
    });
  } catch (error) {
    console.error('删除社团失败:', error);
    res.status(500).json({
      success: false,
      message: '删除社团失败'
    });
  }
});

module.exports = router;





