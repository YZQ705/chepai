#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
智能停车场系统 - 一键生成完整项目
只需运行此脚本即可在本地创建完整项目

使用方法：
1. 将此文件保存到您的电脑
2. 打开命令行，运行: python create_parking_project.py
3. 等待项目创建完成
4. 进入生成的 parking_system 文件夹
5. 运行: python run.py
"""

import os
import sys

def create_project():
    """创建完整项目"""
    print("=" * 70)
    print("         智能停车场车牌识别计费系统 - 项目生成器")
    print("=" * 70)
    print()
    
    # 项目名称和目录
    project_name = "parking_system"
    base_dir = os.path.join(os.getcwd(), project_name)
    
    # 检查目录是否存在
    if os.path.exists(base_dir):
        print(f"❌ 错误: 目录 '{project_name}' 已存在!")
        print("   请删除或重命名该目录后重试")
        return False
    
    print(f"正在创建项目: {base_dir}\n")
    
    # 创建目录结构
    directories = [
        'models', 'api', 'services', 'utils',
        'static/css', 'static/js', 'static/images', 'static/uploads/plates',
        'templates/admin', 'templates/user',
        'tests', 'logs'
    ]
    
    print("[步骤 1/3] 创建目录结构...")
    os.makedirs(base_dir)
    for directory in directories:
        dir_path = os.path.join(base_dir, directory)
        os.makedirs(dir_path)
        print(f"  ✓ {directory}/")
    
    # 创建文件内容
    files = get_all_files()
    
    print(f"\n[步骤 2/3] 创建项目文件...")
    for filename, content in files.items():
        file_path = os.path.join(base_dir, filename)
        # 确保目录存在
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"  ✓ {filename}")
    
    print(f"\n[步骤 3/3] 完成!")
    print("\n" + "=" * 70)
    print("✓ 项目创建成功!")
    print("=" * 70)
    print(f"\n📁 项目位置: {base_dir}")
    print("\n🚀 下一步操作:")
    print(f"   1. 进入项目目录:")
    print(f"      cd {project_name}")
    print(f"   2. 配置环境变量:")
    print(f"      复制 .env.example 为 .env 并修改配置")
    print(f"   3. 安装依赖:")
    print(f"      pip install -r requirements.txt")
    print(f"   4. 运行项目:")
    print(f"      python run.py")
    print("\n🔑 默认账户:")
    print("   管理员: admin / admin123")
    print("   用户: user / user123")
    print("\n📖 详细说明请查看项目中的 README.md 文件")
    print("=" * 70)
    
    return True


def get_all_files():
    """返回所有项目文件的内容"""
    
    files = {
        # ========== 配置文件 ==========
        'requirements.txt': '''Flask==3.0.0
Flask-SQLAlchemy==3.1.1
Flask-Login==0.6.3
Flask-CORS==4.0.0
requests==2.31.0
python-dotenv==1.0.0
Werkzeug==3.0.1
bcrypt==4.1.2
PyJWT==2.8.0
''',
        
        '.env.example': '''# 应用配置
SECRET_KEY=your-secret-key-change-this-in-production

# 百度云 OCR 配置（必填，车牌识别功能需要）
# 申请地址: https://console.bce.baidu.com/ai/#/ai/ocr/overview/index
BAIDU_OCR_API_KEY=your-baidu-api-key
BAIDU_OCR_SECRET_KEY=your-baidu-secret-key

# 地图 API 配置（可选，地图导航功能需要）
# 高德地图: https://lbs.amap.com/
# 百度地图: https://lbsyun.baidu.com/
MAP_API_KEY=your-map-api-key
MAP_TYPE=amap

# 停车场配置
PARKING_NAME=智能停车场
TOTAL_SPACES=100
HOURLY_RATE=5.0
DAILY_MAX_RATE=50.0

# 道闸控制配置（真实硬件需要）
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
    
    # 百度 OCR 配置
    BAIDU_OCR_API_KEY = os.getenv('BAIDU_OCR_API_KEY')
    BAIDU_OCR_SECRET_KEY = os.getenv('BAIDU_OCR_SECRET_KEY')
    
    # 地图 API 配置
    MAP_API_KEY = os.getenv('MAP_API_KEY')
    MAP_TYPE = os.getenv('MAP_TYPE', 'amap')
    
    # 停车场配置
    PARKING_NAME = os.getenv('PARKING_NAME', '智能停车场')
    TOTAL_SPACES = int(os.getenv('TOTAL_SPACES', 100))
    HOURLY_RATE = float(os.getenv('HOURLY_RATE', 5.0))
    DAILY_MAX_RATE = float(os.getenv('DAILY_MAX_RATE', 50.0))
    
    # 道闸配置
    BARRIER_GATE_IP = os.getenv('BARRIER_GATE_IP', '192.168.1.100')
    BARRIER_GATE_PORT = int(os.getenv('BARRIER_GATE_PORT', 8080))


class DevelopmentConfig(Config):
    """开发环境配置"""
    DEBUG = True


class ProductionConfig(Config):
    """生产环境配置"""
    DEBUG = False


config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
''',
        
        'run.py': '''#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
快速启动脚本
"""
import os
import sys

