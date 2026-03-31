# 部署指南

## 方式一：下载源码本地运行

### 1. 下载项目文件
将整个 `/workspace/projects` 目录打包下载

### 2. 安装依赖
```bash
pnpm install
```

### 3. 配置环境变量
创建 `.env.local` 文件：
```env
BAIDU_OCR_API_KEY=你的API密钥
BAIDU_OCR_SECRET_KEY=你的Secret密钥
```

### 4. 启动服务
```bash
# 开发模式
pnpm dev

# 生产模式
pnpm build
pnpm start
```

访问地址：
- 管理端：http://localhost:5000
- 用户端：http://localhost:5000/user

---

## 方式二：部署到 Vercel（推荐）

### 1. 将代码推送到 GitHub

### 2. 在 Vercel 导入项目
1. 访问 https://vercel.com
2. 点击 "New Project"
3. 导入你的 GitHub 仓库
4. 配置环境变量：
   - `BAIDU_OCR_API_KEY`
   - `BAIDU_OCR_SECRET_KEY`

### 3. 部署完成
Vercel 会自动分配一个域名，如 `https://your-app.vercel.app`

---

## 方式三：Docker 部署

### 1. 构建镜像
```bash
docker build -t parking-system .
```

### 2. 运行容器
```bash
docker run -d \
  -p 3000:3000 \
  -e BAIDU_OCR_API_KEY=你的API密钥 \
  -e BAIDU_OCR_SECRET_KEY=你的Secret密钥 \
  --name parking-system \
  parking-system
```

### 3. 访问
http://localhost:3000

---

## 方式四：部署到自己的服务器

### 前置要求
- Node.js 20+
- pnpm 包管理器

### 步骤
```bash
# 1. 上传项目到服务器
scp -r projects/ user@your-server:/var/www/

# 2. SSH 到服务器
ssh user@your-server

# 3. 进入项目目录
cd /var/www/projects

# 4. 安装依赖
pnpm install

# 5. 构建
pnpm build

# 6. 使用 PM2 管理进程
pnpm add -g pm2
pm2 start pnpm --name "parking-system" -- start

# 7. 配置 Nginx 反向代理
# /etc/nginx/sites-available/parking-system
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# 8. 启用站点
sudo ln -s /etc/nginx/sites-available/parking-system /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 功能清单

### 管理端（/）
- 实时统计仪表盘
- 停车场地图（可视化车位状态）
- 车牌识别（百度云 OCR）
- 道闸控制
- 停车记录管理

### 用户端（/user）
- 车位查询
- 停车引导地图
- 收费标准查看
- 联系方式

### API 接口
| 接口 | 方法 | 说明 |
|------|------|------|
| /api/auth | POST | 用户登录 |
| /api/barriers | GET/POST | 道闸控制 |
| /api/parking/entry | POST | 车辆入场 |
| /api/parking/exit | POST | 车辆出场 |
| /api/parking/records | GET | 停车记录 |
| /api/parking/spaces | GET | 停车位查询 |
| /api/parking/stats | GET | 统计数据 |
| /api/plate-recognize | POST | 车牌识别 |

---

## 默认账户

- 管理员：admin / admin123
- 操作员：operator / operator123
