"""
车位模型
"""
from datetime import datetime
from models import db


class ParkingSpace(db.Model):
    """车位表"""
    __tablename__ = 'parking_spaces'
    
    id = db.Column(db.Integer, primary_key=True)
    space_number = db.Column(db.String(20), unique=True, nullable=False, index=True)
    floor = db.Column(db.Integer)  # 楼层
    zone = db.Column(db.String(10))  # 区域：A, B, C 等
    space_type = db.Column(db.String(20), default='normal')  # normal, vip, disabled
    
    # 位置坐标（用于地图引导）
    latitude = db.Column(db.Float)
    longitude = db.Column(db.Float)
    position_x = db.Column(db.Integer)  # 室内地图 X 坐标
    position_y = db.Column(db.Integer)  # 室内地图 Y 坐标
    
    # 状态
    is_occupied = db.Column(db.Boolean, default=False)
    is_reserved = db.Column(db.Boolean, default=False)
    is_available = db.Column(db.Boolean, default=True)
    
    # 设备信息
    sensor_id = db.Column(db.String(50))  # 地磁传感器 ID
    camera_id = db.Column(db.String(50))  # 监控摄像头 ID
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'space_number': self.space_number,
            'floor': self.floor,
            'zone': self.zone,
            'space_type': self.space_type,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'position_x': self.position_x,
            'position_y': self.position_y,
            'is_occupied': self.is_occupied,
            'is_reserved': self.is_reserved,
            'is_available': self.is_available,
            'sensor_id': self.sensor_id,
            'camera_id': self.camera_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def __repr__(self):
        return f'<ParkingSpace {self.space_number}>'
