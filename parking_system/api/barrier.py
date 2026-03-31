"""
道闸控制 API 路由
"""
from flask import Blueprint, request, jsonify
from services.barrier_control import barrier_control_service

barrier_bp = Blueprint('barrier', __name__)


@barrier_bp.route('/open', methods=['POST'])
def open_gate():
    """打开道闸"""
    try:
        data = request.get_json()
        gate_type = data.get('gate_type', 'entry')
        
        result = barrier_control_service.open_gate(gate_type)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 500
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@barrier_bp.route('/close', methods=['POST'])
def close_gate():
    """关闭道闸"""
    try:
        data = request.get_json()
        gate_type = data.get('gate_type', 'entry')
        
        result = barrier_control_service.close_gate(gate_type)
        
        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 500
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@barrier_bp.route('/status', methods=['GET'])
def get_gate_status():
    """获取道闸状态"""
    try:
        gate_type = request.args.get('gate_type', 'entry')
        
        result = barrier_control_service.get_gate_status(gate_type)
        
        return jsonify(result)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@barrier_bp.route('/simulation-mode', methods=['POST'])
def set_simulation_mode():
    """设置模拟模式"""
    try:
        data = request.get_json()
        simulation_mode = data.get('simulation_mode', True)
        
        barrier_control_service.simulation_mode = simulation_mode
        
        mode_text = '模拟' if simulation_mode else '硬件'
        
        return jsonify({
            'message': f'道闸已切换到{mode_text}模式',
            'simulation_mode': simulation_mode
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@barrier_bp.route('/config', methods=['GET', 'PUT'])
def manage_gate_config():
    """管理道闸配置"""
    try:
        if request.method == 'GET':
            return jsonify({
                'gate_ip': barrier_control_service.gate_ip,
                'gate_port': barrier_control_service.gate_port,
                'simulation_mode': barrier_control_service.simulation_mode
            })
        
        elif request.method == 'PUT':
            data = request.get_json()
            
            if 'gate_ip' in data:
                barrier_control_service.gate_ip = data['gate_ip']
            if 'gate_port' in data:
                barrier_control_service.gate_port = data['gate_port']
            
            return jsonify({'message': '道闸配置已更新'})
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500
