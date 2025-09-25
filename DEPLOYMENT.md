# Pixverse Video Generator 部署指南

## 🚀 快速部署到Vercel

### 方法一：通过Vercel CLI部署（推荐）

1. **安装Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **登录Vercel**
   ```bash
   vercel login
   ```

3. **部署项目**
   ```bash
   vercel
   ```

4. **设置环境变量**
   在Vercel Dashboard中设置以下环境变量：
   - `PIXVERSE_API_KEY`: 您的Pixverse API密钥
   - `PIXVERSE_API_BASE_URL`: https://app-api.pixverse.ai
   - `NEXT_PUBLIC_APP_NAME`: Pixverse Video Generator

### 方法二：通过GitHub连接Vercel

1. **推送代码到GitHub**
   ```bash
   # 创建GitHub仓库后
   git remote add origin https://github.com/yourusername/pixverse-video-generator.git
   git branch -M main
   git push -u origin main
   ```

2. **在Vercel中导入项目**
   - 访问 [vercel.com](https://vercel.com)
   - 点击 "New Project"
   - 选择您的GitHub仓库
   - 配置环境变量
   - 点击 "Deploy"

## 🔧 环境变量配置

在Vercel Dashboard的项目设置中添加以下环境变量：

| 变量名 | 值 | 说明 |
|--------|----|----|
| `PIXVERSE_API_KEY` | `sk-xxx...` | 您的Pixverse API密钥 |
| `PIXVERSE_API_BASE_URL` | `https://app-api.pixverse.ai` | Pixverse API基础URL |
| `NEXT_PUBLIC_APP_NAME` | `Pixverse Video Generator` | 应用名称 |

## 🌐 其他部署平台

### Netlify
1. 连接GitHub仓库
2. 构建命令：`npm run build`
3. 发布目录：`.next`
4. 设置环境变量

### Railway
1. 连接GitHub仓库
2. 设置环境变量
3. 自动部署

### 自托管服务器
1. 构建项目：`npm run build`
2. 启动服务：`npm start`
3. 使用PM2或Docker进行进程管理

## 📝 部署后检查清单

- [ ] 网站可以正常访问
- [ ] API接口正常工作
- [ ] 环境变量配置正确
- [ ] 图片上传功能正常
- [ ] 视频生成功能正常
- [ ] 所有页面响应正常

## 🔍 故障排除

### 常见问题

1. **API调用失败**
   - 检查PIXVERSE_API_KEY是否正确设置
   - 确认API密钥有效且有足够余额

2. **构建失败**
   - 检查Node.js版本（推荐18+）
   - 确认所有依赖已正确安装

3. **环境变量未生效**
   - 确认在Vercel Dashboard中正确设置
   - 重新部署项目

## 📞 技术支持

如果遇到部署问题，请检查：
1. 构建日志
2. 运行时日志
3. 环境变量配置
4. API密钥有效性

---

部署完成后，您的Pixverse视频生成器将可以通过公网访问！