#!/bin/bash

echo "========================================"
echo "   智能停车场管理系统 - 快速启动脚本"
echo "========================================"
echo ""

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 未安装 Node.js，请先安装 Node.js 20+"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"

# 检查 pnpm
if ! command -v pnpm &> /dev/null; then
    echo "⚠️  未安装 pnpm，正在安装..."
    npm install -g pnpm
fi

echo "✅ pnpm 版本: $(pnpm -v)"

# 检查环境变量
if [ ! -f .env.local ]; then
    echo ""
    echo "⚠️  未找到 .env.local 文件"
    echo "请创建 .env.local 文件并配置以下变量："
    echo "  BAIDU_OCR_API_KEY=你的API密钥"
    echo "  BAIDU_OCR_SECRET_KEY=你的Secret密钥"
    echo ""
    read -p "是否继续（不配置百度云OCR将使用模拟模式）? [y/N] " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# 安装依赖
echo ""
echo "📦 安装依赖..."
pnpm install

# 构建项目
echo ""
echo "🔨 构建项目..."
pnpm build

# 启动服务
echo ""
echo "🚀 启动服务..."
echo ""
echo "========================================"
echo "   服务启动成功！"
echo "========================================"
echo ""
echo "📍 访问地址："
echo "   管理端: http://localhost:5000"
echo "   用户端: http://localhost:5000/user"
echo ""
echo "🔐 默认账户："
echo "   管理员: admin / admin123"
echo "   操作员: operator / operator123"
echo ""
echo "按 Ctrl+C 停止服务"
echo "========================================"

pnpm start
