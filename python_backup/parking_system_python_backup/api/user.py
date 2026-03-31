"""
用户 API 路由
"""
from flask import Blueprint, request, jsonify
from models import db, User, Vehicle, ParkingRecord
from utils import login_required, generate_token

user_bp = Blueprint('user', __name__)


@user_bp.route('/register', methods=['POST'])
def register():
    """用户注册"""
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        email = data.get('email')
        phone = data.get('phone')
        
        if not username or not password:
            return jsonify({'error': '用户名和密码不能为空'}), 400
        
        # 检查用户名是否已存在
        if User.query.filter_by(username=username).first():
            return jsonify({'error': '用户名已存在'}), 400
        
        # 创建用户
        user = User(
            username=username,
            email=email,
            phone=phone,
            role='user'
        )
        user.set_password(password)
        
        db.session.add(user)
        db.session.commit()
        
        # 生成 token
        token = generate_token(user.id, user.role)
        
        return jsonify({
            'message': '注册成功',
            'token': token,
            'user': user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@user_bp.route('/login', methods=['POST'])
def login():
    """用户登录"""
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': '用户名和密码不能为空'}), 400
        
        user = User.query.filter_by(username=username, role='user').first()
        
        if not user or not user.check_password(password):
            return jsonify({'error': '用户名或密码错误'}), 401
        
        if not user.is_active:
            return jsonify({'error': '账户已被禁用'}), 403
        
        # 生成 token
        token = generate_token(user.id, user.role)
        
        return jsonify({
            'message': '登录成功',
            'token': token,
            'user': user.to_dict()
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@user_bp.route('/profile', methods=['GET'])
@login_required
def get_profile():
    """获取个人信息"""
    return jsonify(request.current_user.to_dict())


@user_bp.route('/profile', methods=['PUT'])
@login_required
def update_profile():
    """更新个人信息"""
    try:
        data = request.get_json()
        user = request.current_user
        
        if 'email' in data:
            user.email = data['email']
        if 'phone' in data:
            user.phone = data['phone']
        
        db.session.commit()
        
        return jsonify({'message': '个人信息已更新', 'user': user.to_dict()})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@user_bp.route('/vehicles', methods=['GET'])
@login_required
def get_vehicles():
    """获取我的车辆"""
    try:
        vehicles = Vehicle.query.filter_by(
            user_id=request.current_user.id,
            is_active=True
        ).all()
        
        return jsonify({'vehicles': [vehicle.to_dict() for vehicle in vehicles]})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@user_bp.route('/vehicles', methods=['POST'])
@login_required
def add_vehicle():
    """添加车辆"""
    try:
        data = request.get_json()
        plate_number = data.get('plate_number')
        
        if not plate_number:
            return jsonify({'error': '车牌号不能为空'}), 400
        
        # 检查车牌是否已被绑定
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
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@user_bp.route('/vehicles/<int:vehicle_id>', methods=['DELETE'])
@login_required
def delete_vehicle(vehicle_id):
    """删除车辆"""
    try:
        vehicle = Vehicle.query.filter_by(
            id=vehicle_id,
            user_id=request.current_user.id
        ).first()
        
        if not vehicle:
            return jsonify({'error': '车辆不存在'}), 404
        
        vehicle.is_active = False
        db.session.commit()
        
        return jsonify({'message': '车辆已删除'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@user_bp.route('/parking-records', methods=['GET'])
@login_required
def get_parking_records():
    """获取停车记录"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        
        records = ParkingRecord.query.filter_by(
            user_id=request.current_user.id
        ).order_by(ParkingRecord.entry_time.desc()).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        return jsonify({
            'records': [record.to_dict() for record in records.items],
            'total': records.total,
            'page': page,
            'per_page': per_page,
            'pages': records.pages
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@user_bp.route('/parking-records/<int:record_id>/pay', methods=['POST'])
@login_required
def pay_parking_fee(record_id):
    """支付停车费"""
    try:
        record = ParkingRecord.query.filter_by(
            id=record_id,
            user_id=request.current_user.id
        ).first()
        
        if not record:
            return jsonify({'error': '停车记录不存在'}), 404
        
        if record.is_paid:
            return jsonify({'error': '该记录已支付'}), 400
        
        data = request.get_json()
        payment_method = data.get('payment_method', 'alipay')
        
        # 调用计费服务
        from services.billing import BillingService
        result = BillingService.process_payment(record_id, payment_method)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify({'error': result['message']}), 400
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@user_bp.route('/balance', methods=['GET', 'POST'])
@login_required
def manage_balance():
    """余额管理"""
    try:
        if request.method == 'GET':
            return jsonify({'balance': request.current_user.balance})
        
        elif request.method == 'POST':
            data = request.get_json()
            amount = data.get('amount', 0)
            
            if amount <= 0:
                return jsonify({'error': '充值金额必须大于0'}), 400
            
            # 这里应该调用实际的支付接口
            # 目前仅模拟充值
            request.current_user.balance += amount
            db.session.commit()
            
            return jsonify({
                'message': '充值成功',
                'balance': request.current_user.balance
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
