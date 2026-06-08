# Songloft Online Music Plugin

在线音乐插件 - 为 Songloft 音乐服务器提供多平台在线音乐搜索和播放功能。

## ✨ 功能特性

- 🎵 **多平台支持** - 集成酷狗、酷我、腾讯、网易云、咪咕等多个音乐平台
- 🔍 **在线搜索** - 支持跨平台音乐搜索，可指定平台或搜索全部
- ▶️ **在线播放** - 通过 TuneFree API 获取播放链接
- 📝 **歌词显示** - 支持多平台歌词获取
- 📋 **歌单管理** - 支持歌单浏览和详情查看
- 🏆 **排行榜** - 各平台音乐排行榜
- 🔥 **热搜** - 实时热搜榜单
- ⚙️ **配置管理** - 提供 Web UI 配置界面

## 📦 安装

### 方法一：从 GitHub 安装

1. 下载最新的插件包 (`.jsplugin.zip`)
2. 在 Songloft 管理后台上传插件包
3. 启用插件并配置相关参数

### 方法二：源码构建

```bash
# 克隆项目
git clone https://github.com/yuanruiyang/songloft-online-music.git
cd songloft-online-music

# 安装依赖
npm install

# 构建插件
npm run build

# 产物在 dist/index.jsplugin.zip
```

## 🚀 使用

### 1. 基本使用

插件安装启用后，可以通过以下方式访问：

- **Web 界面**: `http://your-songloft-server/plugin/songloft-online-music/`
- **API 接口**: 
  - 搜索：`GET /api/music/search?keyword=关键词&source=all&page=1`
  - 播放：`GET /api/music/url?musicId=xxx&source=kg`
  - 歌词：`GET /api/music/lyric?musicId=xxx&source=kg`

### 2. API 文档

#### 搜索音乐

```
GET /api/music/search
```

**参数:**
- `keyword` (必填): 搜索关键词
- `source` (可选): 音源平台 (kg/kw/tx/wy/mg/all), 默认 all
- `page` (可选): 页码，默认 1
- `limit` (可选): 每页数量，默认 20

**响应:**
```json
{
  "success": true,
  "data": [...],
  "total": 100,
  "page": 1,
  "limit": 20
}
```

#### 获取播放 URL

```
GET /api/music/url
```

**参数:**
- `musicId` (必填): 音乐 ID
- `source` (必填): 音源平台
- `albumId` (可选): 专辑 ID

#### 获取歌词

```
GET /api/music/lyric
```

**参数:**
- `musicId` (必填): 音乐 ID
- `source` (必填): 音源平台
- `albumId` (可选): 专辑 ID

#### 获取歌单列表

```
GET /api/music/playlist
```

**参数:**
- `source` (必填): 音源平台
- `tagId` (可选): 分类标签 ID
- `page` (可选): 页码

#### 获取排行榜

```
GET /api/music/leaderboard
```

**参数:**
- `source` (必填): 音源平台
- `boardId` (可选): 排行榜 ID (不传则返回所有排行榜列表)

#### 获取热搜

```
GET /api/music/hot-search
```

**参数:**
- `source` (必填): 音源平台

### 3. 配置管理

在 Web 界面点击"配置管理"标签，可以配置以下参数：

- **TuneFree API 地址**: 开放接口地址，默认 `https://api.tunefree.fun`
- **启用 TuneFree API**: 是否启用开放接口
- **启用本地音乐**: 是否启用本地音乐库
- **自动追加歌曲**: 播放结束时自动添加同歌手歌曲

## 🛠️ 开发

### 项目结构

```
songloft-online-music/
├── src/
│   └── index.ts          # 插件主入口
├── static/
│   └── index.html        # Web UI 界面
├── manifest.json         # 插件清单文件
├── package.json          # 项目配置
├── tsconfig.json         # TypeScript 配置
└── README.md             # 说明文档
```

### 权限说明

插件需要以下权限：

- `network`: 网络请求
- `storage`: 持久化存储配置
- `songs.read`: 读取歌曲列表
- `songs.write`: 写入歌曲到库
- `playlists.read`: 读取歌单
- `playlists.write`: 创建/修改歌单

### 本地开发

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 验证
npm run validate
```

## 📚 技术栈

- **运行时**: Songloft JS Plugin (QuickJS)
- **语言**: TypeScript
- **SDK**: @songloft/plugin-sdk, @songloft/musicsdk
- **构建工具**: @songloft/plugin-builder

## 🔗 相关项目

- [Songloft](https://github.com/songloft-org/songloft) - 自托管音乐服务器
- [Plugin Toolchain](https://github.com/songloft-org/plugin-toolchain) - 插件开发工具链
- [MusicSDK](https://github.com/songloft-org/jsplugin-musicsdk) - 音乐 SDK
- [xiaomusic-online](https://github.com/boluofan/xiaomusic-online) - 灵感来源项目

## ⚠️ 免责声明

- 本项目**仅供个人学习研究技术使用**，严禁任何形式的商业用途
- 本项目为接口约定层，不内置任何第三方音源实现，也不附带任何第三方音源数据
- 基于本项目开发的下游插件若涉及版权数据，对于这些数据本项目不拥有所有权
- 使用者务必在 24 小时内清除使用过程中产生的版权数据
- 本项目完全免费，仅供个人私下范围研究交流学习技术使用
- 若你使用了本项目，即代表你接受以上声明

## 📄 License

Apache-2.0

## 👨‍💻 Author

- GitHub: [@yuanruiyang](https://github.com/yuanruiyang)

## 🙏 致谢

- 感谢 [Songloft](https://github.com/songloft-org/songloft) 团队提供的优秀插件系统
- 感谢 [xiaomusic-online](https://github.com/boluofan/xiaomusic-online) 项目的启发
- 感谢 [TuneFree API](https://api.tunefree.fun/) 提供的开放接口
