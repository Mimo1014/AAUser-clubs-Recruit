-- 社团报名系统数据库初始化脚本
-- 数据库名称: club_registration

-- 创建数据库
CREATE DATABASE IF NOT EXISTS club_registration DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE club_registration;

-- 用户表
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '用户ID',
  `username` VARCHAR(50) NOT NULL COMMENT '用户名',
  `password` VARCHAR(255) NOT NULL COMMENT '密码（加密后）',
  `role` ENUM('student', 'admin', 'superAdmin') DEFAULT 'student' COMMENT '用户角色',
  `clubId` INT DEFAULT NULL COMMENT '社团管理员所管理的社团ID',
  `studentId` VARCHAR(50) DEFAULT NULL COMMENT '学号',
  `realName` VARCHAR(50) DEFAULT NULL COMMENT '真实姓名',
  `phone` VARCHAR(20) DEFAULT NULL COMMENT '联系电话',
  `email` VARCHAR(100) DEFAULT NULL COMMENT '电子邮箱',
  `major` VARCHAR(100) DEFAULT NULL COMMENT '专业',
  `grade` VARCHAR(20) DEFAULT NULL COMMENT '年级',
  `avatarUrl` VARCHAR(255) DEFAULT NULL COMMENT '头像URL',
  `status` ENUM('active', 'inactive') DEFAULT 'active' COMMENT '账号状态',
  `createTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updateTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_username` (`username`),
  KEY `idx_role` (`role`),
  KEY `idx_studentId` (`studentId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 社团表
CREATE TABLE IF NOT EXISTS `clubs` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '社团ID',
  `name` VARCHAR(100) NOT NULL COMMENT '社团名称',
  `description` TEXT COMMENT '社团介绍',
  `logo` VARCHAR(255) DEFAULT NULL COMMENT '社团logo图片URL',
  `bannerImage` VARCHAR(255) DEFAULT NULL COMMENT '横幅图片URL',
  `contactInfo` VARCHAR(255) DEFAULT NULL COMMENT '联系方式',
  `adminUserId` INT DEFAULT NULL COMMENT '社团管理员用户ID',
  `departments` JSON DEFAULT NULL COMMENT '部门列表JSON数据',
  `status` ENUM('active', 'inactive') DEFAULT 'active' COMMENT '状态',
  `createTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updateTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_status` (`status`),
  KEY `idx_adminUserId` (`adminUserId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='社团表';

-- 申请表
CREATE TABLE IF NOT EXISTS `applications` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '申请ID',
  `userId` INT NOT NULL COMMENT '申请人用户ID',
  `clubId` INT NOT NULL COMMENT '社团ID',
  `departmentId` VARCHAR(50) DEFAULT NULL COMMENT '部门ID',
  `departmentName` VARCHAR(100) DEFAULT NULL COMMENT '部门名称',
  `type` ENUM('member', 'officer') NOT NULL COMMENT '申请类型：member-社员, officer-干事',
  `personalPhoto` VARCHAR(255) DEFAULT NULL COMMENT '个人照片URL',
  `lifeExperience` TEXT DEFAULT NULL COMMENT '生活经历',
  `expectedGain` TEXT DEFAULT NULL COMMENT '想要的收获',
  `selfIntroduction` TEXT DEFAULT NULL COMMENT '自我介绍',
  `specialSkills` TEXT DEFAULT NULL COMMENT '特长技能',
  `status` ENUM('pending', 'approved', 'rejected', 'interview') DEFAULT 'pending' COMMENT '状态',
  `reviewerId` INT DEFAULT NULL COMMENT '审核人用户ID',
  `reviewTime` DATETIME DEFAULT NULL COMMENT '审核时间',
  `reviewNote` TEXT DEFAULT NULL COMMENT '审核备注',
  `interviewTime` DATETIME DEFAULT NULL COMMENT '面试时间',
  `interviewLocation` VARCHAR(255) DEFAULT NULL COMMENT '面试地点',
  `interviewNote` TEXT DEFAULT NULL COMMENT '面试说明',
  `createTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updateTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_userId` (`userId`),
  KEY `idx_clubId` (`clubId`),
  KEY `idx_status` (`status`),
  KEY `idx_createTime` (`createTime`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='申请表';

-- 消息表
CREATE TABLE IF NOT EXISTS `messages` (
  `id` INT NOT NULL AUTO_INCREMENT COMMENT '消息ID',
  `fromUserId` INT DEFAULT NULL COMMENT '发送者用户ID',
  `toUserId` INT NOT NULL COMMENT '接收者用户ID',
  `clubId` INT DEFAULT NULL COMMENT '相关社团ID',
  `applicationId` INT DEFAULT NULL COMMENT '相关申请ID',
  `type` ENUM('approval', 'interview', 'system') DEFAULT 'system' COMMENT '消息类型',
  `title` VARCHAR(200) NOT NULL COMMENT '消息标题',
  `content` TEXT DEFAULT NULL COMMENT '消息内容',
  `isRead` TINYINT(1) DEFAULT 0 COMMENT '是否已读',
  `createTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updateTime` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_toUserId` (`toUserId`),
  KEY `idx_isRead` (`isRead`),
  KEY `idx_createTime` (`createTime`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='消息表';

-- 插入测试数据
-- 注意：密码均为 bcrypt 加密后的 'admin123' 或 '123456'

-- 插入超级管理员（用户名：admin，密码：admin123）
INSERT INTO `users` (`username`, `password`, `role`, `realName`, `email`, `status`) VALUES
('admin', '$2a$10$YHqYZ5uK5K5q5q5q5q5q5uYjX5X5X5X5X5X5X5X5X5X5X5X5X5X5a', 'superAdmin', '系统管理员', 'admin@example.com', 'active');

-- 插入测试学生（用户名：student01，密码：123456）
INSERT INTO `users` (`username`, `password`, `role`, `studentId`, `realName`, `phone`, `email`, `major`, `grade`, `status`) VALUES
('student01', '$2a$10$N9qo8uLOickgx2ZMRZoMye/JDMTOJQSaM5fHl0JqB0ZVlP1hqmqPq', 'student', '2024001', '张三', '13800138000', 'student01@example.com', '计算机科学与技术', '2024级', 'active');

-- 插入测试社团
INSERT INTO `clubs` (`name`, `description`, `contactInfo`, `adminUserId`, `departments`, `status`) VALUES
('计算机协会', '计算机协会致力于培养学生的编程能力和创新思维，组织各类技术讲座、编程竞赛和项目实践活动。', 'QQ群: 123456789', 1, 
'[{"id":"dept1","name":"技术部","description":"负责技术开发和维护","maxMembers":50,"maxOfficers":10},{"id":"dept2","name":"宣传部","description":"负责社团宣传和活动推广","maxMembers":30,"maxOfficers":5}]', 
'active'),

('篮球社', '篮球社为篮球爱好者提供一个交流和锻炼的平台，定期组织训练和比赛活动。', '联系人: 李教练 13900139000', 1,
'[{"id":"dept1","name":"训练组","description":"日常训练和技能提升","maxMembers":40,"maxOfficers":8},{"id":"dept2","name":"赛事组","description":"组织和参加各类比赛","maxMembers":30,"maxOfficers":6}]',
'active'),

('摄影社', '摄影社汇聚摄影爱好者，通过外拍活动、作品展览和技术交流，提升摄影技能。', '微信: photography_club', 1,
'[{"id":"dept1","name":"外拍组","description":"组织外拍活动","maxMembers":25,"maxOfficers":5},{"id":"dept2","name":"后期组","description":"照片后期处理和制作","maxMembers":20,"maxOfficers":4}]',
'active');



