# 在 GitHub 创建仓库指南

## 方法一：通过 GitHub 网页创建（推荐）

### 步骤 1: 登录 GitHub
访问 https://github.com 并登录您的账号 (yuanruiyang)

### 步骤 2: 创建新仓库
1. 点击右上角的 "+" 图标
2. 选择 "New repository"
3. 填写以下信息：
   - **Repository name**: `songloft-online-music`
   - **Description**: `在线音乐插件 - 为 Songloft 音乐服务器提供多平台在线音乐搜索和播放功能`
   - **Visibility**: 选择 "Public" (公开)
   - **Initialize this repository with**: 不勾选任何选项（我们已经有了本地代码）

4. 点击 "Create repository" 按钮

### 步骤 3: 关联本地仓库并推送
创建完成后，GitHub 会显示推送指令。在项目目录下执行：

```bash
cd /workspace/songloft-online-music

# 添加远程仓库（将 YOUR_USERNAME 替换为 yuanruiyang）
git remote add origin https://github.com/yuanruiyang/songloft-online-music.git

# 验证远程仓库
git remote -v

# 推送代码到 GitHub
git push -u origin main
```

如果遇到权限问题，可能需要：
- 使用 GitHub Personal Access Token 代替密码
- 或者配置 SSH 密钥

## 方法二：使用 GitHub CLI（需要先安装）

### 安装 GitHub CLI

#### Linux 系统
```bash
# Debian/Ubuntu
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt update
sudo apt install gh -y

# 验证安装
gh --version
```

### 认证登录
```bash
# 登录 GitHub
gh auth login

# 按提示操作：
# 1. GitHub.com
# 2. HTTPS
# 3. Yes (使用浏览器登录)
# 4. 在浏览器中授权
# 5. 输入验证码（如果需要）
```

### 创建仓库并推送
```bash
cd /workspace/songloft-online-music

# 创建仓库并推送
gh repo create songloft-online-music --public --description "在线音乐插件 - 为 Songloft 音乐服务器提供多平台在线音乐搜索和播放功能" --source=. --remote=origin --push
```

## 验证推送成功

推送完成后，访问：
https://github.com/yuanruiyang/songloft-online-music

您应该能看到所有提交的文件：
- src/index.ts
- static/index.html
- manifest.json
- package.json
- tsconfig.json
- README.md
- .gitignore

## 后续操作建议

1. **添加主题标签**：在仓库页面添加 topics，如 `songloft`, `plugin`, `music`, `online-music`

2. **完善 README**：README.md 已经包含完整的使用说明

3. **配置 GitHub Actions**：可以添加 CI/CD 自动构建和发布

4. **发布 Release**：在 GitHub 上创建第一个 Release，上传构建好的 .jsplugin.zip 文件

## 遇到问题？

### 问题 1: 推送失败 - 认证错误
**解决方案**：使用 Personal Access Token
1. 访问 https://github.com/settings/tokens
2. 生成新 token（勾选 repo 权限）
3. 使用 token 代替密码推送

### 问题 2: 分支名称不是 main
**解决方案**：
```bash
# 重命名分支
git branch -m master main

# 或者推送时指定
git push -u origin master:main
```

### 问题 3: 远程仓库已存在
**解决方案**：
```bash
# 删除旧远程
git remote remove origin

# 添加新远程
git remote add origin https://github.com/yuanruiyang/songloft-online-music.git
```
