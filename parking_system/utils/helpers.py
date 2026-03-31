"""
辅助函数
"""
import os
import math
from datetime import datetime
from werkzeug.utils import secure_filename
from flask import current_app


def save_upload_file(file, upload_folder='uploads'):
    """
    保存上传的文件
    
    Args:
        file: FileStorage 对象
        upload_folder: 上传文件夹
    
    Returns:
        str: 文件保存路径
    """
    if not file:
        return None
    
    # 确保上传目录存在
    upload_path = os.path.join(current_app.root_path, upload_folder)
    if not os.path.exists(upload_path):
        os.makedirs(upload_path)
    
    # 生成安全的文件名
    filename = secure_filename(file.filename)
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    unique_filename = f"{timestamp}_{filename}"
    
    # 保存文件
    file_path = os.path.join(upload_path, unique_filename)
    file.save(file_path)
    
    return os.path.join(upload_folder, unique_filename)


def format_datetime(dt):
    """
    格式化日期时间
    
    Args:
        dt: datetime 对象
    
    Returns:
        str: 格式化的日期时间字符串
    """
    if not dt:
        return None
    return dt.strftime('%Y-%m-%d %H:%M:%S')


def calculate_distance(lat1, lon1, lat2, lon2):
    """
    计算两个坐标点之间的距离（单位：米）
    使用 Haversine 公式
    
    Args:
        lat1: 点1纬度
        lon1: 点1经度
        lat2: 点2纬度
        lon2: 点2经度
    
    Returns:
        float: 距离（米）
    """
    # 将经纬度转换为弧度
    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])
    
    # Haversine 公式
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    
    # 地球半径（米）
    r = 6371000
    
    return c * r


def format_duration(minutes):
    """
    格式化时长
    
    Args:
        minutes: 分钟数
    
    Returns:
        str: 格式化的时长字符串
    """
    if not minutes:
        return '0分钟'
    
    hours = minutes // 60
    mins = minutes % 60
    
    if hours > 0:
        return f"{hours}小时{mins}分钟"
    else:
        return f"{mins}分钟"


def format_fee(fee):
    """
    格式化费用
    
    Args:
        fee: 费用
    
    Returns:
        str: 格式化的费用字符串
    """
    return f"¥{fee:.2f}"
