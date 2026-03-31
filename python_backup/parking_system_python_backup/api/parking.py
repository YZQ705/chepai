"""
停车管理 API 路由
"""
from flask import Blueprint, request, jsonify
from datetime import datetime
from models import db, ParkingRecord, ParkingSpace, Vehicle
from utils import login_required

parking_bp = Blueprint('parking', __name__)


@parking_bp.route('/status', methods=['GET'])
def get_parking_status():
    """获取停车场状态"""
    try:
        total_spaces = ParkingSpace.query.filter_by(is_available=True).count()
        occupied_spaces = ParkingSpace.query.filter_by(is_occupied=True, is_available=True).count()
        available_spaces = total_spaces - occupied_spaces
        
        # 获取各区域车位情况
        zones = db.session.query(
            ParkingSpace.zone,
            db.func.count(ParkingSpace.id).label('total'),
            db.func.sum(db.case([(ParkingSpace.is_occupied == False, 1)], else_=0)).label('available')
        ).filter(
            ParkingSpace.is_available == True
        ).group_by(ParkingSpace.zone).all()
        
        zones_data = [{
            'zone': zone.zone,
            'total': zone.total,
            'available': zone.available
        } for zone in zones]
        
        return jsonify({
            'total_spaces': total_spaces,
            'occupied_spaces': occupied_spaces,
            'available_spaces': available_spaces,
            'occupancy_rate': round(occupied_spaces / total_spaces * 100, 1) if total_spaces > 0 else 0,
            'zones': zones_data
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/spaces', methods=['GET'])
def get_available_spaces():
    """获取可用车位列表"""
    try:
        floor = request.args.get('floor', type=int)
        zone = request.args.get('zone')
        space_type = request.args.get('space_type')
        
        query = ParkingSpace.query.filter_by(
            is_occupied=False,
            is_available=True
        )
        
        if floor:
            query = query.filter_by(floor=floor)
        if zone:
            query = query.filter_by(zone=zone)
        if space_type:
            query = query.filter_by(space_type=space_type)
        
        spaces = query.all()
        
        return jsonify({
            'spaces': [space.to_dict() for space in spaces],
            'total': len(spaces)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/spaces/<int:space_id>', methods=['GET'])
def get_space_detail(space_id):
    """获取车位详情"""
    try:
        space = ParkingSpace.query.get(space_id)
        
        if not space:
            return jsonify({'error': '车位不存在'}), 404
        
        space_data = space.to_dict()
        
        # 如果车位被占用，获取当前停车记录
        if space.is_occupied:
            record = ParkingRecord.query.filter_by(
                space_id=space_id,
                status='parking'
            ).first()
            
            if record:
                space_data['current_record'] = record.to_dict()
        
        return jsonify(space_data)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/entry', methods=['POST'])
def vehicle_entry():
    """车辆入场"""
    try:
        data = request.get_json()
        plate_number = data.get('plate_number')
        
        if not plate_number:
            return jsonify({'error': '车牌号不能为空'}), 400
        
        # 调用道闸控制服务处理入场
        from services.barrier_control import barrier_control_service
        result = barrier_control_service.process_entry(
            plate_number=plate_number,
            image_path=data.get('image_path'),
            space_id=data.get('space_id')
        )
        
        if result['success']:
            return jsonify(result), 201
        else:
            return jsonify({'error': result['message']}), 400
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/exit', methods=['POST'])
def vehicle_exit():
    """车辆出场"""
    try:
        data = request.get_json()
        plate_number = data.get('plate_number')
        
        if not plate_number:
            return jsonify({'error': '车牌号不能为空'}), 400
        
        # 调用道闸控制服务处理出场
        from services.barrier_control import barrier_control_service
        result = barrier_control_service.process_exit(
            plate_number=plate_number,
            image_path=data.get('image_path')
        )
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 400
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/records/<int:record_id>', methods=['GET'])
def get_record_detail(record_id):
    """获取停车记录详情"""
    try:
        record = ParkingRecord.query.get(record_id)
        
        if not record:
            return jsonify({'error': '停车记录不存在'}), 404
        
        record_data = record.to_dict()
        
        # 计算费用（如果未支付）
        if not record.is_paid:
            from services.billing import BillingService
            billing_result = BillingService.calculate_fee(record_id)
            record_data['estimated_fee'] = billing_result['fee']
            record_data['estimated_duration'] = billing_result['duration']
        
        return jsonify(record_data)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/current-parking', methods=['GET'])
def get_current_parking():
    """获取当前在场车辆列表"""
    try:
        records = ParkingRecord.query.filter_by(status='parking').all()
        
        return jsonify({
            'records': [record.to_dict() for record in records],
            'total': len(records)
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/reserve', methods=['POST'])
@login_required
def reserve_space():
    """预约车位"""
    try:
        data = request.get_json()
        space_id = data.get('space_id')
        
        if not space_id:
            return jsonify({'error': '请选择车位'}), 400
        
        space = ParkingSpace.query.get(space_id)
        
        if not space or space.is_occupied or space.is_reserved:
            return jsonify({'error': '该车位不可预约'}), 400
        
        # 预留车位（实际应用中需要更复杂的预约逻辑）
        space.is_reserved = True
        db.session.commit()
        
        return jsonify({'message': '车位预约成功', 'space': space.to_dict()})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@parking_bp.route('/estimate-fee', methods=['POST'])
def estimate_fee():
    """预估停车费用"""
    try:
        data = request.get_json()
        duration_minutes = data.get('duration_minutes', 60)
        vehicle_type = data.get('vehicle_type')
        
        from services.billing import BillingService
        fee = BillingService.estimate_fee(duration_minutes, vehicle_type)
        
        return jsonify({
            'fee': fee,
            'duration_minutes': duration_minutes
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
