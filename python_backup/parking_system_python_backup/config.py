"""
智能停车场系统配置文件
"""
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """基础配置"""
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-please-change')
    
    # 数据库配置
    SQLALCHEMY_DATABASE_URI = os.getenv('DATABASE_URL', 'sqlite:///parking.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # 百度 OCR 配置
    BAIDU_OCR_API_KEY = os.getenv('BAIDU_OCR_API_KEY')
    BAIDU_OCR_SECRET_KEY = os.getenv('BAIDU_OCR_SECRET_KEY')
    
    # 地图 API 配置
    MAP_API_KEY = os.getenv('MAP_API_KEY')
    MAP_TYPE = os.getenv('MAP_TYPE', 'amap')
    
    # 停车场配置
    PARKING_NAME = os.getenv('PARKING_NAME', '智能停车场')
    TOTAL_SPACES = int(os.getenv('TOTAL_SPACES', 100))
    HOURLY_RATE = float(os.getenv('HOURLY_RATE', 5.0))
    DAILY_MAX_RATE = float(os.getenv('DAILY_MAX_RATE', 50.0))
    
    # 道闸配置
    BARRIER_GATE_IP = os.getenv('BARRIER_GATE_IP', '192.168.1.100')
    BARRIER_GATE_PORT = int(os.getenv('BARRIER_GATE_PORT', 8080))


class DevelopmentConfig(Config):
    """开发环境配置"""
    DEBUG = True


class ProductionConfig(Config):
    """生产环境配置"""
    DEBUG = False


config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
