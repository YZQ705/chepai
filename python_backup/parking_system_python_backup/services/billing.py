"""
计费服务
"""
from datetime import datetime, timedelta
from flask import current_app
from models import db, PricingRule, ParkingRecord


class BillingService:
    """计费服务"""
    
    @staticmethod
    def calculate_fee(record_id):
        """
        计算停车费用
        
        Args:
            record_id: 停车记录 ID
        
        Returns:
            dict: {
                'fee': float,  # 费用
                'duration': int,  # 停车时长（分钟）
                'rule': dict  # 使用的计费规则
            }
        """
        try:
            # 获取停车记录
            record = ParkingRecord.query.get(record_id)
            if not record:
                raise ValueError('停车记录不存在')
            
            # 计算停车时长
            exit_time = record.exit_time or datetime.utcnow()
            duration_delta = exit_time - record.entry_time
            duration_minutes = int(duration_delta.total_seconds() / 60)
            
            # 获取计费规则
            rule = BillingService.get_applicable_rule(record)
            
            # 计算费用
            fee = BillingService.apply_pricing_rule(duration_minutes, rule)
            
            return {
                'fee': fee,
                'duration': duration_minutes,
                'rule': rule.to_dict() if rule else None
            }
            
        except Exception as e:
            raise Exception(f'计费失败: {str(e)}')
    
    @staticmethod
    def get_applicable_rule(record):
        """获取适用的计费规则"""
        # 优先查找车辆类型对应的规则
        if record.vehicle and record.vehicle.vehicle_type:
            rule = PricingRule.query.filter_by(
                vehicle_type=record.vehicle.vehicle_type,
                is_active=True
            ).first()
            if rule:
                return rule
        
        # 查找默认规则
        rule = PricingRule.query.filter_by(
            vehicle_type=None,
            is_active=True
        ).first()
        
        # 如果没有配置规则，使用默认配置
        if not rule:
            rule = PricingRule(
                name='默认规则',
                hourly_rate=current_app.config.get('HOURLY_RATE', 5.0),
                daily_max=current_app.config.get('DAILY_MAX_RATE', 50.0),
                free_duration=15
            )
        
        return rule
    
    @staticmethod
    def apply_pricing_rule(duration_minutes, rule):
        """
        应用计费规则
        
        Args:
            duration_minutes: 停车时长（分钟）
            rule: 计费规则
        
        Returns:
            float: 费用
        """
        if not rule:
            # 使用默认配置
            hourly_rate = current_app.config.get('HOURLY_RATE', 5.0)
            daily_max = current_app.config.get('DAILY_MAX_RATE', 50.0)
            free_duration = 15
        else:
            hourly_rate = rule.hourly_rate or 5.0
            daily_max = rule.daily_max or 50.0
            free_duration = rule.free_duration or 0
        
        # 免费时长
        if duration_minutes <= free_duration:
            return 0.0
        
        # 扣除免费时长
        chargeable_minutes = duration_minutes - free_duration
        
        # 计算费用（按小时计费，不足1小时按1小时计算）
        hours = (chargeable_minutes + 59) // 60  # 向上取整
        fee = hours * hourly_rate
        
        # 应用每日封顶
        if fee > daily_max:
            fee = daily_max
        
        # 加上基础费用
        if rule and rule.base_fee:
            fee += rule.base_fee
        
        return round(fee, 2)
    
    @staticmethod
    def estimate_fee(duration_minutes, vehicle_type=None):
        """
        预估停车费用
        
        Args:
            duration_minutes: 预计停车时长（分钟）
            vehicle_type: 车辆类型
        
        Returns:
            float: 预估费用
        """
        # 查找计费规则
        rule = None
        if vehicle_type:
            rule = PricingRule.query.filter_by(
                vehicle_type=vehicle_type,
                is_active=True
            ).first()
        
        if not rule:
            rule = PricingRule.query.filter_by(
                vehicle_type=None,
                is_active=True
            ).first()
        
        return BillingService.apply_pricing_rule(duration_minutes, rule)
    
    @staticmethod
    def process_payment(record_id, payment_method='alipay'):
        """
        处理支付
        
        Args:
            record_id: 停车记录 ID
            payment_method: 支付方式
        
        Returns:
            dict: 支付结果
        """
        try:
            record = ParkingRecord.query.get(record_id)
            if not record:
                raise ValueError('停车记录不存在')
            
            if record.is_paid:
                raise ValueError('该记录已支付')
            
            # 计算费用
            billing_result = BillingService.calculate_fee(record_id)
            fee = billing_result['fee']
            
            # 这里应该调用实际的支付接口
            # 目前仅模拟支付成功
            record.fee = fee
            record.duration = billing_result['duration']
            record.is_paid = True
            record.payment_time = datetime.utcnow()
            record.payment_method = payment_method
            record.status = 'completed'
            
            db.session.commit()
            
            return {
                'success': True,
                'fee': fee,
                'message': '支付成功'
            }
            
        except Exception as e:
            db.session.rollback()
            return {
                'success': False,
                'message': str(e)
            }


# 全局实例
billing_service = BillingService()
