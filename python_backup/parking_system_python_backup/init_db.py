"""
数据库初始化脚本
用于创建数据库表和初始化默认数据
"""
import os
import sys

# 添加项目根目录到路径
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db
from models import User, ParkingSpace, PricingRule


def init_database():
    """初始化数据库"""
    with app.app_context():
        print("正在创建数据库表...")
        db.create_all()
        
        print("正在初始化默认数据...")
        init_default_data()
        
        print("数据库初始化完成！")


def init_default_data():
    """初始化默认数据"""
    
    # 创建默认管理员账户
    if not User.query.filter_by(username='admin').first():
        admin = User(
            username='admin',
            email='admin@parking.com',
            role='admin'
        )
        admin.set_password('admin123')
        db.session.add(admin)
        print("✓ 创建默认管理员账户：admin / admin123")
    
    # 创建测试用户
    if not User.query.filter_by(username='user').first():
        user = User(
            username='user',
            email='user@parking.com',
            phone='13800138000',
            role='user',
            balance=100.0  # 初始余额
        )
        user.set_password('user123')
        db.session.add(user)
        print("✓ 创建测试用户账户：user / user123")
    
    # 创建车位
    if ParkingSpace.query.count() == 0:
        total_spaces = app.config.get('TOTAL_SPACES', 100)
        for i in range(1, total_spaces + 1):
            floor = (i - 1) // 30 + 1
            zone = chr(65 + ((i - 1) % 30) // 10)
            space_number = f"{floor}F{zone}{((i - 1) % 10) + 1:02d}"
            
            space = ParkingSpace(
                space_number=space_number,
                floor=floor,
                zone=zone,
                space_type='normal'
            )
            db.session.add(space)
        
        print(f"✓ 创建 {total_spaces} 个车位")
    
    # 创建默认计费规则
    if PricingRule.query.count() == 0:
        # 标准计费规则
        standard_rule = PricingRule(
            name='标准计费',
            description='默认标准计费规则',
            pricing_type='hourly',
            base_fee=0.0,
            hourly_rate=app.config.get('HOURLY_RATE', 5.0),
            daily_max=app.config.get('DAILY_MAX_RATE', 50.0),
            monthly_rate=800.0,
            free_duration=15,
            is_active=True
        )
        db.session.add(standard_rule)
        
        # VIP 计费规则
        vip_rule = PricingRule(
            name='VIP计费',
            description='VIP用户优惠计费',
            pricing_type='hourly',
            base_fee=0.0,
            hourly_rate=3.0,
            daily_max=30.0,
            monthly_rate=500.0,
            free_duration=30,
            is_active=True
        )
        db.session.add(vip_rule)
        
        print("✓ 创建默认计费规则")
    
    db.session.commit()


if __name__ == '__main__':
    print("=" * 50)
    print("智能停车场系统 - 数据库初始化")
    print("=" * 50)
    
    init_database()
    
    print("\n初始化完成！您可以运行以下命令启动应用：")
    print("  python app.py")
    print("\n默认账号：")
    print("  管理员：admin / admin123")
    print("  用户：user / user123")
