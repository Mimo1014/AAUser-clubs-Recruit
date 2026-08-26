const express = require('express');
const router = express.Router();
const { Application, Club, User, Message } = require('../models');
const { authMiddleware, requireAdmin } = require('../middleware/auth');
const { Op } = require('sequelize');

// 学生提交申请
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      clubId,
      departmentId,
      departmentName,
      type,
      personalPhoto,
      lifeExperience,
      expectedGain,
      selfIntroduction,
      specialSkills
    } = req.body;

    // 检查是否已申请过该社团
    const existingApp = await Application.findOne({
      where: {
        userId: req.user.id,
        clubId,
        status: { [Op.in]: ['pending', 'approved', 'interview'] }
      }
    });

    if (existingApp) {
      return res.status(400).json({
        success: false,
        message: '您已申请过该社团，请勿重复申请'
      });
    }

    // 创建申请
    const application = await Application.create({
      userId: req.user.id,
      clubId,
      departmentId,
      departmentName,
      type,
      personalPhoto,
      lifeExperience,
      expectedGain,
      selfIntroduction,
      specialSkills,
      status: type === 'member' ? 'approved' : 'pending' // 社员自动通过，干事需审核
    });

    // 如果是社员申请，自动通过并发送消息
    if (type === 'member') {
      await Message.create({
        toUserId: req.user.id,
        clubId,
        applicationId: application.id,
        type: 'approval',
        title: '申请已通过',
        content: `恭喜！您的社员申请已自动通过。`,
        isRead: false
      });
    }

    res.status(201).json({
      success: true,
      message: type === 'member' ? '申请已自动通过' : '申请提交成功，请等待审核',
      data: application
    });
  } catch (error) {
    console.error('提交申请失败:', error);
    res.status(500).json({
      success: false,
      message: '提交申请失败'
    });
  }
});

// 获取我的申请列表
router.get('/my', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const { count, rows } = await Application.findAndCountAll({
      where: { userId: req.user.id },
      include: [{
        model: Club,
        as: 'club',
        attributes: ['id', 'name', 'logo']
      }],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createTime', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        applications: rows,
        total: count,
        page: parseInt(page),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('获取申请列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取申请列表失败'
    });
  }
});

// 管理员获取申请列表
router.get('/manage', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, type, clubId } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (status) where.status = status;
    if (type) where.type = type;
    
    // 普通管理员只能看自己社团的申请
    if (req.user.role === 'admin') {
      where.clubId = req.user.clubId;
    } else if (clubId) {
      where.clubId = clubId;
    }

    const { count, rows } = await Application.findAndCountAll({
      where,
      include: [
        {
          model: Club,
          as: 'club',
          attributes: ['id', 'name', 'logo']
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'realName', 'studentId', 'phone', 'email', 'major', 'grade']
        }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createTime', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        applications: rows,
        total: count,
        page: parseInt(page),
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('获取申请列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取申请列表失败'
    });
  }
});

// 获取申请详情
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const application = await Application.findByPk(id, {
      include: [
        {
          model: Club,
          as: 'club',
          attributes: ['id', 'name', 'logo', 'contactInfo']
        },
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'realName', 'studentId', 'phone', 'email', 'major', 'grade']
        }
      ]
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: '申请不存在'
      });
    }

    // 权限检查
    const isOwner = application.userId === req.user.id;
    const isClubAdmin = req.user.role === 'admin' && req.user.clubId === application.clubId;
    const isSuperAdmin = req.user.role === 'superAdmin';

    if (!isOwner && !isClubAdmin && !isSuperAdmin) {
      return res.status(403).json({
        success: false,
        message: '无权查看此申请'
      });
    }

    res.json({
      success: true,
      data: application
    });
  } catch (error) {
    console.error('获取申请详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取申请详情失败'
    });
  }
});

// 审核申请
router.put('/:id/review', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reviewNote } = req.body;

    const application = await Application.findByPk(id, {
      include: [{ model: Club, as: 'club' }]
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: '申请不存在'
      });
    }

    // 权限检查
    if (req.user.role === 'admin' && req.user.clubId !== application.clubId) {
      return res.status(403).json({
        success: false,
        message: '无权操作此申请'
      });
    }

    // 更新申请状态
    await application.update({
      status,
      reviewerId: req.user.id,
      reviewTime: new Date(),
      reviewNote
    });

    // 发送通知消息
    let messageTitle = '';
    let messageContent = '';
    
    if (status === 'approved') {
      messageTitle = '申请已通过';
      messageContent = `恭喜！您的${application.type === 'member' ? '社员' : '干事'}申请已通过。`;
    } else if (status === 'rejected') {
      messageTitle = '申请未通过';
      messageContent = `很遗憾，您的申请未通过。${reviewNote ? '原因：' + reviewNote : ''}`;
    }

    if (messageTitle) {
      await Message.create({
        fromUserId: req.user.id,
        toUserId: application.userId,
        clubId: application.clubId,
        applicationId: application.id,
        type: 'approval',
        title: messageTitle,
        content: messageContent,
        isRead: false
      });
    }

    res.json({
      success: true,
      message: '审核完成',
      data: application
    });
  } catch (error) {
    console.error('审核申请失败:', error);
    res.status(500).json({
      success: false,
      message: '审核申请失败'
    });
  }
});

// 发送面试通知
router.put('/:id/interview', authMiddleware, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { interviewTime, interviewLocation, interviewNote } = req.body;

    const application = await Application.findByPk(id);
    if (!application) {
      return res.status(404).json({
        success: false,
        message: '申请不存在'
      });
    }

    // 权限检查
    if (req.user.role === 'admin' && req.user.clubId !== application.clubId) {
      return res.status(403).json({
        success: false,
        message: '无权操作此申请'
      });
    }

    // 更新面试信息
    await application.update({
      status: 'interview',
      interviewTime,
      interviewLocation,
      interviewNote
    });

    // 发送面试通知
    await Message.create({
      fromUserId: req.user.id,
      toUserId: application.userId,
      clubId: application.clubId,
      applicationId: application.id,
      type: 'interview',
      title: '面试通知',
      content: `面试时间：${new Date(interviewTime).toLocaleString()}\n面试地点：${interviewLocation}\n${interviewNote ? '备注：' + interviewNote : ''}`,
      isRead: false
    });

    res.json({
      success: true,
      message: '面试通知已发送',
      data: application
    });
  } catch (error) {
    console.error('发送面试通知失败:', error);
    res.status(500).json({
      success: false,
      message: '发送面试通知失败'
    });
  }
});

module.exports = router;





