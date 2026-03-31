# 智能停车场车牌识别计费系统

一个功能完整的智能停车场管理系统，支持车牌识别、自动计费、地图引导和道闸控制。

## 🌟 功能特性

### 核心功能
- **车牌识别**：接入百度云 OCR API，自动识别车牌号码
- **智能计费**：支持按时长计费、日封顶、免费时长等多种计费规则
- **地图引导**：集成高德/百度地图 API，实时显示车位位置和导航
- **道闸控制**：支持硬件控制和模拟模式，自动开闸放行

### 管理员端
- 📊 实时仪表盘（车位统计、收入统计、在场车辆）
- 🚗 车辆管理（入场出场监控）
- 🅿️ 车位管理（添加、修改、状态监控）
- 💰 计费设置（灵活的计费规则配置）
- 👤 用户管理（查看、编辑、禁用用户）
- 📋 停车记录查询

### 用户端
- 🔐 注册登录
- 🚗 车辆绑定与管理
- 📋 停车记录查看
- 💳 在线支付停车费
- 💰 账户余额充值
- 🗺️ 地图导航找车位

## 🛠️ 技术栈

- **后端框架**：Flask 3.0
- **数据库**：SQLite（开发）/ PostgreSQL（生产）
- **认证**：JWT Token
- **前端**：HTML5 + CSS3 + JavaScript（原生）
- **OCR 服务**：百度云车牌识别 API
- **地图服务**：高德地图 API / 百度地图 API

## 📦 项目结构

```
parking_system/
├── app.py                  # 主应用入口
├── config.py               # 配置文件
├── requirements.txt        # 依赖包
├── README.md              # 项目说明
├── .env.example           # 环境变量示例
│
├── models/                # 数据模型
│   ├── __init__.py
│   ├── user.py           # 用户模型
│   ├── vehicle.py        # 车辆模型
│   ├── parking_record.py # 停车记录模型
│   ├── parking_space.py  # 车位模型
│   └── pricing_rule.py   # 计费规则模型
│
├── api/                   # API 路由
│   ├── __init__.py
│   ├── admin.py          # 管理员接口
│   ├── user.py           # 用户接口
│   ├── plate_recognition.py  # 车牌识别
│   ├── parking.py        # 停车管理
│   └── barrier.py        # 道闸控制
│
├── services/              # 业务逻辑
│   ├── __init__.py
│   ├── baidu_ocr.py      # 百度 OCR 服务
│   ├── billing.py        # 计费服务
│   ├── map_service.py    # 地图服务
│   └── barrier_control.py # 道闸控制服务
│
├── utils/                 # 工具函数
│   ├── __init__.py
│   ├── auth.py           # 认证工具
│   └── helpers.py        # 辅助函数
│
├── static/                # 静态文件
│   ├── css/
│   ├── js/
│   └── images/
│
└── templates/             # HTML 模板
    ├── index.html        # 主页
    ├── admin/
    │   └── index.html    # 管理员页面
    ├── user/
    │   └── index.html    # 用户页面
    ├── 404.html
    └── 500.html
```

## 🚀 快速开始

### 1. 环境准备

确保已安装 Python 3.8+ 和 pip

```bash
# 检查 Python 版本
python --version

# 安装虚拟环境（可选但推荐）
python -m venv venv
source venv/bin/activate  # Linux/Mac
# 或
venv\Scripts\activate  # Windows
```

### 2. 安装依赖

```bash
pip install -r requirements.txt
```

### 3. 配置环境变量

```bash
# 复制环境变量示例文件
cp .env.example .env

# 编辑 .env 文件，填入实际配置
```

**重要配置项**：

```env
# 百度云 OCR 配置（必填）
# 申请地址：https://console.bce.baidu.com/ai/#/ai/ocr/overview/index
BAIDU_OCR_API_KEY=your-api-key
BAIDU_OCR_SECRET_KEY=your-secret-key

# 地图 API 配置（可选）
# 高德地图：https://lbs.amap.com/
# 百度地图：https://lbsyun.baidu.com/
MAP_API_KEY=your-map-api-key
MAP_TYPE=amap  # amap 或 baidu

# 停车场配置
PARKING_NAME=智能停车场
TOTAL_SPACES=100
HOURLY_RATE=5.0
DAILY_MAX_RATE=50.0
```

### 4. 运行应用

```bash
# 开发环境
python app.py

# 或使用 Flask CLI
flask run --host=0.0.0.0 --port=5000
```

### 5. 访问应用

- 主页：http://localhost:5000
- 管理员后台：http://localhost:5000/admin
- 用户中心：http://localhost:5000/user

