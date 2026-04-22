// 修复云存储域名 - 替换中间部分
const fs = require('fs');
const path = require('path');

// 当前错误的域名格式（第一次替换后的结果）
const WRONG_DOMAIN = 'cloud1-9gs2u7mv269706b5.6d69-cloud1-9gs2u7mv269706b5-1364767336';
// 正确的域名格式
const CORRECT_DOMAIN = 'cloud1-9gs2u7mv269706b5.636c-cloud1-9gs2u7mv269706b5-1364767336';

const DB_EXPORT_DIR = '../小程序项目图片/数据库/导出';

function fixJsonFile(filePath) {
  console.log(`\n处理文件: ${filePath}`);
  
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // 转义点号用于正则表达式
    const pattern = WRONG_DOMAIN.replace(/\./g, '\\.');
    const matches = content.match(new RegExp(pattern, 'g'));
    const count = matches ? matches.length : 0;
    
    if (count === 0) {
      console.log('  未找到需要修复的域名');
      return;
    }
    
    // 替换
    const updatedContent = content.replace(new RegExp(pattern, 'g'), CORRECT_DOMAIN);
    
    // 写回文件
    fs.writeFileSync(filePath, updatedContent, 'utf8');
    
    console.log(`  ✓ 成功修复 ${count} 处云存储域名`);
    
  } catch (error) {
    console.error(`  ✗ 处理失败: ${error.message}`);
  }
}

function main() {
  console.log('='.repeat(70));
  console.log('修复云存储域名');
  console.log(`错误格式: ${WRONG_DOMAIN}`);
  console.log(`正确格式: ${CORRECT_DOMAIN}`);
  console.log('='.repeat(70));
  
  const files = fs.readdirSync(DB_EXPORT_DIR)
    .filter(file => file.endsWith('.json'))
    .map(file => path.join(DB_EXPORT_DIR, file));
  
  console.log(`\n找到 ${files.length} 个数据库导出文件`);
  
  files.forEach(fixJsonFile);
  
  console.log('\n' + '='.repeat(70));
  console.log('修复完成！现在可以导入数据库了。');
  console.log('='.repeat(70));
}

main();
