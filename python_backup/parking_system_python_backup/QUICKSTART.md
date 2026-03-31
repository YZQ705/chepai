# 快速入门指南

本文档将帮助您在 5 分钟内启动智能停车场系统。

## 第一步：环境准备

### 1. 确认 Python 版本

```bash
python --version
# 需要 Python 3.8 或更高版本
```

### 2. 安装依赖

```bash
pip install -r requirements.txt
```

## 第二步：配置系统

### 1. 复制配置文件

```bash
cp .env.example .env
```

### 2. 编辑配置文件（可选）

打开 `.env` 文件，至少需要配置以下项：

```env
# 必填：百度云 OCR 配置
BAIDU_OCR_API_KEY=your-api-key
BAIDU_OCR_SECRET_KEY=your-secret-key

# 可选：地图 API（如需地图功能）
MAP_API_KEY=your-map-api-key

# 可选：停车场配置
TOTAL_SPACES=100
HOURLY_RATE=5.0
```

> **注意**：如果不配置百度云 OCR，车牌识别功能将无法正常工作。

### 3. 获取百度云 OCR API Key

1. 访问 https://console.bce.baidu.com/
2. 注册/登录百度账号
3. 进入"产品服务" -> "人工智能" -> "文字识别 OCR"
4. 创建应用，获取 API Key 和 Secret Key
5. 将密钥填入 `.env` 文件

## 第三步：初始化数据库

```bash
python init_db.py
```

这将创建数据库表和默认数据：
- 管理员账户：admin / admin123
- 测试用户：user / user123
- 100 个车位
- 默认计费规则

## 第四步：启动系统

### 方式一：使用启动脚本

```bash
python run.py
```

### 方式二：直接运行

```bash
python app.py
```

### 方式三：使用 Flask CLI

```bash
flask run --host=0.0.0.0 --port=5000
```

## 第五步：访问系统

打开浏览器访问：

- **主页**：http://localhost:5000
- **管理员后台**：http://localhost:5000/admin
- **用户中心**：http://localhost:5000/user

## 默认账户

| 角色 | 用户名 | 密码 | 说明 |
|------|--------|------|------|
| 管理员 | admin | admin123 | 拥有所有权限 |
| 用户 | user | user123 | 测试用户，余额 100 元 |

## 快速测试

### 1. 测试管理员功能

1. 访问 http://localhost:5000/admin
2. 使用 admin / admin123 登录
3. 查看仪表盘数据
4. 管理车位、用户、计费规则

### 2. 测试用户功能

1. 访问 http://localhost:5000/user
2. 使用 user / user123 登录
3. 绑定车辆
4. 查看停车记录

### 3. 测试车牌识别

使用 curl 或 Postman 测试：

```bash
# 上传图片识别
curl -X POST -F "image=@plate.jpg" http://localhost:5000/api/plate/recognize

# 使用 URL 识别
curl -X POST -H "Content-Type: application/json" \
  -d '{"image_url":"https://example.com/plate.jpg"}' \
  http://localhost:5000/api/plate/recognize
```

### 4. 测试停车流程

```bash
# 车辆入场
curl -X POST -H "Content-Type: application/json" \
  -d '{"plate_number":"京A12345"}' \
  http://localhost:5000/api/parking/entry

# 查看停车场状态
curl http://localhost:5000/api/parking/status

# 车辆出场
curl -X POST -H "Content-Type: application/json" \
  -d '{"plate_number":"京A12345"}' \
  http://localhost:5000/api/parking/exit
```

## 运行测试

```bash
# 运行所有测试
python tests/test_api.py

# 或使用 pytest
pytest tests/
```

## 常见问题

### Q1: 启动时报错 "ModuleNotFoundError"

**解决方法**：安装依赖
```bash
pip install -r requirements.txt
```

### Q2: 百度 OCR 识别失败

**解决方法**：
1. 检查 API Key 和 Secret Key 是否正确
2. 确认百度云账户余额充足
3. 检查网络连接

### Q3: 数据库错误

**解决方法**：重新初始化数据库
```bash
# 删除旧数据库
rm parking.db

# 重新初始化
python init_db.py
```

### Q4: 端口被占用

**解决方法**：修改端口号
```bash
python app.py
# 或修改 app.py 最后一行的 port 参数
```

## 开发建议

1. **使用虚拟环境**
   ```bash
   python -m venv venv
   source venv/bin/activate  # Linux/Mac
   venv\Scripts\activate  # Windows
   ```

2. **配置 IDE**
   - PyCharm：直接打开项目目录
   - VS Code：安装 Python 扩展

3. **查看日志**
   - 控制台输出：直接查看终端
   - 应用日志：查看 `logs/` 目录（如已配置）

4. **调试模式**
   - 开发环境默认开启 Debug 模式
   - 修改 `.env` 中的 `FLASK_ENV=development`

## 生产部署

生产环境部署建议：

1. 使用 PostgreSQL 数据库
2. 使用 Gunicorn 或 uWSGI
3. 使用 Nginx 反向代理
4. 启用 HTTPS
5. 关闭 Debug 模式

示例 Gunicorn 启动：
```bash
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

## 下一步

- 阅读完整文档：[README.md](README.md)
- 查看 API 文档
- 自定义计费规则
- 集成真实支付接口
- 配置地图导航

## 获取帮助

如遇问题，请：
1. 查看 README.md 文档
2. 检查配置文件
3. 查看控制台错误信息
4. 提交 Issue

祝您使用愉快！
