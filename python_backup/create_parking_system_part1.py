#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
智能停车场系统 - 完整项目生成器
运行此脚本即可在本地创建完整项目

使用方法：
1. 保存此文件为 create_parking_system.py
2. 运行: python create_parking_system.py
3. 等待项目创建完成
"""

import os

# ==================== 所有文件内容 ====================

FILES = {
    # 主应用
    'app.py': '''"""
智能停车场车牌识别计费系统 - 主应用
"""
import os
from flask import Flask, render_template, send_from_directory
from flask_cors import CORS
from config import config
from models import db, login_manager
from services.baidu_ocr import baidu_ocr_service
from services.map_service import map_service
from services.barrier_control import barrier_control_service


def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    
    db.init_app(app)
    login_manager.init_app(app)
    CORS(app)
    
    baidu_ocr_service.init_app(app)
    map_service.init_app(app)
    barrier_control_service.init_app(app)
    
    from api import register_blueprints
    register_blueprints(app)
    
    with app.app_context():
        db.create_all()
        init_default_data(app)
    
    @app.route('/')
    def index():
        return render_template('index.html')
    
    @app.route('/admin')
    def admin():
        return render_template('admin/index.html')
    
    @app.route('/user')
    def user():
        return render_template('user/index.html')
    
    return app


def init_default_data(app):
    from models import User, ParkingSpace, PricingRule
    
    if not User.query.filter_by(username='admin').first():
        admin = User(username='admin', email='admin@parking.com', role='admin')
        admin.set_password('admin123')
        db.session.add(admin)
    
    if not User.query.filter_by(username='user').first():
        user = User(username='user', email='user@parking.com', role='user')
        user.set_password('user123')
        db.session.add(user)
    
    if ParkingSpace.query.count() == 0:
        for i in range(1, 101):
            floor = (i - 1) // 30 + 1
            zone = chr(65 + ((i - 1) % 30) // 10)
            space_number = f"{floor}F{zone}{((i - 1) % 10) + 1:02d}"
            space = ParkingSpace(space_number=space_number, floor=floor, zone=zone)
            db.session.add(space)
    
    if PricingRule.query.count() == 0:
        rule = PricingRule(name='标准计费', hourly_rate=5.0, daily_max=50.0, free_duration=15)
        db.session.add(rule)
    
    db.session.commit()


app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
''',

    'run.py': '''"""快速启动脚本"""
import os
import sys

if not os.path.exists('.env'):
    print("⚠️  未找到 .env 文件")
    print("请复制 .env.example 为 .env 并配置")
    sys.exit(1)

try:
    import flask
except ImportError:
    print("正在安装依赖...")
    os.system('pip install -r requirements.txt')

from app import app

print("=" * 50)
print("智能停车场车牌识别计费系统")
print("=" * 50)
print("\\n访问地址：")
print("  主页：http://localhost:5000")
print("  管理员：http://localhost:5000/admin")
print("  用户：http://localhost:5000/user")
print("\\n默认账号：admin / admin123")
print("\\n按 Ctrl+C 停止服务\\n")

app.run(host='0.0.0.0', port=5000, debug=True)
''',

    'config.py': '''"""配置文件"""
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key')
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
SECRET_KEY=your-secret-key-change-this

# 百度云 OCR 配置（必填）
BAIDU_OCR_API_KEY=your-api-key
BAIDU_OCR_SECRET_KEY=your-secret-key

# 地图 API 配置（可选）
MAP_API_KEY=your-map-api-key
MAP_TYPE=amap

# 停车场配置
TOTAL_SPACES=100
HOURLY_RATE=5.0
DAILY_MAX_RATE=50.0
''',

    # Models
    'models/__init__.py': '''"""数据库模型"""
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager

db = SQLAlchemy()
login_manager = LoginManager()

from models.user import User
from models.vehicle import Vehicle
from models.parking_record import ParkingRecord
from models.parking_space import ParkingSpace
from models.pricing_rule import PricingRule

__all__ = ['db', 'login_manager', 'User', 'Vehicle', 'ParkingRecord', 'ParkingSpace', 'PricingRule']
''',

    'models/user.py': '''"""用户模型"""
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
from flask_login import UserMixin
from models import db

class User(db.Model, UserMixin):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    email = db.Column(db.String(100), unique=True)
    phone = db.Column(db.String(20))
    role = db.Column(db.String(20), default='user')
    balance = db.Column(db.Float, default=0.0)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    vehicles = db.relationship('Vehicle', backref='owner', lazy='dynamic')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'phone': self.phone,
            'role': self.role,
            'balance': self.balance,
            'is_active': self.is_active
        }
''',

    'models/vehicle.py': '''"""车辆模型"""
from datetime import datetime
from models import db

class Vehicle(db.Model):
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
            'user_id': self.user_id
        }
''',

    'models/parking_space.py': '''"""车位模型"""
from datetime import datetime
from models import db

class ParkingSpace(db.Model):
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
            'is_occupied': self.is_occupied
        }
''',

    'models/parking_record.py': '''"""停车记录模型"""
from datetime import datetime
from models import db

class ParkingRecord(db.Model):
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
''',

    'models/pricing_rule.py': '''"""计费规则模型"""
from datetime import datetime
from models import db

class PricingRule(db.Model):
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
            'free_duration': self.free_duration
        }
''',
}

# 继续添加更多文件...
# (由于长度限制，这里展示部分核心文件，完整版请继续查看)
