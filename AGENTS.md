# 智能停车场管理系统

## 项目概述

基于 Next.js 的智能停车场管理系统，支持车牌识别、智能计费、地图引导和道闸控制。包含管理员端和用户端两个界面。

## 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4

## 目录结构

```
├── public/                 # 静态资源
├── scripts/                # 构建与启动脚本
├── src/
│   ├── app/                # 页面路由与布局
│   │   ├── api/            # API 路由
│   │   │   ├── auth/       # 用户认证 API
│   │   │   ├── barriers/   # 道闸控制 API
│   │   │   ├── parking/    # 停车管理 API
│   │   │   │   ├── entry/  # 车辆入场
│   │   │   │   ├── exit/   # 车辆出场
│   │   │   │   ├── records/# 停车记录
│   │   │   │   ├── spaces/ # 停车位查询
│   │   │   │   └── stats/  # 统计数据
│   │   │   └── plate-recognize/ # 车牌识别 API
│   │   ├── page.tsx        # 管理员端主页
│   │   └── user/           # 用户端页面
│   │       └── page.tsx    # 用户端主页
│   ├── components/         # 业务组件
│   │   ├── ParkingMap.tsx      # 停车场地图组件
│   │   ├── PlateRecognizer.tsx # 车牌识别组件
│   │   ├── BarrierControl.tsx  # 道闸控制组件
│   │   └── ParkingRecords.tsx  # 停车记录组件
│   ├── components/ui/      # Shadcn UI 组件库
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/
│   │   ├── store.ts        # 数据存储（模拟数据库）
│   │   └── utils.ts        # 通用工具函数
│   └── types/
│       └── index.ts        # TypeScript 类型定义
├── python_backup/          # Python 项目备份
├── next.config.ts          # Next.js 配置
├── package.json            # 项目依赖管理
└── tsconfig.json           # TypeScript 配置
```

## 核心功能模块

### 1. 车牌识别（百度云 OCR）
- 支持真实百度云 OCR API 调用
- 提供模拟识别模式用于演示
- 返回车牌号、置信度、车身颜色等信息

### 2. 停车场管理
- 160个停车位（2层 × 4区 × 20车位）
- 支持 VIP、大型、无障碍、标准四种车位类型
- 实时显示车位状态

### 3. 智能计费
- 首小时 5 元，后续每小时 3 元
- 每日封顶 50 元
- 15 分钟免费时长
- 月卡用户免费停车

### 4. 道闸控制
- 4个道闸（2入口 + 2出口）
- 支持远程开/关控制
- 模拟网络延迟

## API 接口列表

| 路径 | 方法 | 说明 |
|------|------|------|
| /api/auth | POST | 用户登录 |
| /api/auth | GET | 获取当前用户 |
| /api/barriers | GET | 获取道闸列表 |
| /api/barriers | POST | 控制道闸开/关 |
| /api/parking/entry | POST | 车辆入场 |
| /api/parking/exit | POST | 车辆出场 |
| /api/parking/exit | PUT | 支付停车费 |
| /api/parking/records | GET | 查询停车记录 |
| /api/parking/spaces | GET | 查询停车位 |
| /api/parking/stats | GET | 获取统计数据 |
| /api/plate-recognize | POST | 车牌识别 |

## 环境变量

| 变量名 | 说明 | 必填 |
|--------|------|------|
| BAIDU_OCR_API_KEY | 百度云 OCR API Key | 否（默认模拟模式） |
| BAIDU_OCR_SECRET_KEY | 百度云 OCR Secret Key | 否 |

## 默认账户

- 管理员：admin / admin123
- 操作员：operator / operator123

## 包管理规范

**仅允许使用 pnpm** 作为包管理器

```bash
pnpm install      # 安装依赖
pnpm dev          # 启动开发服务
pnpm build        # 构建生产版本
pnpm start        # 启动生产服务
```

## 开发规范

- 项目文件默认初始化到 `src/` 目录下
- 使用 'use client' 标记客户端组件
- 避免在 JSX 渲染逻辑中直接使用动态数据
- UI 组件优先使用 shadcn/ui

## 快速开始

```bash
# 启动开发服务
coze dev

# 访问地址
# 管理员端: http://localhost:5000/
# 用户端: http://localhost:5000/user
```
