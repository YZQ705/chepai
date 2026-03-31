"""
管理员 API 路由
"""
from flask import Blueprint, request, jsonify
from datetime import datetime
from models import db, User, Vehicle, ParkingRecord, ParkingSpace, PricingRule
from utils import admin_required, generate_token

admin_bp = Blueprint('admin', __name__)


@admin_bp.route('/login', methods=['POST'])
def login():
    """管理员登录"""
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': '用户名和密码不能为空'}), 400
        
        user = User.query.filter_by(username=username, role='admin').first()
        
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


@admin_bp.route('/dashboard', methods=['GET'])
@admin_required
def dashboard():
    """仪表盘数据"""
    try:
        # 统计数据
        total_users = User.query.filter_by(role='user').count()
        total_vehicles = Vehicle.query.count()
        total_spaces = ParkingSpace.query.count()
        available_spaces = ParkingSpace.query.filter_by(is_occupied=False, is_available=True).count()
        
        # 今日停车统计
        today = datetime.utcnow().date()
        today_records = ParkingRecord.query.filter(
            db.func.date(ParkingRecord.entry_time) == today
        ).count()
        
        # 今日收入
        today_revenue = db.session.query(
            db.func.sum(ParkingRecord.fee)
        ).filter(
            db.func.date(ParkingRecord.payment_time) == today,
            ParkingRecord.is_paid == True
        ).scalar() or 0
        
        # 当前在场车辆
        current_parking = ParkingRecord.query.filter_by(status='parking').count()
        
        return jsonify({
            'total_users': total_users,
            'total_vehicles': total_vehicles,
            'total_spaces': total_spaces,
            'available_spaces': available_spaces,
            'today_records': today_records,
            'today_revenue': float(today_revenue),
            'current_parking': current_parking
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_users():
    """获取用户列表"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        
        users = User.query.filter_by(role='user').order_by(User.created_at.desc()).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        return jsonify({
            'users': [user.to_dict() for user in users.items],
            'total': users.total,
            'page': page,
            'per_page': per_page,
            'pages': users.pages
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/users/<int:user_id>', methods=['GET', 'PUT', 'DELETE'])
@admin_required
def manage_user(user_id):
    """管理用户"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'error': '用户不存在'}), 404
        
        if request.method == 'GET':
            return jsonify(user.to_dict())
        
        elif request.method == 'PUT':
            data = request.get_json()
            
            if 'email' in data:
                user.email = data['email']
            if 'phone' in data:
                user.phone = data['phone']
            if 'balance' in data:
                user.balance = data['balance']
            if 'is_active' in data:
                user.is_active = data['is_active']
            
            db.session.commit()
            return jsonify({'message': '用户信息已更新', 'user': user.to_dict()})
        
        elif request.method == 'DELETE':
            db.session.delete(user)
            db.session.commit()
            return jsonify({'message': '用户已删除'})
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/vehicles', methods=['GET'])
@admin_required
def get_vehicles():
    """获取车辆列表"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        plate_number = request.args.get('plate_number', '')
        
        query = Vehicle.query
        
        if plate_number:
            query = query.filter(Vehicle.plate_number.like(f'%{plate_number}%'))
        
        vehicles = query.order_by(Vehicle.created_at.desc()).paginate(
            page=page, per_page=per_page, error_out=False
        )
        
        return jsonify({
            'vehicles': [vehicle.to_dict() for vehicle in vehicles.items],
            'total': vehicles.total,
            'page': page,
            'per_page': per_page,
            'pages': vehicles.pages
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/parking-records', methods=['GET'])
@admin_required
def get_parking_records():
    """获取停车记录"""
    try:
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        plate_number = request.args.get('plate_number', '')
        status = request.args.get('status', '')
        
        query = ParkingRecord.query
        
        if plate_number:
            query = query.filter(ParkingRecord.plate_number.like(f'%{plate_number}%'))
        
        if status:
            query = query.filter_by(status=status)
        
        records = query.order_by(ParkingRecord.entry_time.desc()).paginate(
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


@admin_bp.route('/pricing-rules', methods=['GET', 'POST'])
@admin_required
def manage_pricing_rules():
    """管理计费规则"""
    try:
        if request.method == 'GET':
            rules = PricingRule.query.filter_by(is_active=True).all()
            return jsonify({'rules': [rule.to_dict() for rule in rules]})
        
        elif request.method == 'POST':
            data = request.get_json()
            
            rule = PricingRule(
                name=data.get('name'),
                description=data.get('description'),
                pricing_type=data.get('pricing_type', 'hourly'),
                base_fee=data.get('base_fee', 0.0),
                hourly_rate=data.get('hourly_rate', 5.0),
                daily_max=data.get('daily_max', 50.0),
                monthly_rate=data.get('monthly_rate', 800.0),
                free_duration=data.get('free_duration', 15),
                vehicle_type=data.get('vehicle_type')
            )
            
            db.session.add(rule)
            db.session.commit()
            
            return jsonify({'message': '计费规则已创建', 'rule': rule.to_dict()})
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/pricing-rules/<int:rule_id>', methods=['GET', 'PUT', 'DELETE'])
@admin_required
def manage_pricing_rule(rule_id):
    """管理单个计费规则"""
    try:
        rule = PricingRule.query.get(rule_id)
        if not rule:
            return jsonify({'error': '计费规则不存在'}), 404
        
        if request.method == 'GET':
            return jsonify(rule.to_dict())
        
        elif request.method == 'PUT':
            data = request.get_json()
            
            if 'name' in data:
                rule.name = data['name']
            if 'description' in data:
                rule.description = data['description']
            if 'hourly_rate' in data:
                rule.hourly_rate = data['hourly_rate']
            if 'daily_max' in data:
                rule.daily_max = data['daily_max']
            if 'free_duration' in data:
                rule.free_duration = data['free_duration']
            
            db.session.commit()
            return jsonify({'message': '计费规则已更新', 'rule': rule.to_dict()})
        
        elif request.method == 'DELETE':
            rule.is_active = False
            db.session.commit()
            return jsonify({'message': '计费规则已删除'})
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/parking-spaces', methods=['GET', 'POST'])
@admin_required
def manage_parking_spaces():
    """管理车位"""
    try:
        if request.method == 'GET':
            spaces = ParkingSpace.query.all()
            return jsonify({'spaces': [space.to_dict() for space in spaces]})
        
        elif request.method == 'POST':
            data = request.get_json()
            
            space = ParkingSpace(
                space_number=data.get('space_number'),
                floor=data.get('floor'),
                zone=data.get('zone'),
                space_type=data.get('space_type', 'normal'),
                latitude=data.get('latitude'),
                longitude=data.get('longitude'),
                position_x=data.get('position_x'),
                position_y=data.get('position_y')
            )
            
            db.session.add(space)
            db.session.commit()
            
            return jsonify({'message': '车位已创建', 'space': space.to_dict()})
            
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@admin_bp.route('/statistics', methods=['GET'])
@admin_required
def get_statistics():
    """获取统计数据"""
    try:
        # 按日期统计停车数量（最近7天）
        from sqlalchemy import func
        from datetime import timedelta
        
        end_date = datetime.utcnow().date()
        start_date = end_date - timedelta(days=7)
        
        daily_stats = db.session.query(
            func.date(ParkingRecord.entry_time).label('date'),
            func.count(ParkingRecord.id).label('count'),
            func.sum(ParkingRecord.fee).label('revenue')
        ).filter(
            func.date(ParkingRecord.entry_time) >= start_date,
            func.date(ParkingRecord.entry_time) <= end_date
        ).group_by(
            func.date(ParkingRecord.entry_time)
        ).all()
        
        stats = [{
            'date': stat.date.isoformat(),
            'count': stat.count,
            'revenue': float(stat.revenue or 0)
        } for stat in daily_stats]
        
        return jsonify({'statistics': stats})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
