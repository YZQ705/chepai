"""
停车记录模型
"""
from datetime import datetime
from models import db


class ParkingRecord(db.Model):
    """停车记录表"""
    __tablename__ = 'parking_records'
    
    id = db.Column(db.Integer, primary_key=True)
    plate_number = db.Column(db.String(20), nullable=False, index=True)
    vehicle_id = db.Column(db.Integer, db.ForeignKey('vehicles.id'))
    space_id = db.Column(db.Integer, db.ForeignKey('parking_spaces.id'))
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    
    # 入场信息
    entry_time = db.Column(db.DateTime, nullable=False)
    entry_image = db.Column(db.String(255))  # 入场图片路径
    
    # 出场信息
    exit_time = db.Column(db.DateTime)
    exit_image = db.Column(db.String(255))  # 出场图片路径
    duration = db.Column(db.Integer)  # 停车时长（分钟）
    
    # 费用信息
    fee = db.Column(db.Float, default=0.0)  # 停车费用
    is_paid = db.Column(db.Boolean, default=False)  # 是否已支付
    payment_time = db.Column(db.DateTime)  # 支付时间
    payment_method = db.Column(db.String(20))  # 支付方式：wechat, alipay, cash
    
    status = db.Column(db.String(20), default='parking')  # parking, completed
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关联
    vehicle = db.relationship('Vehicle', backref='records')
    space = db.relationship('ParkingSpace', backref='records')
    user = db.relationship('User', backref='records')
    
    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'plate_number': self.plate_number,
            'vehicle_id': self.vehicle_id,
            'space_id': self.space_id,
            'user_id': self.user_id,
            'entry_time': self.entry_time.isoformat() if self.entry_time else None,
            'entry_image': self.entry_image,
            'exit_time': self.exit_time.isoformat() if self.exit_time else None,
            'exit_image': self.exit_image,
            'duration': self.duration,
            'fee': self.fee,
            'is_paid': self.is_paid,
            'payment_time': self.payment_time.isoformat() if self.payment_time else None,
            'payment_method': self.payment_method,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def __repr__(self):
        return f'<ParkingRecord {self.plate_number} - {self.entry_time}>'
