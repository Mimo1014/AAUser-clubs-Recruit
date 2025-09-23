# 图片管理器使用示例

## 📁 云存储目录结构

```
云存储根目录/
├── images/
│   ├── icons/              # 系统图标
│   │   ├── home.png
│   │   ├── home-active.png
│   │   ├── clubs.png
│   │   ├── clubs-active.png
│   │   ├── profile.png
│   │   ├── profile-active.png
│   │   ├── search.png
│   │   ├── camera.png
│   │   ├── contact.png
│   │   ├── wechat.png
│   │   └── admin.png
│   ├── system/             # 系统默认图片
│   │   ├── banner.jpg
│   │   ├── default-avatar.png
│   │   ├── default-logo.png
│   │   ├── default-banner.jpg
│   │   └── empty.png
│   ├── clubs/              # 社团相关图片
│   │   ├── logos/          # 社团Logo
│   │   └── banners/        # 社团横幅
│   └── uploads/            # 用户上传文件
│       ├── avatars/        # 用户头像
│       └── applications/   # 申请相关图片
```

## 🛠️ 使用方法

### 1. 引入图片管理器

```javascript
const { 
  getImagePath, 
  getTempFileURL, 
  uploadFile, 
  previewImage 
} = require('../../utils/imageManager')
```

### 2. 获取图片路径

```javascript
// 获取系统图标
const homeIcon = getImagePath('icons', 'home')
const bannerImage = getImagePath('system', 'banner')

// 获取临时链接（用于显示）
const tempUrl = await getTempFileURL(homeIcon)
```

### 3. 在页面中使用

```javascript
// 在页面的 onLoad 或 onShow 中初始化图片
async initImages() {
  try {
    const imageFiles = [
      getImagePath('system', 'banner'),
      getImagePath('icons', 'search'),
      getImagePath('system', 'empty')
    ]

    const tempUrls = await getTempFileURL(imageFiles)
    
    this.setData({
      bannerImage: tempUrls[0]?.tempFileURL || '',
      searchIcon: tempUrls[1]?.tempFileURL || '',
      emptyIcon: tempUrls[2]?.tempFileURL || ''
    })
  } catch (error) {
    console.error('初始化图片失败:', error)
  }
}
```

### 4. 上传文件

```javascript
// 上传用户头像
const uploadAvatar = async (localPath) => {
  try {
    const result = await uploadFile(localPath, 'avatars')
    console.log('上传成功:', result.fileID)
    return result.fileID
  } catch (error) {
    console.error('上传失败:', error)
  }
}

// 上传申请图片
const uploadApplicationImage = async (localPath) => {
  try {
    const result = await uploadFile(localPath, 'applications')
    return result.fileID
  } catch (error) {
    console.error('上传失败:', error)
  }
}
```

### 5. 预览图片

```javascript
// 预览单张图片
previewImage('cloud://xxx/image.jpg')

// 预览多张图片
previewImage([
  'cloud://xxx/image1.jpg',
  'cloud://xxx/image2.jpg'
], 0) // 从第一张开始显示
```

### 6. 在 WXML 中使用

```xml
<!-- 使用临时链接显示图片 -->
<image src="{{bannerImage}}" mode="aspectFill"></image>
<image src="{{searchIcon}}" class="search-icon"></image>

<!-- 使用默认图片作为备选 -->
<image src="{{item.logo || defaultLogo}}" mode="aspectFill"></image>
```

## 🎯 最佳实践

### 1. 页面初始化图片

```javascript
Page({
  data: {
    // 图片数据
    bannerImage: '',
    searchIcon: '',
    emptyIcon: ''
  },

  onLoad() {
    this.initImages()
  },

  async initImages() {
    // 批量获取图片临时链接
    const imageFiles = [
      getImagePath('system', 'banner'),
      getImagePath('icons', 'search'),
      getImagePath('system', 'empty')
    ]

    try {
      const tempUrls = await getTempFileURL(imageFiles)
      this.setData({
        bannerImage: tempUrls[0]?.tempFileURL || '',
        searchIcon: tempUrls[1]?.tempFileURL || '',
        emptyIcon: tempUrls[2]?.tempFileURL || ''
      })
    } catch (error) {
      console.error('初始化图片失败:', error)
    }
  }
})
```

### 2. 处理用户上传

```javascript
// 选择并上传图片
chooseAndUpload() {
  wx.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: async (res) => {
      try {
        const result = await uploadFile(res.tempFilePaths[0], 'applications')
        console.log('上传成功:', result.fileID)
        
        // 更新页面显示
        this.setData({
          uploadedImage: result.fileID
        })
      } catch (error) {
        console.error('上传失败:', error)
      }
    }
  })
}
```

### 3. 错误处理

```javascript
async loadImage(imageId) {
  try {
    const tempUrl = await getTempFileURL(imageId)
    return tempUrl
  } catch (error) {
    console.error('获取图片失败:', error)
    // 返回默认图片
    return getImagePath('system', 'defaultLogo')
  }
}
```

## 📋 注意事项

1. **临时链接有效期**：云存储临时链接有时效性，建议在页面显示时重新获取
2. **批量操作**：尽量批量获取临时链接，减少API调用次数
3. **错误处理**：始终提供默认图片作为备选方案
4. **文件命名**：上传文件会自动生成唯一文件名，避免冲突
5. **目录规范**：严格按照定义的目录结构存储文件

## 🔧 扩展功能

如需添加新的图片类型或目录，请在 `imageManager.js` 中的 `IMAGE_PATHS` 对象中添加相应配置。 