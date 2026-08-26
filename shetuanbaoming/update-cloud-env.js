// 批量更新数据库中的云存储环境ID和完整域名
// 将旧云存储域名替换为新云存储域名

const fs = require('fs');
const path = require('path');

// 配置 - 完整的云存储域名
const OLD_CLOUD_DOMAIN = 'mimo1314-0gp1aimk043b838e.6d69-mimo1314-0gp1aimk043b838e-1364767336';
const NEW_CLOUD_DOMAIN = 'cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336';

// 数据库导出文件目录
const DB_EXPORT_DIR = '../小程序项目图片/数据库/导出';

// 读取并更新JSON文件
function updateJsonFile(filePath) {
  console.log(`\n处理文件: ${filePath}`);
  
  try {
    // 读取文件内容
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 统计替换次数
    const matches = content.match(new RegExp(OLD_CLOUD_DOMAIN.replace(/\./g, '\\.'), 'g'));
    const count = matches ? matches.length : 0;
    
    if (count === 0) {
      console.log('  未找到需要替换的云存储域名');
      return;
    }
    
    // 替换所有旧云存储域名为新云存储域名
    const updatedContent = content.replace(new RegExp(OLD_CLOUD_DOMAIN.replace(/\./g, '\\.'), 'g'), NEW_CLOUD_DOMAIN);
    
    // 写回文件
    fs.writeFileSync(filePath, updatedContent, 'utf8');
    
    console.log(`  ✓ 成功替换 ${count} 处云存储域名`);
    
  } catch (error) {
    console.error(`  ✗ 处理失败: ${error.message}`);
  }
}

// 主函数
function main() {
  console.log('='.repeat(60));
  console.log('开始批量更新云存储域名');
  console.log(`旧云存储域名: ${OLD_CLOUD_DOMAIN}`);
  console.log(`新云存储域名: ${NEW_CLOUD_DOMAIN}`);
  console.log('='.repeat(60));
  
  // 获取所有JSON文件
  const files = fs.readdirSync(DB_EXPORT_DIR)
    .filter(file => file.endsWith('.json'))
    .map(file => path.join(DB_EXPORT_DIR, file));
  
  console.log(`\n找到 ${files.length} 个数据库导出文件`);
  
  // 处理每个文件
  files.forEach(updateJsonFile);
  
  console.log('\n' + '='.repeat(60));
  console.log('处理完成！');
  console.log('='.repeat(60));
  console.log('\n下一步操作:');
  console.log('1. 在微信开发者工具中打开云开发控制台');
  console.log('2. 进入数据库管理');
  console.log('3. 选择对应的集合(collection)');
  console.log('4. 点击"导入"按钮');
  console.log('5. 选择更新后的JSON文件进行导入');
  console.log('\n注意: 导入前建议先备份当前数据库！');
}

// 执行
main();
