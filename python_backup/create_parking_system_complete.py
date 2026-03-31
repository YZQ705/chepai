#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
智能停车场系统 - 完整项目生成器
运行此脚本即可创建包含所有文件的完整项目

使用方法：
1. 将此文件保存到您的电脑（例如：create_parking_system.py）
2. 运行：python create_parking_system.py
3. 进入生成的 parking_system 文件夹
4. 运行：python run.py
"""

import os
import sys

def create_project():
    """创建完整项目"""
    print("=" * 70)
    print("         智能停车场车牌识别计费系统 - 项目生成器")
    print("=" * 70)
    print()
    
    project_name = "parking_system"
    base_dir = os.path.join(os.getcwd(), project_name)
    
    if os.path.exists(base_dir):
        print(f"❌ 错误: 目录 '{project_name}' 已存在!")
        print("   请删除或重命名后重试")
        return False
    
    print(f"正在创建项目: {base_dir}\n")
    
    # 创建目录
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
    
    # 创建文件
    files = get_all_files()
    
    print(f"\n[步骤 2/3] 创建项目文件 ({len(files)} 个文件)...")
    for filename, content in files.items():
        file_path = os.path.join(base_dir, filename)
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f"  ✓ {filename}")
    
    print(f"\n[步骤 3/3] 完成!")
    print("\n" + "=" * 70)
    print("✓ 项目创建成功!")
    print("=" * 70)
    print(f"\n📁 项目位置: {base_dir}")
    print("\n🚀 下一步:")
    print(f"   1. cd {project_name}")
    print(f"   2. 复制 .env.example 为 .env 并配置")
    print(f"   3. pip install -r requirements.txt")
    print(f"   4. python run.py")
    print("\n🔑 默认账户:")
    print("   管理员: admin / admin123")
    print("   用户: user / user123")
    print("=" * 70)
    
    return True


def get_all_files():
    """返回所有项目文件"""
    
    files = {
        # ========== 核心配置文件 ==========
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

# 停车场配置
TOTAL_SPACES=100
HOURLY_RATE=5.0
DAILY_MAX_RATE=50.0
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

        'app.py': '''"""主应用"""
import os
from flask import Flask, render_template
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
    
    @app.errorhandler(404)
    def not_found(error):
        return render_template('404.html'), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return render_template('500.html'), 500
    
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

        'run.py': '''"""启动脚本"""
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

print("=" * 60)
print("      智能停车场车牌识别计费系统")
print("=" * 60)
print("\\n访问地址：")
print("  主页:      http://localhost:5000")
print("  管理员:    http://localhost:5000/admin")
print("  用户:      http://localhost:5000/user")
print("\\n默认账户：")
print("  管理员: admin / admin123")
print("  用户:   user / user123")
print("\\n按 Ctrl+C 停止服务\\n")

app.run(host='0.0.0.0', port=5000, debug=True)
''',

        # ========== Models ==========
        'models/__init__.py': '''"""数据模型"""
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
    is_occupied = db.Column(db.Boolean, default=False)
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
    exit_time = db.Column(db.DateTime)
    duration = db.Column(db.Integer)
    
    fee = db.Column(db.Float, default=0.0)
    is_paid = db.Column(db.Boolean, default=False)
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
    hourly_rate = db.Column(db.Float, default=5.0)
    daily_max = db.Column(db.Float, default=50.0)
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

        # ========== Services ==========
        'services/__init__.py': '''"""服务层"""
from services.baidu_ocr import BaiduOCRService
from services.billing import BillingService
from services.map_service import MapService
from services.barrier_control import BarrierControlService

baidu_ocr_service = BaiduOCRService()
billing_service = BillingService()
map_service = MapService()
barrier_control_service = BarrierControlService()
''',

        'services/baidu_ocr.py': '''"""百度OCR服务"""
import base64
import requests
from datetime import datetime, timedelta
from flask import current_app

class BaiduOCRService:
    def __init__(self):
        self.api_key = None
        self.secret_key = None
        self.access_token = None
        self.token_expire_time = None
    
    def init_app(self, app):
        with app.app_context():
            self.api_key = current_app.config.get('BAIDU_OCR_API_KEY')
            self.secret_key = current_app.config.get('BAIDU_OCR_SECRET_KEY')
    
    def get_access_token(self):
        if self.access_token and self.token_expire_time:
            if datetime.now() < self.token_expire_time:
                return self.access_token
        
        url = 'https://aip.baidubce.com/oauth/2.0/token'
        params = {
            'grant_type': 'client_credentials',
            'client_id': self.api_key,
            'client_secret': self.secret_key
        }
        
        try:
            response = requests.post(url, params=params)
            result = response.json()
            
            if 'access_token' in result:
                self.access_token = result['access_token']
                expires_in = result.get('expires_in', 2592000)
                self.token_expire_time = datetime.now() + timedelta(seconds=expires_in - 3600)
                return self.access_token
            else:
                raise Exception(f"获取token失败: {result.get('error_description', '未知错误')}")
        except Exception as e:
            raise Exception(f"百度OCR认证失败: {str(e)}")
    
    def recognize_plate(self, image_data=None, image_url=None):
        try:
            access_token = self.get_access_token()
            url = f'https://aip.baidubce.com/rest/2.0/ocr/v1/license_plate?access_token={access_token}'
            
            if image_data:
                image_base64 = base64.b64encode(image_data).decode('utf-8')
                data = {'image': image_base64}
            elif image_url:
                data = {'url': image_url}
            else:
                return {'success': False, 'message': '请提供图片数据或URL'}
            
            headers = {'Content-Type': 'application/x-www-form-urlencoded'}
            response = requests.post(url, data=data, headers=headers)
            result = response.json()
            
            if 'words_result' in result:
                plate_info = result['words_result']
                return {
                    'success': True,
                    'plate_number': plate_info.get('number', ''),
                    'color': plate_info.get('color', ''),
                    'message': '识别成功'
                }
            else:
                return {
                    'success': False,
                    'message': result.get('error_msg', '识别失败')
                }
        except Exception as e:
            return {'success': False, 'message': f'识别异常: {str(e)}'}
''',

        'services/billing.py': '''"""计费服务"""
from datetime import datetime
from flask import current_app
from models import db, PricingRule, ParkingRecord

class BillingService:
    @staticmethod
    def calculate_fee(record_id):
        record = ParkingRecord.query.get(record_id)
        if not record:
            raise ValueError('停车记录不存在')
        
        exit_time = record.exit_time or datetime.utcnow()
        duration_delta = exit_time - record.entry_time
        duration_minutes = int(duration_delta.total_seconds() / 60)
        
        rule = BillingService.get_applicable_rule(record)
        fee = BillingService.apply_pricing_rule(duration_minutes, rule)
        
        return {'fee': fee, 'duration': duration_minutes}
    
    @staticmethod
    def get_applicable_rule(record):
        rule = PricingRule.query.filter_by(is_active=True).first()
        if not rule:
            rule = PricingRule(
                hourly_rate=current_app.config.get('HOURLY_RATE', 5.0),
                daily_max=current_app.config.get('DAILY_MAX_RATE', 50.0),
                free_duration=15
            )
        return rule
    
    @staticmethod
    def apply_pricing_rule(duration_minutes, rule):
        if not rule:
            hourly_rate = 5.0
            daily_max = 50.0
            free_duration = 15
        else:
            hourly_rate = rule.hourly_rate or 5.0
            daily_max = rule.daily_max or 50.0
            free_duration = rule.free_duration or 0
        
        if duration_minutes <= free_duration:
            return 0.0
        
        chargeable_minutes = duration_minutes - free_duration
        hours = (chargeable_minutes + 59) // 60
        fee = hours * hourly_rate
        
        if fee > daily_max:
            fee = daily_max
        
        return round(fee, 2)
    
    @staticmethod
    def process_payment(record_id, payment_method='alipay'):
        record = ParkingRecord.query.get(record_id)
        if not record:
            raise ValueError('停车记录不存在')
        
        if record.is_paid:
            raise ValueError('该记录已支付')
        
        billing_result = BillingService.calculate_fee(record_id)
        fee = billing_result['fee']
        
        record.fee = fee
        record.duration = billing_result['duration']
        record.is_paid = True
        record.payment_time = datetime.utcnow()
        record.payment_method = payment_method
        record.status = 'completed'
        
        db.session.commit()
        
        return {'success': True, 'fee': fee, 'message': '支付成功'}
''',

        'services/map_service.py': '''"""地图服务"""
import requests
from flask import current_app

class MapService:
    def __init__(self):
        self.api_key = None
        self.map_type = None
    
    def init_app(self, app):
        with app.app_context():
            self.api_key = current_app.config.get('MAP_API_KEY')
            self.map_type = current_app.config.get('MAP_TYPE', 'amap')
    
    def get_navigation_url(self, lat, lng, name='停车场'):
        if self.map_type == 'amap':
            return f"https://uri.amap.com/marker?position={lng},{lat}&name={name}"
        else:
            return f"http://api.map.baidu.com/direction?destination=latlng:{lat},{lng}&mode=driving"
    
    def geocode(self, address):
        try:
            if self.map_type == 'amap':
                url = 'https://restapi.amap.com/v3/geocode/geo'
                params = {'key': self.api_key, 'address': address}
                response = requests.get(url, params=params)
                result = response.json()
                
                if result.get('status') == '1' and result.get('geocodes'):
                    location = result['geocodes'][0]['location'].split(',')
                    return {'lat': float(location[1]), 'lng': float(location[0])}
            return None
        except:
            return None
''',

        'services/barrier_control.py': '''"""道闸控制服务"""
import time
from datetime import datetime
from flask import current_app
from models import db, ParkingRecord, ParkingSpace

class BarrierControlService:
    def __init__(self):
        self.gate_ip = None
        self.gate_port = None
        self.simulation_mode = True
    
    def init_app(self, app):
        with app.app_context():
            self.gate_ip = current_app.config.get('BARRIER_GATE_IP', '192.168.1.100')
            self.gate_port = current_app.config.get('BARRIER_GATE_PORT', 8080)
    
    def open_gate(self, gate_type='entry'):
        timestamp = datetime.utcnow().isoformat()
        
        if self.simulation_mode:
            print(f"[模拟] 打开{gate_type}道闸")
            time.sleep(0.5)
            return {'success': True, 'message': f'{gate_type}道闸已打开（模拟）', 'timestamp': timestamp}
        else:
            return {'success': True, 'message': f'{gate_type}道闸已打开', 'timestamp': timestamp}
    
    def close_gate(self, gate_type='entry'):
        timestamp = datetime.utcnow().isoformat()
        return {'success': True, 'message': f'{gate_type}道闸已关闭', 'timestamp': timestamp}
    
    def process_entry(self, plate_number, image_path=None, space_id=None):
        existing_record = ParkingRecord.query.filter_by(plate_number=plate_number, status='parking').first()
        
        if existing_record:
            return {'success': False, 'message': f'车辆 {plate_number} 已在场内'}
        
        if not space_id:
            available_space = ParkingSpace.query.filter_by(is_occupied=False, is_available=True).first()
            
            if not available_space:
                return {'success': False, 'message': '停车场已满'}
            
            space_id = available_space.id
        else:
            available_space = ParkingSpace.query.get(space_id)
            if not available_space or available_space.is_occupied:
                return {'success': False, 'message': '指定车位不可用'}
        
        record = ParkingRecord(
            plate_number=plate_number,
            space_id=space_id,
            entry_time=datetime.utcnow(),
            status='parking'
        )
        
        available_space.is_occupied = True
        
        db.session.add(record)
        db.session.commit()
        
        gate_result = self.open_gate('entry')
        
        return {
            'success': True,
            'message': '车辆入场成功',
            'record_id': record.id,
            'space_number': available_space.space_number,
            'gate_result': gate_result
        }
    
    def process_exit(self, plate_number, image_path=None):
        record = ParkingRecord.query.filter_by(plate_number=plate_number, status='parking').first()
        
        if not record:
            return {'success': False, 'message': f'未找到车辆 {plate_number} 的入场记录'}
        
        if not record.is_paid:
            from services.billing import BillingService
            billing_result = BillingService.calculate_fee(record.id)
            return {
                'success': False,
                'message': '请先支付停车费用',
                'fee': billing_result['fee'],
                'duration': billing_result['duration']
            }
        
        record.exit_time = datetime.utcnow()
        record.status = 'completed'
        
        if record.space:
            record.space.is_occupied = False
        
        db.session.commit()
        
        gate_result = self.open_gate('exit')
        
        return {
            'success': True,
            'message': '车辆出场成功',
            'record_id': record.id,
            'gate_result': gate_result
        }
''',

        # ========== Utils ==========
        'utils/__init__.py': '''"""工具函数"""
from utils.auth import generate_token, verify_token, login_required, admin_required

__all__ = ['generate_token', 'verify_token', 'login_required', 'admin_required']
''',

        'utils/auth.py': '''"""认证工具"""
import jwt
from datetime import datetime, timedelta
from functools import wraps
from flask import request, jsonify, current_app
from models import db, User

def generate_token(user_id, role='user'):
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.utcnow() + timedelta(days=7),
        'iat': datetime.utcnow()
    }
    token = jwt.encode(payload, current_app.config['SECRET_KEY'], algorithm='HS256')
    return token

def verify_token(token):
    try:
        payload = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=['HS256'])
        return payload
    except:
        return None

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization')
        
        if not token:
            return jsonify({'error': '缺少认证令牌'}), 401
        
        if token.startswith('Bearer '):
            token = token[7:]
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': '无效或过期的令牌'}), 401
        
        user = User.query.get(payload['user_id'])
        if not user or not user.is_active:
            return jsonify({'error': '用户不存在或已被禁用'}), 401
        
        request.current_user = user
        
        return f(*args, **kwargs)
    
    return decorated_function

def admin_required(f):
    @wraps(f)
    @login_required
    def decorated_function(*args, **kwargs):
        if request.current_user.role != 'admin':
            return jsonify({'error': '需要管理员权限'}), 403
        
        return f(*args, **kwargs)
    
    return decorated_function
''',

        'utils/helpers.py': '''"""辅助函数"""
import os
from datetime import datetime
from werkzeug.utils import secure_filename
from flask import current_app

def save_upload_file(file, upload_folder='uploads'):
    if not file:
        return None
    
    upload_path = os.path.join(current_app.root_path, upload_folder)
    if not os.path.exists(upload_path):
        os.makedirs(upload_path)
    
    filename = secure_filename(file.filename)
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    unique_filename = f"{timestamp}_{filename}"
    
    file_path = os.path.join(upload_path, unique_filename)
    file.save(file_path)
    
    return os.path.join(upload_folder, unique_filename)

def format_datetime(dt):
    if not dt:
        return None
    return dt.strftime('%Y-%m-%d %H:%M:%S')

def format_duration(minutes):
    if not minutes:
        return '0分钟'
    
    hours = minutes // 60
    mins = minutes % 60
    
    if hours > 0:
        return f"{hours}小时{mins}分钟"
    else:
        return f"{mins}分钟"
''',

        # ========== API ==========
        'api/__init__.py': '''"""API路由"""
from flask import Blueprint
from api.admin import admin_bp
from api.user import user_bp
from api.plate_recognition import plate_bp
from api.parking import parking_bp
from api.barrier import barrier_bp

def register_blueprints(app):
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(user_bp, url_prefix='/api/user')
    app.register_blueprint(plate_bp, url_prefix='/api/plate')
    app.register_blueprint(parking_bp, url_prefix='/api/parking')
    app.register_blueprint(barrier_bp, url_prefix='/api/barrier')
''',

        'api/admin.py': '''"""管理员API"""
from flask import Blueprint, request, jsonify
from datetime import datetime
from models import db, User, Vehicle, ParkingRecord, ParkingSpace, PricingRule
from utils import admin_required, generate_token

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    user = User.query.filter_by(username=username, role='admin').first()
    
    if not user or not user.check_password(password):
        return jsonify({'error': '用户名或密码错误'}), 401
    
    token = generate_token(user.id, user.role)
    
    return jsonify({'message': '登录成功', 'token': token, 'user': user.to_dict()})

@admin_bp.route('/dashboard', methods=['GET'])
@admin_required
def dashboard():
    total_users = User.query.filter_by(role='user').count()
    total_spaces = ParkingSpace.query.count()
    available_spaces = ParkingSpace.query.filter_by(is_occupied=False, is_available=True).count()
    current_parking = ParkingRecord.query.filter_by(status='parking').count()
    
    return jsonify({
        'total_users': total_users,
        'total_spaces': total_spaces,
        'available_spaces': available_spaces,
        'current_parking': current_parking
    })

@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_users():
    users = User.query.filter_by(role='user').all()
    return jsonify({'users': [user.to_dict() for user in users]})

@admin_bp.route('/parking-records', methods=['GET'])
@admin_required
def get_parking_records():
    records = ParkingRecord.query.order_by(ParkingRecord.entry_time.desc()).limit(50).all()
    return jsonify({'records': [record.to_dict() for record in records]})
''',

        'api/user.py': '''"""用户API"""
from flask import Blueprint, request, jsonify
from models import db, User, Vehicle, ParkingRecord
from utils import login_required, generate_token

user_bp = Blueprint('user', __name__)

@user_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    email = data.get('email')
    
    if User.query.filter_by(username=username).first():
        return jsonify({'error': '用户名已存在'}), 400
    
    user = User(username=username, email=email, role='user')
    user.set_password(password)
    
    db.session.add(user)
    db.session.commit()
    
    token = generate_token(user.id, user.role)
    
    return jsonify({'message': '注册成功', 'token': token, 'user': user.to_dict()}), 201

@user_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    user = User.query.filter_by(username=username, role='user').first()
    
    if not user or not user.check_password(password):
        return jsonify({'error': '用户名或密码错误'}), 401
    
    token = generate_token(user.id, user.role)
    
    return jsonify({'message': '登录成功', 'token': token, 'user': user.to_dict()})

@user_bp.route('/profile', methods=['GET'])
@login_required
def get_profile():
    return jsonify(request.current_user.to_dict())

@user_bp.route('/vehicles', methods=['GET'])
@login_required
def get_vehicles():
    vehicles = Vehicle.query.filter_by(user_id=request.current_user.id, is_active=True).all()
    return jsonify({'vehicles': [vehicle.to_dict() for vehicle in vehicles]})

@user_bp.route('/vehicles', methods=['POST'])
@login_required
def add_vehicle():
    data = request.get_json()
    plate_number = data.get('plate_number')
    
    if Vehicle.query.filter_by(plate_number=plate_number).first():
        return jsonify({'error': '该车牌已被绑定'}), 400
    
    vehicle = Vehicle(
        plate_number=plate_number,
        vehicle_type=data.get('vehicle_type'),
        color=data.get('color'),
        brand=data.get('brand'),
        user_id=request.current_user.id
    )
    
    db.session.add(vehicle)
    db.session.commit()
    
    return jsonify({'message': '车辆已添加', 'vehicle': vehicle.to_dict()}), 201

@user_bp.route('/parking-records', methods=['GET'])
@login_required
def get_parking_records():
    records = ParkingRecord.query.filter_by(user_id=request.current_user.id).order_by(ParkingRecord.entry_time.desc()).all()
    return jsonify({'records': [record.to_dict() for record in records]})

@user_bp.route('/parking-records/<int:record_id>/pay', methods=['POST'])
@login_required
def pay_parking_fee(record_id):
    record = ParkingRecord.query.filter_by(id=record_id, user_id=request.current_user.id).first()
    
    if not record:
        return jsonify({'error': '停车记录不存在'}), 404
    
    if record.is_paid:
        return jsonify({'error': '该记录已支付'}), 400
    
    from services.billing import BillingService
    result = BillingService.process_payment(record_id, 'alipay')
    
    if result['success']:
        return jsonify(result)
    else:
        return jsonify({'error': result['message']}), 400
''',

        'api/plate_recognition.py': '''"""车牌识别API"""
from flask import Blueprint, request, jsonify
from services.baidu_ocr import baidu_ocr_service

plate_bp = Blueprint('plate', __name__)

@plate_bp.route('/recognize', methods=['POST'])
def recognize_plate():
    if 'image' in request.files:
        file = request.files['image']
        image_data = file.read()
        result = baidu_ocr_service.recognize_plate(image_data=image_data)
        return jsonify(result)
    
    elif request.is_json:
        data = request.get_json()
        image_url = data.get('image_url')
        result = baidu_ocr_service.recognize_plate(image_url=image_url)
        return jsonify(result)
    
    else:
        return jsonify({'error': '请上传图片或提供图片URL'}), 400
''',

        'api/parking.py': '''"""停车管理API"""
from flask import Blueprint, request, jsonify
from models import db, ParkingRecord, ParkingSpace
from utils import login_required

parking_bp = Blueprint('parking', __name__)

@parking_bp.route('/status', methods=['GET'])
def get_parking_status():
    total_spaces = ParkingSpace.query.filter_by(is_available=True).count()
    occupied_spaces = ParkingSpace.query.filter_by(is_occupied=True, is_available=True).count()
    available_spaces = total_spaces - occupied_spaces
    
    return jsonify({
        'total_spaces': total_spaces,
        'occupied_spaces': occupied_spaces,
        'available_spaces': available_spaces,
        'occupancy_rate': round(occupied_spaces / total_spaces * 100, 1) if total_spaces > 0 else 0
    })

@parking_bp.route('/spaces', methods=['GET'])
def get_available_spaces():
    spaces = ParkingSpace.query.filter_by(is_occupied=False, is_available=True).all()
    return jsonify({'spaces': [space.to_dict() for space in spaces]})

@parking_bp.route('/entry', methods=['POST'])
def vehicle_entry():
    data = request.get_json()
    plate_number = data.get('plate_number')
    
    from services.barrier_control import barrier_control_service
    result = barrier_control_service.process_entry(plate_number, data.get('image_path'), data.get('space_id'))
    
    if result['success']:
        return jsonify(result), 201
    else:
        return jsonify({'error': result['message']}), 400

@parking_bp.route('/exit', methods=['POST'])
def vehicle_exit():
    data = request.get_json()
    plate_number = data.get('plate_number')
    
    from services.barrier_control import barrier_control_service
    result = barrier_control_service.process_exit(plate_number, data.get('image_path'))
    
    if result['success']:
        return jsonify(result)
    else:
        return jsonify(result), 400

@parking_bp.route('/current-parking', methods=['GET'])
def get_current_parking():
    records = ParkingRecord.query.filter_by(status='parking').all()
    return jsonify({'records': [record.to_dict() for record in records]})
''',

        'api/barrier.py': '''"""道闸控制API"""
from flask import Blueprint, request, jsonify
from services.barrier_control import barrier_control_service

barrier_bp = Blueprint('barrier', __name__)

@barrier_bp.route('/open', methods=['POST'])
def open_gate():
    data = request.get_json()
    gate_type = data.get('gate_type', 'entry')
    result = barrier_control_service.open_gate(gate_type)
    return jsonify(result)

@barrier_bp.route('/close', methods=['POST'])
def close_gate():
    data = request.get_json()
    gate_type = data.get('gate_type', 'entry')
    result = barrier_control_service.close_gate(gate_type)
    return jsonify(result)

@barrier_bp.route('/status', methods=['GET'])
def get_gate_status():
    gate_type = request.args.get('gate_type', 'entry')
    result = barrier_control_service.get_gate_status(gate_type) if hasattr(barrier_control_service, 'get_gate_status') else {'status': 'ok'}
    return jsonify(result)
''',

        # ========== Templates ==========
        'templates/index.html': '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>智能停车场管理系统</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Microsoft YaHei', Arial, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
        }
        .container { text-align: center; padding: 40px; }
        h1 {
            color: white;
            font-size: 48px;
            margin-bottom: 20px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .subtitle { color: rgba(255, 255, 255, 0.9); font-size: 18px; margin-bottom: 40px; }
        .button-group { display: flex; gap: 30px; justify-content: center; margin-top: 40px; }
        .btn {
            padding: 20px 50px;
            font-size: 18px;
            border: none;
            border-radius: 30px;
            cursor: pointer;
            transition: all 0.3s ease;
            text-decoration: none;
            display: inline-block;
        }
        .btn-admin { background: white; color: #667eea; }
        .btn-user { background: rgba(255, 255, 255, 0.2); color: white; border: 2px solid white; }
        .btn:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.3); }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚗 智能停车场管理系统</h1>
        <p class="subtitle">车牌识别 · 智能计费 · 地图引导 · 道闸控制</p>
        <div class="button-group">
            <a href="/admin" class="btn btn-admin">管理员入口</a>
            <a href="/user" class="btn btn-user">用户入口</a>
        </div>
    </div>
</body>
</html>
''',

        'templates/admin/index.html': '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>管理员后台</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Microsoft YaHei', Arial, sans-serif; background: #f5f5f5; }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px 40px;
        }
        .container { max-width: 1200px; margin: 0 auto; padding: 30px; }
        .card {
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            padding: 25px;
            margin-bottom: 20px;
        }
        .dashboard-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
        .stat-card { background: white; padding: 25px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .stat-card h3 { color: #999; font-size: 14px; margin-bottom: 10px; }
        .stat-card .number { font-size: 32px; font-weight: bold; color: #667eea; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
        th { background: #f8f9fa; font-weight: bold; color: #666; }
        .btn { padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; }
        .btn-primary { background: #667eea; color: white; }
        .login-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; }
        .login-box { background: white; padding: 40px; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.2); width: 100%; max-width: 400px; }
        .form-group { margin-bottom: 20px; }
        .form-group label { display: block; margin-bottom: 8px; color: #666; }
        .form-group input { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 5px; }
    </style>
</head>
<body>
    <div id="loginPage" class="login-container">
        <div class="login-box">
            <h2 style="text-align: center; margin-bottom: 30px;">管理员登录</h2>
            <div class="form-group">
                <label>用户名</label>
                <input type="text" id="username" placeholder="请输入用户名">
            </div>
            <div class="form-group">
                <label>密码</label>
                <input type="password" id="password" placeholder="请输入密码">
            </div>
            <button class="btn btn-primary" style="width: 100%;" onclick="login()">登录</button>
            <p style="text-align: center; margin-top: 20px; color: #999;">默认账号: admin / admin123</p>
        </div>
    </div>
    
    <div id="mainPage" style="display: none;">
        <div class="header"><h1>智能停车场管理系统 - 管理员后台</h1></div>
        <div class="container">
            <div class="dashboard-grid">
                <div class="stat-card"><h3>总车位数</h3><div class="number" id="totalSpaces">-</div></div>
                <div class="stat-card"><h3>空闲车位</h3><div class="number" id="availableSpaces">-</div></div>
                <div class="stat-card"><h3>在场车辆</h3><div class="number" id="currentParking">-</div></div>
                <div class="stat-card"><h3>用户总数</h3><div class="number" id="totalUsers">-</div></div>
            </div>
            <div class="card">
                <h3 style="margin-bottom: 15px;">当前在场车辆</h3>
                <table><thead><tr><th>车牌号</th><th>入场时间</th><th>车位号</th></tr></thead><tbody id="currentParkingList"></tbody></table>
            </div>
        </div>
    </div>
    
    <script>
        let token = localStorage.getItem('admin_token');
        if (token) {
            document.getElementById('loginPage').style.display = 'none';
            document.getElementById('mainPage').style.display = 'block';
            loadDashboard();
        }
        
        async function login() {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    username: document.getElementById('username').value,
                    password: document.getElementById('password').value
                })
            });
            const data = await response.json();
            if (response.ok) {
                localStorage.setItem('admin_token', data.token);
                location.reload();
            } else {
                alert(data.error);
            }
        }
        
        async function loadDashboard() {
            const response = await fetch('/api/admin/dashboard', {
                headers: {'Authorization': `Bearer ${token}`}
            });
            const data = await response.json();
            document.getElementById('totalSpaces').textContent = data.total_spaces;
            document.getElementById('availableSpaces').textContent = data.available_spaces;
            document.getElementById('currentParking').textContent = data.current_parking;
            document.getElementById('totalUsers').textContent = data.total_users;
        }
    </script>
</body>
</html>
''',

        'templates/user/index.html': '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>用户中心</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Microsoft YaHei', Arial, sans-serif; background: #f5f5f5; }
        .header {
            background: linear-gradient(135deg, #4caf50 0%, #45a049 100%);
            color: white;
            padding: 20px 40px;
        }
        .container { max-width: 1200px; margin: 0 auto; padding: 30px; }
        .card {
            background: white;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            padding: 25px;
            margin-bottom: 20px;
        }
        .balance-card {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            margin-bottom: 20px;
        }
        .balance-card h2 { font-size: 36px; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #eee; }
        th { background: #f8f9fa; font-weight: bold; color: #666; }
        .btn { padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; }
        .btn-primary { background: #4caf50; color: white; }
        .login-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; }
        .login-box { background: white; padding: 40px; border-radius: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.2); width: 100%; max-width: 400px; }
        .form-group { margin-bottom: 20px; }
        .form-group label { display: block; margin-bottom: 8px; color: #666; }
        .form-group input { width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 5px; }
        .tabs { display: flex; margin-bottom: 20px; }
        .tab {
            flex: 1;
            padding: 15px;
            text-align: center;
            cursor: pointer;
            border-bottom: 3px solid transparent;
        }
        .tab.active { border-bottom-color: #4caf50; color: #4caf50; font-weight: bold; }
    </style>
</head>
<body>
    <div id="loginPage" class="login-container">
        <div class="login-box">
            <h2 style="text-align: center; margin-bottom: 30px;">用户登录</h2>
            <div class="tabs">
                <div class="tab active" onclick="switchTab('login')">登录</div>
                <div class="tab" onclick="switchTab('register')">注册</div>
            </div>
            <div id="loginForm">
                <div class="form-group">
                    <label>用户名</label>
                    <input type="text" id="username" placeholder="请输入用户名">
                </div>
                <div class="form-group">
                    <label>密码</label>
                    <input type="password" id="password" placeholder="请输入密码">
                </div>
                <button class="btn btn-primary" style="width: 100%;" onclick="login()">登录</button>
            </div>
            <div id="registerForm" style="display: none;">
                <div class="form-group">
                    <label>用户名</label>
                    <input type="text" id="regUsername" placeholder="请输入用户名">
                </div>
                <div class="form-group">
                    <label>密码</label>
                    <input type="password" id="regPassword" placeholder="请输入密码">
                </div>
                <button class="btn btn-primary" style="width: 100%;" onclick="register()">注册</button>
            </div>
            <p style="text-align: center; margin-top: 20px; color: #999;">测试账号: user / user123</p>
        </div>
    </div>
    
    <div id="mainPage" style="display: none;">
        <div class="header"><h1>智能停车场 - 用户中心</h1></div>
        <div class="container">
            <div class="balance-card">
                <p>账户余额</p>
                <h2 id="balance">¥0.00</h2>
            </div>
            <div class="card">
                <h3 style="margin-bottom: 15px;">我的车辆</h3>
                <div id="vehicleList"></div>
            </div>
            <div class="card">
                <h3 style="margin-bottom: 15px;">停车记录</h3>
                <table><thead><tr><th>车牌号</th><th>入场时间</th><th>费用</th><th>状态</th></tr></thead><tbody id="recordsList"></tbody></table>
            </div>
        </div>
    </div>
    
    <script>
        let token = localStorage.getItem('user_token');
        if (token) {
            document.getElementById('loginPage').style.display = 'none';
            document.getElementById('mainPage').style.display = 'block';
            loadProfile();
        }
        
        function switchTab(tab) {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            event.target.classList.add('active');
            document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
            document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
        }
        
        async function login() {
            const response = await fetch('/api/user/login', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    username: document.getElementById('username').value,
                    password: document.getElementById('password').value
                })
            });
            const data = await response.json();
            if (response.ok) {
                localStorage.setItem('user_token', data.token);
                location.reload();
            } else {
                alert(data.error);
            }
        }
        
        async function register() {
            const response = await fetch('/api/user/register', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    username: document.getElementById('regUsername').value,
                    password: document.getElementById('regPassword').value
                })
            });
            const data = await response.json();
            if (response.ok) {
                localStorage.setItem('user_token', data.token);
                location.reload();
            } else {
                alert(data.error);
            }
        }
        
        async function loadProfile() {
            const response = await fetch('/api/user/profile', {
                headers: {'Authorization': `Bearer ${token}`}
            });
            const data = await response.json();
            document.getElementById('balance').textContent = `¥${data.balance.toFixed(2)}`;
        }
    </script>
</body>
</html>
''',

        'templates/404.html': '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <title>404 - 页面未找到</title>
    <style>
        body { font-family: 'Microsoft YaHei', Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
        h1 { font-size: 48px; color: #333; margin-bottom: 20px; }
        a { color: #667eea; text-decoration: none; }
    </style>
</head>
<body>
    <h1>404</h1>
    <p>抱歉，您访问的页面不存在</p>
    <a href="/">返回首页</a>
</body>
</html>
''',

        'templates/500.html': '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <title>500 - 服务器错误</title>
    <style>
        body { font-family: 'Microsoft YaHei', Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
        h1 { font-size: 48px; color: #333; margin-bottom: 20px; }
        a { color: #667eea; text-decoration: none; }
    </style>
</head>
<body>
    <h1>500</h1>
    <p>抱歉，服务器遇到了一个错误</p>
    <a href="/">返回首页</a>
</body>
</html>
''',
    }
    
    return files


if __name__ == '__main__':
    try:
        create_project()
    except Exception as e:
        print(f"\n❌ 创建失败: {e}")
        import traceback
        traceback.print_exc()
