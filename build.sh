#!/bin/bash
# 构建和发布脚本

set -e

echo "🚀 开始构建 Songloft Online Music 插件..."

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ 错误：Node.js 未安装"
    exit 1
fi

echo "✅ Node.js 版本：$(node --version)"
echo "✅ npm 版本：$(npm --version)"

# 安装依赖
echo "📦 安装依赖..."
npm install

# 构建插件
echo "🔨 构建插件..."
npm run build

# 检查构建产物
if [ -f "dist/index.jsplugin.zip" ]; then
    echo "✅ 构建成功！"
    echo "📦 插件包位置：dist/index.jsplugin.zip"
    echo ""
    echo "下一步操作："
    echo "1. 在 Songloft 管理后台上传 dist/index.jsplugin.zip"
    echo "2. 或者在 GitHub Release 中上传此文件"
    echo ""
    
    # 询问是否提交并推送
    read -p "是否提交更改并推送到 GitHub？(y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "📝 提交更改..."
        git add .
        git commit -m "build: 发布新版本"
        git push
        echo "✅ 推送成功！"
    fi
else
    echo "❌ 构建失败：未找到 dist/index.jsplugin.zip"
    exit 1
fi
