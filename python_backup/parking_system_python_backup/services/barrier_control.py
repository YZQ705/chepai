"""
道闸控制服务
支持硬件控制和模拟控制
"""
import time
import socket
from datetime import datetime
from flask import current_app
from models import db, ParkingRecord, ParkingSpace


class BarrierControlService:
    """道闸控制服务"""
    
    def __init__(self):
        self.gate_ip = None
        self.gate_port = None
        self.simulation_mode = True  # 默认模拟模式
    
    def init_app(self, app):
        """初始化应用配置"""
        with app.app_context():
            self.gate_ip = current_app.config.get('BARRIER_GATE_IP', '192.168.1.100')
            self.gate_port = current_app.config.get('BARRIER_GATE_PORT', 8080)
    
    def open_gate(self, gate_type='entry'):
        """
        打开道闸
        
        Args:
            gate_type: 道闸类型，'entry' 或 'exit'
        
        Returns:
            dict: {
                'success': bool,
                'message': str,
                'timestamp': str
            }
        """
        try:
            timestamp = datetime.utcnow().isoformat()
            
            if self.simulation_mode:
                # 模拟模式
                print(f"[模拟] 打开{gate_type}道闸")
                time.sleep(0.5)  # 模拟延迟
                return {
                    'success': True,
                    'message': f'{gate_type}道闸已打开（模拟模式）',
                    'timestamp': timestamp
                }
            else:
                # 真实硬件控制
                return self._send_hardware_command('OPEN', gate_type)
                
        except Exception as e:
            return {
                'success': False,
                'message': f'打开道闸失败: {str(e)}',
                'timestamp': datetime.utcnow().isoformat()
            }
    
    def close_gate(self, gate_type='entry'):
        """
        关闭道闸
        
        Args:
            gate_type: 道闸类型
        
        Returns:
            dict: 操作结果
        """
        try:
            timestamp = datetime.utcnow().isoformat()
            
            if self.simulation_mode:
                # 模拟模式
                print(f"[模拟] 关闭{gate_type}道闸")
                time.sleep(0.5)
                return {
                    'success': True,
                    'message': f'{gate_type}道闸已关闭（模拟模式）',
                    'timestamp': timestamp
                }
            else:
                # 真实硬件控制
                return self._send_hardware_command('CLOSE', gate_type)
                
        except Exception as e:
            return {
                'success': False,
                'message': f'关闭道闸失败: {str(e)}',
                'timestamp': datetime.utcnow().isoformat()
            }
    
    def _send_hardware_command(self, command, gate_type):
        """
        发送硬件控制命令
        
        Args:
            command: 命令，'OPEN' 或 'CLOSE'
            gate_type: 道闸类型
        
        Returns:
            dict: 操作结果
        """
        try:
            # 创建 socket 连接
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(5)
            sock.connect((self.gate_ip, self.gate_port))
            
            # 发送命令（示例协议，实际需要根据硬件协议调整）
            message = f"{gate_type.upper()}:{command}\n"
            sock.send(message.encode())
            
            # 接收响应
            response = sock.recv(1024).decode()
            sock.close()
            
            return {
                'success': 'OK' in response,
                'message': f'道闸控制命令已发送: {command}',
                'response': response,
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            return {
                'success': False,
                'message': f'硬件通信失败: {str(e)}',
                'timestamp': datetime.utcnow().isoformat()
            }
    
    def process_entry(self, plate_number, image_path=None, space_id=None):
        """
        处理车辆入场
        
        Args:
            plate_number: 车牌号
            image_path: 入场图片路径
            space_id: 指定车位 ID
        
        Returns:
            dict: 处理结果
        """
        try:
            # 检查是否有未完成的停车记录
            existing_record = ParkingRecord.query.filter_by(
                plate_number=plate_number,
                status='parking'
            ).first()
            
            if existing_record:
                return {
                    'success': False,
                    'message': f'车辆 {plate_number} 已在场内，无法重复入场'
                }
            
            # 分配车位
            if not space_id:
                # 自动分配车位
                available_space = ParkingSpace.query.filter_by(
                    is_occupied=False,
                    is_available=True
                ).first()
                
                if not available_space:
                    return {
                        'success': False,
                        'message': '停车场已满，暂无空位'
                    }
                
                space_id = available_space.id
            else:
                available_space = ParkingSpace.query.get(space_id)
                if not available_space or available_space.is_occupied:
                    return {
                        'success': False,
                        'message': '指定车位不可用'
                    }
            
            # 创建停车记录
            record = ParkingRecord(
                plate_number=plate_number,
                space_id=space_id,
                entry_time=datetime.utcnow(),
                entry_image=image_path,
                status='parking'
            )
            
            # 更新车位状态
            available_space.is_occupied = True
            
            db.session.add(record)
            db.session.commit()
            
            # 打开入场道闸
            gate_result = self.open_gate('entry')
            
            return {
                'success': True,
                'message': '车辆入场成功',
                'record_id': record.id,
                'space_number': available_space.space_number,
                'gate_result': gate_result
            }
            
        except Exception as e:
            db.session.rollback()
            return {
                'success': False,
                'message': f'入场处理失败: {str(e)}'
            }
    
    def process_exit(self, plate_number, image_path=None):
        """
        处理车辆出场
        
        Args:
            plate_number: 车牌号
            image_path: 出场图片路径
        
        Returns:
            dict: 处理结果
        """
        try:
            # 查找停车记录
            record = ParkingRecord.query.filter_by(
                plate_number=plate_number,
                status='parking'
            ).first()
            
            if not record:
                return {
                    'success': False,
                    'message': f'未找到车辆 {plate_number} 的入场记录'
                }
            
            # 检查是否已支付
            if not record.is_paid:
                # 计算费用
                from services.billing import BillingService
                billing_result = BillingService.calculate_fee(record.id)
                
                return {
                    'success': False,
                    'message': '请先支付停车费用',
                    'fee': billing_result['fee'],
                    'duration': billing_result['duration']
                }
            
            # 更新停车记录
            record.exit_time = datetime.utcnow()
            record.exit_image = image_path
            record.status = 'completed'
            
            # 释放车位
            if record.space:
                record.space.is_occupied = False
            
            db.session.commit()
            
            # 打开出场道闸
            gate_result = self.open_gate('exit')
            
            return {
                'success': True,
                'message': '车辆出场成功',
                'record_id': record.id,
                'gate_result': gate_result
            }
            
        except Exception as e:
            db.session.rollback()
            return {
                'success': False,
                'message': f'出场处理失败: {str(e)}'
            }
    
    def get_gate_status(self, gate_type='entry'):
        """
        获取道闸状态
        
        Args:
            gate_type: 道闸类型
        
        Returns:
            dict: 道闸状态
        """
        if self.simulation_mode:
            return {
                'success': True,
                'status': 'closed',
                'message': '道闸正常（模拟模式）',
                'timestamp': datetime.utcnow().isoformat()
            }
        else:
            # 真实硬件状态查询
            return self._send_hardware_command('STATUS', gate_type)


# 全局实例
barrier_control_service = BarrierControlService()
