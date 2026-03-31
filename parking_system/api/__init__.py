"""
API 路由初始化
"""
from flask import Blueprint
from api.admin import admin_bp
from api.user import user_bp
from api.plate_recognition import plate_bp
from api.parking import parking_bp
from api.barrier import barrier_bp

# 注册蓝图
def register_blueprints(app):
    """注册所有蓝图"""
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(user_bp, url_prefix='/api/user')
    app.register_blueprint(plate_bp, url_prefix='/api/plate')
    app.register_blueprint(parking_bp, url_prefix='/api/parking')
    app.register_blueprint(barrier_bp, url_prefix='/api/barrier')