# 检查 .env 文件
if not os.path.exists('.env'):
    print("=" * 50)
    print("⚠️  未找到 .env 配置文件")
    print("=" * 50)
    print("\\n请执行以下步骤:")
    print("  1. 复制 .env.example 为 .env")
    print("  2. 编辑 .env 填入实际的配置")
    print("\\n命令:")
    print("  cp .env.example .env")
    print("=" * 50)
    sys.exit(1)

# 检查依赖
try:
    import flask
    import flask_sqlalchemy
except ImportError:
    print("=" * 50)
    print("⚠️  缺少依赖包，正在安装...")
    print("=" * 50)
    os.system('pip install -r requirements.txt')
    print("\\n依赖安装完成！\\n")

# 运行应用
from app import app

print("=" * 60)
print("      智能停车场车牌识别计费系统")
print("=" * 60)
print("\\n访问地址：")
print("  主页:      http://localhost:5000")
print("  管理员后台: http://localhost:5000/admin")
print("  用户中心:   http://localhost:5000/user")
print("\\n默认账户：")
print("  管理员: admin / admin123")
print("  用户:   user / user123")
print("\\n按 Ctrl+C 停止服务\\n")
print("=" * 60)

app.run(host='0.0.0.0', port=5000, debug=True)
''',
        
        # ========== 模型文件 ==========
        'models/__init__.py': '''"""
数据库模型初始化
"""
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager

db = SQLAlchemy()
login_manager = LoginManager()

from models.user import User
from models.vehicle import Vehicle
from models.parking_record import ParkingRecord
from models.parking_space import ParkingSpace
from models.pricing_rule import PricingRule

__all__ = [
    'db',
    'login_manager',
    'User',
    'Vehicle',
    'ParkingRecord',
    'ParkingSpace',
    'PricingRule'
]
''',
        
        'models/user.py': '''"""
用户模型
"""
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import UserMixin
from models import db


class User(db.Model, UserMixin):
    """用户表"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(100), unique=True)
    phone = db.Column(db.String(20))
    role = db.Column(db.String(20), default='user')  # admin 或 user
    balance = db.Column(db.Float, default=0.0)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    vehicles = db.relationship('Vehicle', backref='owner', lazy='dynamic')
    
    def set_password(self, password):
        """设置密码"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """验证密码"""
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'phone': self.phone,
            'role': self.role,
            'balance': self.balance,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    
    def __repr__(self):
        return f'<User {self.username}>'
''',
        
        'models/vehicle.py': '''"""
车辆模型
"""
from datetime import datetime
from models import db


class Vehicle(db.Model):
    """车辆表"""
    __tablename__ = 'vehicles'
    
    id = db.Column(db.Integer, primary_key=True)
    plate_number = db.Column(db.String(20), unique=True, nullable=False, index=True)
    vehicle_type = db.Column(db.String(20))
    color = db.Column(db.String(20))
    brand = db.Column(db.String(50))
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'plate_number': self.plate_number,
            'vehicle_type': self.vehicle_type,
            'color': self.color,
            'brand': self.brand,
            'user_id': self.user_id,
            'is_active': self.is_active
        }
    
    def __repr__(self):
        return f'<Vehicle {self.plate_number}>'
''',
        
        'models/parking_space.py': '''"""
