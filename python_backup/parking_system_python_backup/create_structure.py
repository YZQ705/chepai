"""
项目目录结构说明
"""

项目目录结构：
parking_system/
├── app.py                  # 主应用入口
├── config.py               # 配置文件
├── requirements.txt        # Python 依赖包
├── README.md              # 完整项目文档
├── QUICKSTART.md          # 快速入门指南
├── .env.example           # 环境变量示例文件
├── .env                   # 环境变量配置（需要手动创建）
├── init_db.py             # 数据库初始化脚本
├── run.py                 # 快速启动脚本
├── parking.db             # SQLite 数据库文件（运行后自动生成）
│
├── models/                # 数据模型层
│   ├── __init__.py       # 模型包初始化
│   ├── user.py           # 用户模型
│   ├── vehicle.py        # 车辆模型
│   ├── parking_record.py # 停车记录模型
│   ├── parking_space.py  # 车位模型
│   └── pricing_rule.py   # 计费规则模型
│
├── api/                   # API 路由层
│   ├── __init__.py       # API 包初始化和蓝图注册
│   ├── admin.py          # 管理员 API（登录、仪表盘、用户管理等）
│   ├── user.py           # 用户 API（注册、登录、车辆管理等）
│   ├── plate_recognition.py  # 车牌识别 API
│   ├── parking.py        # 停车管理 API（入场、出场、车位查询等）
│   └── barrier.py        # 道闸控制 API
│
├── services/              # 业务逻辑层
│   ├── __init__.py       # 服务包初始化
│   ├── baidu_ocr.py      # 百度 OCR 车牌识别服务
│   ├── billing.py        # 计费服务
│   ├── map_service.py    # 地图导航服务
│   └── barrier_control.py # 道闸控制服务（支持硬件和模拟模式）
│
├── utils/                 # 工具函数层
│   ├── __init__.py       # 工具包初始化
│   ├── auth.py           # 认证工具（JWT Token、权限装饰器）
│   └── helpers.py        # 辅助函数（文件上传、距离计算等）
│
├── static/                # 静态资源文件
│   ├── css/              # 样式文件
│   ├── js/               # JavaScript 文件
│   └── images/           # 图片资源
│
├── templates/             # HTML 模板文件
│   ├── index.html        # 系统主页
│   ├── admin/            # 管理员页面
│   │   └── index.html    # 管理员后台页面
│   ├── user/             # 用户页面
│   │   └── index.html    # 用户中心页面
│   ├── 404.html          # 404 错误页面
│   └── 500.html          # 500 错误页面
│
└── tests/                 # 测试文件
    ├── __init__.py       # 测试包初始化
    └── test_api.py       # API 接口测试


核心功能模块说明：

1. 车牌识别模块（services/baidu_ocr.py）
   - 接入百度云 OCR API
   - 支持图片文件、URL、Base64 三种识别方式
   - 返回车牌号、颜色、置信度等信息

2. 计费模块（services/billing.py）
   - 支持按时长计费
   - 支持免费时长
   - 支持每日封顶
   - 支持多种车辆类型不同费率

3. 地图模块（services/map_service.py）
   - 支持高德地图和百度地图
   - 地址转经纬度
   - 经纬度转地址
   - 导航 URL 生成
   - POI 搜索

4. 道闸控制模块（services/barrier_control.py）
   - 支持模拟模式（默认）
   - 支持硬件控制模式
   - 处理车辆入场出场逻辑

5. 用户管理模块
   - JWT Token 认证
   - 角色权限控制
   - 车辆绑定管理
   - 账户余额管理

6. 停车管理模块
   - 车位实时监控
   - 车辆入场出场记录
   - 自动分配车位
   - 停车记录查询

数据库表结构：

1. users - 用户表
   - id, username, password_hash, email, phone
   - role（admin/user）, balance, is_active
   - created_at, updated_at

2. vehicles - 车辆表
   - id, plate_number, vehicle_type, color, brand
   - user_id, is_active
   - created_at, updated_at

3. parking_spaces - 车位表
   - id, space_number, floor, zone, space_type
   - latitude, longitude, position_x, position_y
   - is_occupied, is_reserved, is_available
   - sensor_id, camera_id

4. parking_records - 停车记录表
   - id, plate_number, vehicle_id, space_id, user_id
   - entry_time, entry_image
   - exit_time, exit_image, duration
   - fee, is_paid, payment_time, payment_method
   - status

5. pricing_rules - 计费规则表
   - id, name, description, pricing_type
   - base_fee, hourly_rate, daily_max, monthly_rate
   - free_duration, vehicle_type, is_active


API 接口列表：

管理员接口 (/api/admin)：
- POST /login - 管理员登录
- GET /dashboard - 仪表盘数据
- GET /users - 用户列表
- GET /vehicles - 车辆列表
- GET /parking-records - 停车记录
- GET/POST /pricing-rules - 计费规则管理
- GET /statistics - 统计数据

用户接口 (/api/user)：
- POST /register - 用户注册
- POST /login - 用户登录
- GET /profile - 个人信息
- GET/POST /vehicles - 车辆管理
- GET /parking-records - 停车记录
- POST /parking-records/<id>/pay - 支付停车费
- GET/POST /balance - 余额管理

车牌识别接口 (/api/plate)：
- POST /recognize - 车牌识别（支持文件上传和 URL）
- POST /recognize/base64 - Base64 图片识别
- POST /batch-recognize - 批量识别

停车管理接口 (/api/parking)：
- GET /status - 停车场状态
- GET /spaces - 可用车位列表
- POST /entry - 车辆入场
- POST /exit - 车辆出场
- GET /current-parking - 当前在场车辆
- POST /reserve - 预约车位

道闸控制接口 (/api/barrier)：
- POST /open - 打开道闸
- POST /close - 关闭道闸
- GET /status - 道闸状态
- GET/PUT /config - 道闸配置
