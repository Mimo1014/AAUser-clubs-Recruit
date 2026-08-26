// init-data.js
// 初始化数据脚本，用于在云数据库中添加示例社团数据
// 在微信开发者工具的云开发控制台中运行此脚本

const sampleClubs = [
  {
    name: "计算机协会",
    description: "专注于计算机技术交流与学习，组织编程竞赛、技术讲座等活动。",
    logo: "cloud://your-env-id.xxxx/clubs/computer-club-logo.jpg",
    bannerImage: "cloud://your-env-id.xxxx/clubs/computer-club-banner.jpg",
    contactInfo: "QQ群：123456789",
    adminOpenid: "", // 需要手动设置为社团管理员的openid
    departments: [
      {
        id: "tech",
        name: "技术部",
        description: "负责技术研发和项目开发",
        maxMembers: 50,
        maxOfficers: 5
      },
      {
        id: "activity",
        name: "活动部",
        description: "负责组织各类技术活动和竞赛",
        maxMembers: 30,
        maxOfficers: 3
      }
    ],
    status: "active",
    createTime: new Date(),
    updateTime: new Date()
  },
  {
    name: "摄影社",
    description: "记录美好瞬间，分享摄影技巧，定期组织外拍活动。",
    logo: "cloud://your-env-id.xxxx/clubs/photo-club-logo.jpg",
    bannerImage: "cloud://your-env-id.xxxx/clubs/photo-club-banner.jpg",
    contactInfo: "微信：photo_club_2024",
    adminOpenid: "", // 需要手动设置
    departments: [
      {
        id: "portrait",
        name: "人像摄影部",
        description: "专注人像摄影技巧和创作",
        maxMembers: 25,
        maxOfficers: 3
      },
      {
        id: "landscape",
        name: "风光摄影部",
        description: "专注风光摄影和后期处理",
        maxMembers: 25,
        maxOfficers: 3
      }
    ],
    status: "active",
    createTime: new Date(),
    updateTime: new Date()
  },
  {
    name: "音乐社",
    description: "热爱音乐的同学聚集地，定期举办音乐会和交流活动。",
    logo: "cloud://your-env-id.xxxx/clubs/music-club-logo.jpg",
    bannerImage: "cloud://your-env-id.xxxx/clubs/music-club-banner.jpg",
    contactInfo: "邮箱：music@university.edu",
    adminOpenid: "", // 需要手动设置
    departments: [
      {
        id: "vocal",
        name: "声乐部",
        description: "声乐练习和演出",
        maxMembers: 20,
        maxOfficers: 2
      },
      {
        id: "instrument",
        name: "器乐部",
        description: "各类乐器演奏和合奏",
        maxMembers: 30,
        maxOfficers: 3
      }
    ],
    status: "active",
    createTime: new Date(),
    updateTime: new Date()
  },
  {
    name: "篮球社",
    description: "提高篮球技能，增强体质，培养团队合作精神。",
    logo: "cloud://your-env-id.xxxx/clubs/basketball-club-logo.jpg",
    bannerImage: "cloud://your-env-id.xxxx/clubs/basketball-club-banner.jpg",
    contactInfo: "电话：13800138000",
    adminOpenid: "", // 需要手动设置
    departments: [
      {
        id: "men",
        name: "男篮",
        description: "男子篮球队",
        maxMembers: 15,
        maxOfficers: 2
      },
      {
        id: "women",
        name: "女篮",
        description: "女子篮球队",
        maxMembers: 15,
        maxOfficers: 2
      }
    ],
    status: "active",
    createTime: new Date(),
    updateTime: new Date()
  },
  {
    name: "文学社",
    description: "文学爱好者的交流平台，定期举办读书会、写作比赛等活动。",
    logo: "cloud://your-env-id.xxxx/clubs/literature-club-logo.jpg",
    bannerImage: "cloud://your-env-id.xxxx/clubs/literature-club-banner.jpg",
    contactInfo: "微信群：文学社2024",
    adminOpenid: "", // 需要手动设置
    departments: [
      {
        id: "writing",
        name: "创作部",
        description: "原创文学作品创作",
        maxMembers: 20,
        maxOfficers: 2
      },
      {
        id: "reading",
        name: "阅读部",
        description: "组织读书活动和分享",
        maxMembers: 25,
        maxOfficers: 2
      }
    ],
    status: "active",
    createTime: new Date(),
    updateTime: new Date()
  }
];

// 在云开发控制台数据库管理中执行以下代码
async function initClubsData() {
  const db = wx.cloud.database();
  
  try {
    for (let club of sampleClubs) {
      const result = await db.collection('clubs').add({
        data: club
      });
      console.log(`成功添加社团：${club.name}，ID：${result._id}`);
    }
    console.log('所有示例数据添加完成！');
  } catch (error) {
    console.error('添加数据失败：', error);
  }
}

// 如果要在云函数中执行，使用以下代码：
/*
exports.main = async (event, context) => {
  const db = cloud.database();
  
  try {
    const results = [];
    for (let club of sampleClubs) {
      const result = await db.collection('clubs').add({
        data: club
      });
      results.push({
        name: club.name,
        id: result._id
      });
    }
    
    return {
      success: true,
      message: '初始化数据成功',
      data: results
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
};
*/

console.log('示例社团数据：', sampleClubs);
console.log('请在云开发控制台数据库管理中运行 initClubsData() 函数'); 