#!/bin/bash

# 智能文档生成 Agent - 使用说明

echo "╔════════════════════════════════════════════════════════════╗"
echo "║  智能文档生成 Agent - 快速开始指南                        ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# 检查环境
echo "📋 检查环境..."

if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到 Node.js"
    echo "   请访问 https://nodejs.org 安装"
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "❌ 错误: 未找到 npm"
    echo "   请重新安装 Node.js"
    exit 1
fi

echo "✓ Node.js 版本: $(node --version)"
echo "✓ npm 版本: $(npm --version)"
echo ""

# 检查 API Key
echo "🔐 检查 API 密钥..."

if [ ! -f ".env" ]; then
    echo "❌ 未找到 .env 文件"
    echo ""
    echo "📝 创建 .env 文件:"
    echo "   1. 复制 .env.example 为 .env"
    echo "   2. 填入你的 API_KEY"
    echo ""
    echo "   示例: echo \"API_KEY=sk-xxxxx\" > .env"
    exit 1
fi

if ! grep -q "API_KEY" .env; then
    echo "❌ .env 文件中未找到 API_KEY"
    exit 1
fi

echo "✓ 已找到 API 密钥配置"
echo ""

# 安装依赖
echo "📦 安装依赖..."
npm install
if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
fi
echo "✓ 依赖安装完成"
echo ""

# 构建项目
echo "🔨 构建项目..."
npm run build
if [ $? -ne 0 ]; then
    echo "❌ 项目构建失败"
    exit 1
fi
echo "✓ 项目构建完成"
echo ""

# 运行 Agent
echo "🚀 启动智能文档生成 Agent..."
echo ""
npm start

if [ $? -eq 0 ]; then
    echo ""
    echo "╔════════════════════════════════════════════════════════════╗"
    echo "║  ✅ 生成完成！                                             ║"
    echo "║                                                            ║"
    echo "║  生成的文档位置: ./generated_docs/                        ║"
    echo "║                                                            ║"
    echo "║  包含文件:                                                 ║"
    echo "║  - api.md (API 文档)                                      ║"
    echo "║  - README.md (项目说明)                                   ║"
    echo "║  - deployment.md (部署指南)                               ║"
    echo "║  - SUMMARY.md (总结)                                      ║"
    echo "║                                                            ║"
    echo "╚════════════════════════════════════════════════════════════╝"
else
    echo "❌ Agent 运行失败"
    exit 1
fi
