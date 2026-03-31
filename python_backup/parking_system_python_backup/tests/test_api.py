"""
测试脚本
用于测试系统各个功能模块
"""
import os
import sys
import unittest
import json
from datetime import datetime

# 添加项目根目录到路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app, db
from models import User, Vehicle, ParkingSpace, ParkingRecord


class APITestCase(unittest.TestCase):
    """API 测试用例"""
    
    def setUp(self):
        """测试前准备"""
        app.config['TESTING'] = True
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        self.app = app.test_client()
        
        with app.app_context():
            db.create_all()
            self._init_test_data()
    
    def tearDown(self):
        """测试后清理"""
        with app.app_context():
            db.session.remove()
            db.drop_all()
    
    def _init_test_data(self):
        """初始化测试数据"""
        # 创建管理员
        admin = User(username='admin', email='admin@test.com', role='admin')
        admin.set_password('admin123')
        db.session.add(admin)
        
        # 创建用户
        user = User(username='testuser', email='user@test.com', role='user')
        user.set_password('user123')
        db.session.add(user)
        
        # 创建车位
        space = ParkingSpace(
            space_number='1FA01',
            floor=1,
            zone='A',
            space_type='normal'
        )
        db.session.add(space)
        
        db.session.commit()
    
    def test_home_page(self):
        """测试主页"""
        response = self.app.get('/')
        self.assertEqual(response.status_code, 200)
    
    def test_admin_login(self):
        """测试管理员登录"""
        response = self.app.post('/api/admin/login',
            data=json.dumps({
                'username': 'admin',
                'password': 'admin123'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn('token', data)
    
    def test_user_register(self):
        """测试用户注册"""
        response = self.app.post('/api/user/register',
            data=json.dumps({
                'username': 'newuser',
                'password': 'password123',
                'email': 'newuser@test.com'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        data = json.loads(response.data)
        self.assertIn('token', data)
    
    def test_user_login(self):
        """测试用户登录"""
        response = self.app.post('/api/user/login',
            data=json.dumps({
                'username': 'testuser',
                'password': 'user123'
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn('token', data)
        return data['token']
    
    def test_parking_status(self):
        """测试停车场状态"""
        response = self.app.get('/api/parking/status')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertIn('total_spaces', data)
        self.assertIn('available_spaces', data)
    
    def test_user_vehicles(self):
        """测试用户车辆管理"""
        # 登录获取 token
        token = self.test_user_login()
        
        # 添加车辆
        response = self.app.post('/api/user/vehicles',
            data=json.dumps({
                'plate_number': '京A12345',
                'vehicle_type': 'sedan',
                'color': '白色'
            }),
            content_type='application/json',
            headers={'Authorization': f'Bearer {token}'}
        )
        self.assertEqual(response.status_code, 201)
        
        # 获取车辆列表
        response = self.app.get('/api/user/vehicles',
            headers={'Authorization': f'Bearer {token}'}
        )
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(len(data['vehicles']), 1)


class ParkingFlowTestCase(unittest.TestCase):
    """停车流程测试用例"""
    
    def setUp(self):
        """测试前准备"""
        app.config['TESTING'] = True
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        self.app = app.test_client()
        
        with app.app_context():
            db.create_all()
            self._init_test_data()
    
    def tearDown(self):
        """测试后清理"""
        with app.app_context():
            db.session.remove()
            db.drop_all()
    
    def _init_test_data(self):
        """初始化测试数据"""
        user = User(username='testuser', email='user@test.com', role='user', balance=100.0)
        user.set_password('user123')
        db.session.add(user)
        
        vehicle = Vehicle(plate_number='京A12345', vehicle_type='sedan', user_id=1)
        db.session.add(vehicle)
        
        space = ParkingSpace(space_number='1FA01', floor=1, zone='A')
        db.session.add(space)
        
        db.session.commit()
    
    def test_complete_parking_flow(self):
        """测试完整停车流程"""
        # 1. 车辆入场
        response = self.app.post('/api/parking/entry',
            data=json.dumps({
                'plate_number': '京A12345',
                'space_id': 1
            }),
            content_type='application/json'
        )
        self.assertEqual(response.status_code, 201)
        
        # 2. 检查停车场状态
        response = self.app.get('/api/parking/status')
        data = json.loads(response.data)
        self.assertEqual(data['occupied_spaces'], 1)
        
        # 3. 检查在场车辆
        response = self.app.get('/api/parking/current-parking')
        data = json.loads(response.data)
        self.assertEqual(len(data['records']), 1)


def run_tests():
    """运行所有测试"""
    print("=" * 50)
    print("智能停车场系统 - 功能测试")
    print("=" * 50)
    
    # 创建测试套件
    loader = unittest.TestLoader()
    suite = unittest.TestSuite()
    
    # 添加测试用例
    suite.addTests(loader.loadTestsFromTestCase(APITestCase))
    suite.addTests(loader.loadTestsFromTestCase(ParkingFlowTestCase))
    
    # 运行测试
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    
    # 输出结果
    print("\n" + "=" * 50)
    if result.wasSuccessful():
        print("✓ 所有测试通过！")
    else:
        print("✗ 部分测试失败")
        print(f"失败: {len(result.failures)}")
        print(f"错误: {len(result.errors)}")
    print("=" * 50)
    
    return result.wasSuccessful()


if __name__ == '__main__':
    run_tests()
