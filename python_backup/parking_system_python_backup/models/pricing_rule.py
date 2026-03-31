"""
计费规则模型
"""
from datetime import datetime
from models import db


class PricingRule(db.Model):
    """计费规则表"""
    __tablename__ = 'pricing_rules'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)
    description = db.Column(db.String(255))
    
    # 计费方式
    pricing_type = db.Column(db.String(20), default='hourly')  # hourly, daily, monthly
    
    # 费率设置
    base_fee = db.Column(db.Float, default=0.0)  # 基础费用
    hourly_rate = db.Column(db.Float, default=5.0)  # 每小时费率
    daily_max = db.Column(db.Float, default=50.0)  # 每日封顶
    monthly_rate = db.Column(db.Float, default=800.0)  # 月租
    
    # 免费时长
    free_duration = db.Column(db.Integer, default=15)  # 免费时长（分钟）
    
    # 时间规则
    start_time = db.Column(db.Time)  # 开始时间
    end_time = db.Column(db.Time)  # 结束时间
    
    # 车辆类型限制
    vehicle_type = db.Column(db.String(20))  # 适用车辆类型
    
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'pricing_type': self.pricing_type,
            'base_fee': self.base_fee,
            'hourly_rate': self.hourly_rate,
            'daily_max': self.daily_max,
            'monthly_rate': self.monthly_rate,
            'free_duration': self.free_duration,
            'start_time': self.start_time.isoformat() if self.start_time else None,
            'end_time': self.end_time.isoformat() if self.end_time else None,
            'vehicle_type': self.vehicle_type,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def __repr__(self):
        return f'<PricingRule {self.name}>'