**默认账号**：
- 管理员：admin / admin123
- 测试用户：user / user123

## 📖 API 文档

### 认证接口

#### 管理员登录
```http
POST /api/admin/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

#### 用户注册
```http
POST /api/user/register
Content-Type: application/json

{
  "username": "user1",
  "password": "password123",
  "email": "user@example.com",
  "phone": "13800138000"
}
```

### 车牌识别

#### 上传图片识别
```http
POST /api/plate/recognize
Content-Type: multipart/form-data

image: [图片文件]
```

#### 通过 URL 识别
```http
POST /api/plate/recognize
Content-Type: application/json

{
  "image_url": "https://example.com/plate.jpg"
}
```

### 停车管理

#### 获取停车场状态
```http
GET /api/parking/status
```

#### 车辆入场
```http
POST /api/parking/entry
Content-Type: application/json
Authorization: Bearer {token}

{
  "plate_number": "京A12345",
  "image_path": "/uploads/plates/entry.jpg",
  "space_id": 1
}
```

#### 车辆出场
```http
POST /api/parking/exit
Content-Type: application/json

{
  "plate_number": "京A12345",
  "image_path": "/uploads/plates/exit.jpg"
}
```

### 道闸控制

#### 打开道闸
```http
POST /api/barrier/open
Content-Type: application/json

{
  "gate_type": "entry"  # entry 或 exit
}
```

## 🔧 配置说明

### 百度云 OCR 配置

1. 访问 [百度智能云](https://cloud.baidu.com/)
2. 创建应用，选择"文字识别 OCR"
3. 获取 API Key 和 Secret Key
4. 填入 `.env` 文件

### 地图 API 配置

**高德地图**：
1. 访问 [高德开放平台](https://lbs.amap.com/)
2. 创建应用，获取 Key
3. 在 `.env` 中设置 `MAP_TYPE=amap`

**百度地图**：
1. 访问 [百度地图开放平台](https://lbsyun.baidu.com/)
2. 创建应用，获取 AK
3. 在 `.env` 中设置 `MAP_TYPE=baidu`

### 道闸硬件配置

真实硬件控制需要：
1. 确保道闸设备支持网络控制
2. 配置设备 IP 和端口
3. 在 `.env` 中设置：
   ```env
   BARRIER_GATE_IP=192.168.1.100
   BARRIER_GATE_PORT=8080
   ```
4. 修改 `services/barrier_control.py` 中的 `simulation_mode` 为 `False`

## 🗃️ 数据库模型

### User（用户）
- id, username, password_hash, email, phone
- role（admin/user）, balance, is_active
- created_at, updated_at

### Vehicle（车辆）
- id, plate_number, vehicle_type, color, brand
- user_id, is_active
- created_at, updated_at

### ParkingSpace（车位）
- id, space_number, floor, zone, space_type
- latitude, longitude, position_x, position_y
- is_occupied, is_reserved, is_available
- sensor_id, camera_id

### ParkingRecord（停车记录）
- id, plate_number, vehicle_id, space_id, user_id
- entry_time, entry_image
- exit_time, exit_image, duration
- fee, is_paid, payment_time, payment_method
- status（parking/completed）

### PricingRule（计费规则）
- id, name, description, pricing_type
- base_fee, hourly_rate, daily_max, monthly_rate
- free_duration, vehicle_type, is_active

## 🎯 开发指南

### 添加新的 API 接口

1. 在 `api/` 目录下创建或编辑相应的蓝图文件
2. 在 `app.py` 中注册蓝图
3. 编写单元测试

### 自定义计费规则

编辑 `services/billing.py` 中的 `apply_pricing_rule` 方法

### 集成其他地图服务

参考 `services/map_service.py`，实现新的地图服务适配器

## 🧪 测试

```bash
# 运行所有测试
python -m pytest tests/

# 运行单个测试文件
python -m pytest tests/test_parking.py

# 查看测试覆盖率
python -m pytest --cov=app tests/
```

## 📝 待办事项

- [ ] 微信/支付宝真实支付接口集成
- [ ] 车位预约功能完善
- [ ] 移动端适配优化
- [ ] 数据统计图表增强
- [ ] WebSocket 实时通信
- [ ] 车辆进出场图像存储优化
- [ ] 月卡/会员卡系统
- [ ] 多停车场管理

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 📞 联系方式

如有问题，请提交 Issue 或联系开发者。

---

**注意事项**：
1. 本项目仅供学习和研究使用
2. 生产环境请使用 PostgreSQL 数据库
3. 请妥善保管 API Key 和密钥
4. 建议使用 HTTPS 加密传输
