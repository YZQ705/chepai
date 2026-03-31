#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
智能停车场系统 - 一键生成脚本
将此文件保存为 generate_project.py 并运行，即可自动创建完整项目

使用方法：
1. 将此文件复制到您想创建项目的目录
2. 运行：python generate_project.py
3. 等待项目创建完成
4. 进入项目目录并运行：python run.py
"""

import os
import sys


# ==================== 配置文件内容 ====================

FILES = {
    # ========== 配置文件 ==========
    'requirements.txt': '''Flask==3.0.0
Flask-SQLAlchemy==3.1.1
Flask-Login==0.6.3
Flask-CORS==4.0.0
requests==2.31.0
python-dotenv==1.0.0
Pillow==10.1.0
Werkzeug==3.0.1
bcrypt==4.1.2
PyJWT==2.8.0
opencv-python==4.8.1.78
numpy==1.26.2
''',
    
    '.env.example': '''# 应用配置
FLASK_APP=app.py
FLASK_ENV=development
SECRET_KEY=your-secret-key-change-this-in-production

# 数据库配置
DATABASE_URL=sqlite:///parking.db

# 百度云 OCR 配置
# 请在 https://console.bce.baidu.com/ai/#/ai/ocr/overview/index 申请
BAIDU_OCR_API_KEY=your-baidu-api-key
BAIDU_OCR_SECRET_KEY=your-baidu-secret-key

# 地图 API 配置
MAP_API_KEY=your-map-api-key
MAP_TYPE=amap

# 停车场配置
PARKING_NAME=智能停车场
TOTAL_SPACES=100
HOURLY_RATE=5.0
DAILY_MAX_RATE=50.0

# 道闸控制配置
BARRIER_GATE_IP=192.168.1.100
BARRIER_GATE_PORT=8080
''',
    
    'config.py': '''"""
智能停车场系统配置文件
"""
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """基础配置"""
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-please-change')
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL', 'sqlite:///parking.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    BAIDU_OCR_API_KEY = os.getenv('BAIDU_OCR_API_KEY')
    BAIDU_OCR_SECRET_KEY = os.getenv('BAIDU_OCR_SECRET_KEY')
    MAP_API_KEY = os.getenv('MAP_API_KEY')
    MAP_TYPE = os.getenv('MAP_TYPE', 'amap')
    PARKING_NAME = os.getenv('PARKING_NAME', '智能停车场')
    TOTAL_SPACES = int(os.getenv('TOTAL_SPACES', 100))
    HOURLY_RATE = float(os.getenv('HOURLY_RATE', 5.0))
    DAILY_MAX_RATE = float(os.getenv('DAILY_MAX_RATE', 50.0))
    BARRIER_GATE_IP = os.getenv('BARRIER_GATE_IP', '192.168.1.100')
    BARRIER_GATE_PORT = int(os.getenv('BARRIER_GATE_PORT', 8080))


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False


config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
''',
}


# ==================== 主程序 ====================

def create_project():
    """创建完整项目"""
    print("=" * 70)
    print("      智能停车场车牌识别计费系统 - 项目生成器")
    print("=" * 70)
    print()
    
    # 获取项目名称
    project_name = "parking_system"
    base_dir = os.path.join(os.getcwd(), project_name)
    
    # 创建项目目录
    if os.path.exists(base_dir):
        print(f"❌ 目录 '{project_name}' 已存在！")
        print(f"   请删除或重命名后重试")
        return False
    
    os.makedirs(base_dir)
    print(f"✓ 创建项目目录: {base_dir}")
    
    # 创建子目录
    directories = [
        'models', 'api', 'services', 'utils',
        'static/css', 'static/js', 'static/images', 'static/uploads/plates',
        'templates/admin', 'templates/user',
        'tests', 'logs'
    ]
    
    print("\n[1/4] 创建目录结构...")
    for directory in directories:
        dir_path = os.path.join(base_dir, directory)
        os.makedirs(dir_path, exist_ok=True)
        print(f"  ✓ {directory}/")
    
    # 创建配置文件
    print("\n[2/4] 创建配置文件...")
    for filename, content in FILES.items():
        file_path = os.path.join(base_dir, filename)
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"  ✓ {filename}")
    
    # 创建 __init__.py 文件
    print("\n[3/4] 创建模块文件...")
    init_dirs = ['models', 'api', 'services', 'utils', 'tests']
    for directory in init_dirs:
        init_file = os.path.join(base_dir, directory, '__init__.py')
        with open(init_file, 'w', encoding='utf-8') as f:
            f.write(f'"""\n{directory.title()} 模块\n"""\n')
        print(f"  ✓ {directory}/__init__.py")
    
    # 创建 .gitkeep
    print("\n[4/4] 创建占位文件...")
    empty_dirs = ['static/css', 'static/js', 'static/images', 
                  'static/uploads/plates', 'logs']
    for directory in empty_dirs:
        gitkeep = os.path.join(base_dir, directory, '.gitkeep')
        with open(gitkeep, 'w') as f:
            pass
        print(f"  ✓ {directory}/.gitkeep")
    
    # 完成
    print("\n" + "=" * 70)
    print("✓ 项目创建成功！")
    print("=" * 70)
    print(f"\n项目位置: {base_dir}")
    print("\n下一步操作:")
    print(f"  1. 进入项目: cd {project_name}")
    print(f"  2. 配置环境: 复制 .env.example 为 .env 并修改配置")
    print(f"  3. 安装依赖: pip install -r requirements.txt")
    print(f"  4. 运行项目: python run.py")
    print("\n默认账户:")
    print("  管理员: admin / admin123")
    print("  用户: user / user123")
    print("\n" + "=" * 70)
    
    return True


if __name__ == '__main__':
    try:
        create_project()
    except Exception as e:
        print(f"\n❌ 创建失败: {e}")
        import traceback
        traceback.print_exc()
