#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
快速创建项目结构脚本
运行此脚本将自动创建所有必要的目录和文件
"""
import os
import sys


def create_project_structure():
    """创建完整的项目目录结构"""
    
    # 定义项目根目录
    base_dir = os.path.dirname(os.path.abspath(__file__))
    
    # 定义目录结构
    directories = [
        'models',
        'api',
        'services',
        'utils',
        'static/css',
        'static/js',
        'static/images',
        'static/uploads/plates',
        'templates/admin',
        'templates/user',
        'tests',
        'logs',
    ]
    
    # 创建目录
    print("=" * 60)
    print("智能停车场系统 - 项目结构创建")
    print("=" * 60)
    print("\n[1/3] 创建目录结构...")
    
    for directory in directories:
        dir_path = os.path.join(base_dir, directory)
        if not os.path.exists(dir_path):
            os.makedirs(dir_path)
            print(f"  ✓ 创建目录: {directory}/")
        else:
            print(f"  - 目录已存在: {directory}/")
    
    # 创建 __init__.py 文件
    print("\n[2/3] 创建 __init__.py 文件...")
    init_dirs = ['models', 'api', 'services', 'utils', 'tests']
    for directory in init_dirs:
        init_file = os.path.join(base_dir, directory, '__init__.py')
        if not os.path.exists(init_file):
            with open(init_file, 'w', encoding='utf-8') as f:
                f.write(f'"""\n{directory.title()} 模块\n"""\n')
            print(f"  ✓ 创建文件: {directory}/__init__.py")
    
    # 创建 .gitkeep 文件（保留空目录）
    print("\n[3/3] 创建占位文件...")
    empty_dirs = [
        'static/css',
        'static/js',
        'static/images',
        'static/uploads/plates',
        'logs'
    ]
    for directory in empty_dirs:
        gitkeep = os.path.join(base_dir, directory, '.gitkeep')
        if not os.path.exists(gitkeep):
            with open(gitkeep, 'w') as f:
                pass
            print(f"  ✓ 创建文件: {directory}/.gitkeep")
    
    print("\n" + "=" * 60)
    print("✓ 项目结构创建完成！")
    print("=" * 60)
    print(f"\n项目位置: {base_dir}")
    print("\n下一步操作:")
    print("  1. 配置环境变量: cp .env.example .env")
    print("  2. 安装依赖: pip install -r requirements.txt")
    print("  3. 初始化数据库: python init_db.py")
    print("  4. 运行项目: python run.py")
    print("\n默认账户:")
    print("  管理员: admin / admin123")
    print("  用户: user / user123")
    print()


def show_project_structure():
    """显示项目结构树"""
    print("\n" + "=" * 60)
    print("项目目录结构")
    print("=" * 60)
    print("""
parking_system/
├── app.py                  # 主应用入口
├── config.py               # 配置文件
├── requirements.txt        # Python 依赖包
├── README.md              # 项目文档
├── QUICKSTART.md          # 快速入门指南
├── .env.example           # 环境变量示例
├── .env                   # 环境变量配置（需手动创建）
├── init_db.py             # 数据库初始化脚本
├── run.py                 # 快速启动脚本
├── parking.db             # SQLite 数据库（运行后生成）
│
├── models/                # 数据模型层
│   ├── __init__.py
│   ├── user.py           # 用户模型
│   ├── vehicle.py        # 车辆模型
│   ├── parking_record.py # 停车记录模型
│   ├── parking_space.py  # 车位模型
│   └── pricing_rule.py   # 计费规则模型
│
├── api/                   # API 路由层
│   ├── __init__.py
│   ├── admin.py          # 管理员接口
│   ├── user.py           # 用户接口
│   ├── plate_recognition.py  # 车牌识别
│   ├── parking.py        # 停车管理
│   └── barrier.py        # 道闸控制
│
├── services/              # 业务逻辑层
│   ├── __init__.py
│   ├── baidu_ocr.py      # 百度 OCR 服务
│   ├── billing.py        # 计费服务
│   ├── map_service.py    # 地图服务
│   └── barrier_control.py # 道闸控制
│
├── utils/                 # 工具函数
│   ├── __init__.py
│   ├── auth.py           # 认证工具
│   └── helpers.py        # 辅助函数
│
├── static/                # 静态资源
│   ├── css/
│   ├── js/
│   ├── images/
│   └── uploads/plates/   # 车牌图片存储
│
├── templates/             # HTML 模板
│   ├── index.html        # 主页
│   ├── 404.html
│   ├── 500.html
│   ├── admin/
│   │   └── index.html    # 管理员后台
│   └── user/
│       └── index.html    # 用户中心
│
├── tests/                 # 测试文件
│   ├── __init__.py
│   └── test_api.py
│
└── logs/                  # 日志文件
    └── .gitkeep
""")
    print("=" * 60)


def create_minimal_structure():
    """创建最小化项目结构（仅目录和基础文件）"""
    print("\n快速创建项目结构...")
    create_project_structure()
    show_project_structure()


if __name__ == '__main__':
    # 检查命令行参数
    if len(sys.argv) > 1 and sys.argv[1] == '--show':
        # 仅显示结构
        show_project_structure()
    else:
        # 创建结构
        create_minimal_structure()
