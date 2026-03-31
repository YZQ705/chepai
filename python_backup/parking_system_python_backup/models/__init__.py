"""
数据库模型初始化
"""
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager

db = SQLAlchemy()
login_manager = LoginManager()

from models.user import User
from models.vehicle import Vehicle
from models.parking_record import ParkingRecord
from models.parking_space import ParkingSpace
from models.pricing_rule import PricingRule

__all__ = [
    'db',
    'login_manager',
    'User',
    'Vehicle',
    'ParkingRecord',
    'ParkingSpace',
    'PricingRule'
]
