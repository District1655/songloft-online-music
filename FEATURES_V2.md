# Songloft Online Music Plugin v2.0 功能规划

## 📋 功能对比分析

### xiaomusic-online 核心功能

1. **在线音乐搜索**
   - ✅ 已实现：通过 TuneFree API 搜索
   - 🔄 待优化：支持 MusicFree 插件调用

2. **播放控制**
   - ❌ 未实现：播放/暂停/下一首等控制
   - 📝 需要：与 Songloft 主程序集成

3. **语音口令智能分析**
   - ❌ 未实现
   - 📝 需要：集成 AI API（可选功能）

4. **自动追加歌曲**
   - ❌ 未实现
   - 📝 需要：监听播放状态并自动搜索

5. **插件管理**
   - ❌ 未实现 MusicFree 插件支持
   - 📝 需要：JS 插件加载器

## 🎯 v2.0 新增功能设计

### 1. 增强的搜索功能

```typescript
// 支持多源搜索
GET /api/lx/search
{
  keyword: string,
  source: 'tunefree' | 'musicfree' | 'all',
  page: number,
  limit: number
}
```

### 2. 播放控制接口

```typescript
// 播放控制
POST /api/lx/player/control
{
  action: 'play' | 'pause' | 'next' | 'prev' | 'seek',
  position?: number  // seek 时使用
}

// 获取播放状态
GET /api/lx/player/status

// 推送到指定设备
POST /api/lx/player/push
{
  musicId: string,
  source: string,
  device?: string
}
```

### 3. 语音口令智能分析（可选）

```typescript
// 配置 AI API
POST /api/lx/ai/config
{
  enabled: boolean,
  baseUrl: string,
  apiKey: string,
  model: string
}

// 分析语音指令
POST /api/lx/ai/parse
{
  text: string  // 用户语音转的文字
}
// 返回：{ songName: string, artist: string }
```

### 4. 自动追加歌曲

```typescript
// 配置自动追加
POST /api/lx/auto-add/config
{
  enabled: boolean,
  maxAdd: number  // 最多追加几首
}

// 触发自动追加（当播放到最后一首时）
POST /api/lx/auto-add/trigger
{
  currentSong: {...},
  playlist: [...]
}
```

### 5. MusicFree 插件支持

```typescript
// 插件管理
GET /api/lx/plugins/list
POST /api/lx/plugins/import
DELETE /api/lx/plugins/:name
PUT /api/lx/plugins/:name/enable
PUT /api/lx/plugins/:name/disable

// 使用插件搜索
POST /api/lx/plugin/search
{
  pluginName: string,
  keyword: string,
  page: number,
  limit: number
}
```

### 6. 播放列表管理

```typescript
// 创建播放列表
POST /api/lx/playlist/create
{
  name: string,
  songs: Array<{musicId, source}>
}

// 添加到播放列表
POST /api/lx/playlist/add
{
  playlistId: number,
  songs: Array<{musicId, source}>
}

// 获取播放列表
GET /api/lx/playlist/:id
```

### 7. 历史记录

```typescript
// 获取播放历史
GET /api/lx/history?limit=50

// 清空历史
DELETE /api/lx/history
```

### 8. 收藏功能

```typescript
// 收藏歌曲
POST /api/lx/favorite/add
{
  musicId: string,
  source: string
}

// 取消收藏
POST /api/lx/favorite/remove
{
  musicId: string
}

// 获取收藏列表
GET /api/lx/favorites
```

## 🔧 实现策略

### 阶段一：核心功能（v2.0.0）
1. ✅ 增强搜索（多源支持）
2. ✅ 播放控制接口
3. ✅ 播放列表管理
4. ✅ 收藏功能

### 阶段二：高级功能（v2.1.0）
1. ⏳ 自动追加歌曲
2. ⏳ 历史记录
3. ⏳ 播放状态推送

### 阶段三：AI 功能（v2.2.0）
1. ⏳ 语音口令智能分析
2. ⏳ 智能推荐

### 阶段四：插件系统（v2.3.0）
1. ⏳ MusicFree 插件支持
2. ⏳ 插件市场

## 📦 配置结构

```json
{
  "tunefree": {
    "enabled": true,
    "baseUrl": "https://api.tunefree.fun"
  },
  "musicfree": {
    "enabled": false,
    "plugins": []
  },
  "ai": {
    "enabled": false,
    "baseUrl": "",
    "apiKey": "",
    "model": "qwen-plus"
  },
  "autoAdd": {
    "enabled": false,
    "maxAdd": 5
  },
  "devices": {
    "default": "default_device",
    "list": []
  }
}
```

## 🔗 与 Songloft 主程序集成

### 权限需求
- `songs.read` - 读取歌曲
- `songs.write` - 添加歌曲到库
- `playlists.read` - 读取歌单
- `playlists.write` - 创建/修改歌单
- `storage` - 持久化配置
- `network` - API 调用
- `inter-plugin` - 与其他插件通信（可选）

### 消息通信
```typescript
// 发送到 Songloft 主程序
await songloft.comm.send('songloft-core', 'play', {
  musicId: 'xxx',
  source: 'kg'
});

// 监听播放事件
songloft.comm.onMessage('song-ended', async (payload) => {
  // 触发自动追加
  if (config.autoAdd.enabled) {
    await autoAddSong(payload.currentSong);
  }
});
```

## 🚀 下一步

1. 更新插件代码实现核心接口
2. 更新 Web UI 支持新功能
3. 测试并构建 v2.0.0
4. 发布到 GitHub Release
