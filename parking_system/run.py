"""
快速启动脚本
"""
import os
import sys

# 检查 .env 文件是否存在
if not os.path.exists('.env'):
    print("⚠️  警告：未找到 .env 配置文件")
    print("请复制 .env.example 为 .env 并填入实际配置")
    print("\n执行：cp .env.example .env")
    sys.exit(1)

# 检查依赖是否已安装
try:
    import flask
    import flask_sqlalchemy
    import requests
except ImportError as e:
    print("⚠️  缺少依赖包，正在安装...")
    os.system('pip install -r requirements.txt')

# 运行应用
from app import app

if __name__ == '__main__':
    print("=" * 50)
    print("智能停车场车牌识别计费系统")
    print("=" * 50)
    print("\n访问地址：")
    print("  主页：http://localhost:5000")
    print("  管理员：http://localhost:5000/admin")
    print("  用户：http://localhost:5000/user")
    print("\n默认账号：")
    print("  管理员：admin / admin123")
    print("  用户：user / user123")
    print("\n按 Ctrl+C 停止服务\n")
    
    app.run(host='0.0.0.0', port=5000, debug=True)
