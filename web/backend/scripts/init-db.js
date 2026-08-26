const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');
const { User, Club, Application, Message } = require('../models');

async function initDatabase() {
  try {
    console.log('🔄 开始初始化数据库...\n');

    // 同步数据库模型（创建表）
    console.log('📝 创建数据库表...');
    await sequelize.sync({ force: true }); // 注意：force: true 会删除已有表
    console.log('✅ 数据库表创建成功\n');

    // 创建超级管理员
    console.log('👤 创建超级管理员账号...');
    const adminPassword = await bcrypt.hash('admin123', 10);
    const superAdmin = await User.create({
      username: 'admin',
      password: adminPassword,
      role: 'superAdmin',
      realName: '系统管理员',
      email: 'admin@example.com',
      status: 'active'
    });
    console.log('✅ 超级管理员创建成功');
    console.log('   用户名: admin');
    console.log('   密码: admin123\n');

    // 创建测试学生账号
    console.log('👥 创建测试学生账号...');
    const studentPassword = await bcrypt.hash('123456', 10);
    const student = await User.create({
      username: 'student01',
      password: studentPassword,
      role: 'student',
      realName: '张三',
      studentId: '2024001',
      phone: '13800138000',
      email: 'student01@example.com',
      major: '计算机科学与技术',
      grade: '2024级',
      status: 'active'
    });
    console.log('✅ 测试学生账号创建成功');
    console.log('   用户名: student01');
    console.log('   密码: 123456\n');

    // 创建测试社团
    console.log('🎭 创建测试社团...');
    const club1 = await Club.create({
      name: '计算机协会',
      description: '计算机协会致力于培养学生的编程能力和创新思维，组织各类技术讲座、编程竞赛和项目实践活动。',
      contactInfo: 'QQ群: 123456789',
      adminUserId: superAdmin.id,
      departments: [
        {
          id: 'dept1',
          name: '技术部',
          description: '负责技术开发和维护',
          maxMembers: 50,
          maxOfficers: 10
        },
        {
          id: 'dept2',
          name: '宣传部',
          description: '负责社团宣传和活动推广',
          maxMembers: 30,
          maxOfficers: 5
        }
      ],
      status: 'active'
    });

    const club2 = await Club.create({
      name: '篮球社',
      description: '篮球社为篮球爱好者提供一个交流和锻炼的平台，定期组织训练和比赛活动。',
      contactInfo: '联系人: 李教练 13900139000',
      adminUserId: superAdmin.id,
      departments: [
        {
          id: 'dept1',
          name: '训练组',
          description: '日常训练和技能提升',
          maxMembers: 40,
          maxOfficers: 8
        },
        {
          id: 'dept2',
          name: '赛事组',
          description: '组织和参加各类比赛',
          maxMembers: 30,
          maxOfficers: 6
        }
      ],
      status: 'active'
    });

    const club3 = await Club.create({
      name: '摄影社',
      description: '摄影社汇聚摄影爱好者，通过外拍活动、作品展览和技术交流，提升摄影技能。',
      contactInfo: '微信: photography_club',
      adminUserId: superAdmin.id,
      departments: [
        {
          id: 'dept1',
          name: '外拍组',
          description: '组织外拍活动',
          maxMembers: 25,
          maxOfficers: 5
        },
        {
          id: 'dept2',
          name: '后期组',
          description: '照片后期处理和制作',
          maxMembers: 20,
          maxOfficers: 4
        }
      ],
      status: 'active'
    });

    console.log('✅ 测试社团创建成功');
    console.log(`   - ${club1.name}`);
    console.log(`   - ${club2.name}`);
    console.log(`   - ${club3.name}\n`);

    // 创建示例申请
    console.log('📋 创建示例申请...');
    await Application.create({
      userId: student.id,
      clubId: club1.id,
      departmentId: 'dept1',
      departmentName: '技术部',
      type: 'officer',
      selfIntroduction: '我是一名热爱编程的学生，熟悉多种编程语言。',
      specialSkills: 'Python, JavaScript, Java',
      expectedGain: '希望能够提升技术能力，结识更多志同道合的朋友。',
      status: 'pending'
    });

    console.log('✅ 示例申请创建成功\n');

    console.log('🎉 数据库初始化完成！\n');
    console.log('='.repeat(50));
    console.log('系统账号信息：');
    console.log('='.repeat(50));
    console.log('超级管理员:');
    console.log('  用户名: admin');
    console.log('  密码: admin123');
    console.log('');
    console.log('测试学生:');
    console.log('  用户名: student01');
    console.log('  密码: 123456');
    console.log('='.repeat(50));

    process.exit(0);
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
    process.exit(1);
  }
}

// 执行初始化
initDatabase();





