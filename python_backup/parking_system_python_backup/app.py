"""
智能停车场车牌识别计费系统
主应用文件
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
    """创建应用实例"""
    app = Flask(__name__)
    
    # 加载配置
    app.config.from_object(config[config_name])
    
    # 初始化扩展
    db.init_app(app)
    login_manager.init_app(app)
    CORS(app)
    
    # 初始化服务
    baidu_ocr_service.init_app(app)
    map_service.init_app(app)
    barrier_control_service.init_app(app)
    
    # 注册蓝图
    from api import register_blueprints
    register_blueprints(app)
    
    # 创建数据库表
    with app.app_context():
        db.create_all()
        init_default_data(app)
    
    # 静态文件路由
    @app.route('/static/<path:filename>')
    def static_files(filename):
        return send_from_directory('static', filename)
    
    # 主页路由
    @app.route('/')
    def index():
        return render_template('index.html')
    
    # 管理员页面路由
    @app.route('/admin')
    def admin():
        return render_template('admin/index.html')
    
    # 用户页面路由
    @app.route('/user')
    def user():
        return render_template('user/index.html')
    
    # 错误处理
    @app.errorhandler(404)
    def not_found(error):
        return render_template('404.html'), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        db.session.rollback()
        return render_template('500.html'), 500
    
    return app


def init_default_data(app):
    """初始化默认数据"""
    from models import User, ParkingSpace, PricingRule
    
    # 创建默认管理员账户
    if not User.query.filter_by(username='admin').first():
        admin = User(
            username='admin',
            email='admin@parking.com',
            role='admin'
        )
        admin.set_password('admin123')
        db.session.add(admin)
        print("默认管理员账户已创建：admin / admin123")
    
    # 创建测试用户
    if not User.query.filter_by(username='user').first():
        user = User(
            username='user',
            email='user@parking.com',
            role='user'
        )
        user.set_password('user123')
        db.session.add(user)
        print("测试用户账户已创建：user / user123")
    
    # 创建默认车位
    if ParkingSpace.query.count() == 0:
        total_spaces = app.config.get('TOTAL_SPACES', 100)
        for i in range(1, total_spaces + 1):
            floor = (i - 1) // 30 + 1  # 每层30个车位
            zone = chr(65 + ((i - 1) % 30) // 10)  # A, B, C 区域
            space_number = f"{floor}F{zone}{((i - 1) % 10) + 1:02d}"
            
            space = ParkingSpace(
                space_number=space_number,
                floor=floor,
                zone=zone,
                space_type='normal'
            )
            db.session.add(space)
        
        print(f"已创建 {total_spaces} 个车位")
    
    # 创建默认计费规则
    if PricingRule.query.count() == 0:
        rule = PricingRule(
            name='标准计费',
            description='默认计费规则',
            pricing_type='hourly',
            hourly_rate=app.config.get('HOURLY_RATE', 5.0),
            daily_max=app.config.get('DAILY_MAX_RATE', 50.0),
            free_duration=15,
            is_active=True
        )
        db.session.add(rule)
        print("默认计费规则已创建")
    
    db.session.commit()


# 创建应用实例
app = create_app(os.getenv('FLASK_ENV', 'development'))


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