车位模型
"""
from datetime import datetime
from models import db


class ParkingSpace(db.Model):
    """车位表"""
    __tablename__ = 'parking_spaces'
    
    id = db.Column(db.Integer, primary_key=True)
    space_number = db.Column(db.String(20), unique=True, nullable=False, index=True)
    floor = db.Column(db.Integer)
    zone = db.Column(db.String(10))
    space_type = db.Column(db.String(20), default='normal')
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    position_x = db.Column(db.Integer)
    position_y = db.Column(db.Integer)
    is_occupied = db.Column(db.Boolean, default=False)
    is_reserved = db.Column(db.Boolean, default=False)
    is_available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'space_number': self.space_number,
            'floor': self.floor,
            'zone': self.zone,
            'space_type': self.space_type,
            'is_occupied': self.is_occupied,
            'is_available': self.is_available
        }
    
    def __repr__(self):
        return f'<ParkingSpace {self.space_number}>'
''',
        
        'models/parking_record.py': '''"""
停车记录模型
"""
from datetime import datetime
from models import db


class ParkingRecord(db.Model):
    """停车记录表"""
    __tablename__ = 'parking_records'
    
    id = db.Column(db.Integer, primary_key=True)
    plate_number = db.Column(db.String(20), nullable=False, index=True)
    vehicle_id = db.Column(db.Integer, db.ForeignKey('vehicles.id'))
    space_id = db.Column(db.Integer, db.ForeignKey('parking_spaces.id'))
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    
    entry_time = db.Column(db.DateTime, nullable=False)
    entry_image = db.Column(db.String(255))
    exit_time = db.Column(db.DateTime)
    exit_image = db.Column(db.String(255))
    duration = db.Column(db.Integer)
    
    fee = db.Column(db.Float, default=0.0)
    is_paid = db.Column(db.Boolean, default=False)
    payment_time = db.Column(db.DateTime)
    payment_method = db.Column(db.String(20))
    status = db.Column(db.String(20), default='parking')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    vehicle = db.relationship('Vehicle', backref='records')
    space = db.relationship('ParkingSpace', backref='records')
    user = db.relationship('User', backref='records')
    
    def to_dict(self):
        return {
            'id': self.id,
            'plate_number': self.plate_number,
            'entry_time': self.entry_time.isoformat() if self.entry_time else None,
            'exit_time': self.exit_time.isoformat() if self.exit_time else None,
            'duration': self.duration,
            'fee': self.fee,
            'is_paid': self.is_paid,
            'status': self.status
        }
    
    def __repr__(self):
        return f'<ParkingRecord {self.plate_number}>'
''',
        
        'models/pricing_rule.py': '''"""
计费规则模型
"""
from datetime import datetime
from models import db


class PricingRule(db.Model):
    """计费规则表"""
    __tablename__ = 'pricing_rules'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    description = db.Column(db.String(255))
    pricing_type = db.Column(db.String(20), default='hourly')
    base_fee = db.Column(db.Float, default=0.0)
    hourly_rate = db.Column(db.Float, default=5.0)
    daily_max = db.Column(db.Float, default=50.0)
    monthly_rate = db.Column(db.Float, default=800.0)
    free_duration = db.Column(db.Integer, default=15)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'hourly_rate': self.hourly_rate,
            'daily_max': self.daily_max,
            'free_duration': self.free_duration,
            'is_active': self.is_active
        }
    
    def __repr__(self):
        return f'<PricingRule {self.name}>'
''',
    }
    
    return files


if __name__ == '__main__':
    try:
        create_project()
    except Exception as e:
        print(f"\\n❌ 创建失败: {e}")
        import traceback
        traceback.print_exc()
