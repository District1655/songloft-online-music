/**
 * Songloft Online Music Plugin v2.0
 * 在线音乐插件 - 整合 xiaomusic-online 功能
 * 
 * 功能特性:
 * - 集成 TuneFree API 开放接口
 * - 支持多个音乐平台 (kg, kw, tx, wy, mg)
 * - 在线搜索和播放
 * - 播放控制
 * - 播放列表管理
 * - 收藏功能
 * - 历史记录
 * - 自动追加歌曲
 * - 歌词显示
 */

import { createRouter, jsonResponse, parseQuery, type HTTPRequest, type HTTPResponse } from '@songloft/plugin-sdk';

const router = createRouter();

// ==================== 类型定义 ====================

interface SongInfo {
  musicId: string;
  title: string;
  artist: string;
  album?: string;
  duration: number;
  source: string;
  cover?: string;
  url?: string;
}

interface PlaylistInfo {
  id: number;
  name: string;
  songs: SongInfo[];
  createdAt: number;
}

interface PluginConfig {
  // lxserver 服务器配置
  lxserverUrl: string;  // 完整的服务器地址，如 http://192.168.9.3:9527/api
  lxserverToken?: string;  // 认证 token
  lxserverUsername?: string;  // 用户名
  
  // TuneFree API 配置
  tuneFreeApiUrl?: string;
  enableTuneFree: boolean;
  
  // 自动追加歌曲配置
  autoAddSong: boolean;
  autoAddMaxCount: number;
  
  // AI 配置（可选）
  aiEnabled: boolean;
  aiBaseUrl?: string;
  aiApiKey?: string;
  aiModel?: string;
  
  // 设备配置
  defaultDevice?: string;
}

const DEFAULT_CONFIG: PluginConfig = {
  lxserverUrl: 'http://127.0.0.1:9527/api',
  lxserverToken: '',
  lxserverUsername: '',
  tuneFreeApiUrl: 'https://api.tunefree.fun',
  enableTuneFree: true,
  autoAddSong: false,
  autoAddMaxCount: 5,
  aiEnabled: false,
  defaultDevice: 'default',
};

// 播放状态
let currentPlaying: SongInfo | null = null;
let isPlaying = false;
let playbackHistory: SongInfo[] = [];
let favorites: SongInfo[] = [];
let playlists: PlaylistInfo[] = [];

// ==================== 插件生命周期 ====================

export async function onInit() {
  console.log('Online Music Plugin v2.0 initialized!');
  
  // 加载配置
  const config = await loadConfig();
  console.log('Plugin config loaded:', config);
  
  // 加载持久化数据
  await loadPersistentData();
  
  // 注册路由
  registerRoutes();
  
  // 监听播放结束事件（用于自动追加歌曲）
  setupPlaybackListeners();
}

export async function onDeinit() {
  console.log('Online Music Plugin v2.0 deinitialized!');
  // 保存数据
  await savePersistentData();
}

// ==================== 数据持久化 ====================

async function loadConfig(): Promise<PluginConfig> {
  try {
    const stored = await songloft.storage.get('plugin_config');
    if (stored) {
      return { ...DEFAULT_CONFIG, ...(stored as object) };
    }
  } catch (e) {
    console.error('Failed to load config:', e);
  }
  return DEFAULT_CONFIG;
}

async function saveConfig(config: PluginConfig): Promise<void> {
  try {
    await songloft.storage.set('plugin_config', config);
  } catch (e) {
    console.error('Failed to save config:', e);
    throw e;
  }
}

async function loadPersistentData() {
  try {
    // 加载历史记录
    const history = await songloft.storage.get('playback_history');
    if (history && Array.isArray(history)) {
      playbackHistory = history.slice(-100); // 最多保留 100 条
    }
    
    // 加载收藏
    const favs = await songloft.storage.get('favorites');
    if (favs && Array.isArray(favs)) {
      favorites = favs;
    }
    
    // 加载播放列表
    const pls = await songloft.storage.get('playlists');
    if (pls && Array.isArray(pls)) {
      playlists = pls;
    }
  } catch (e) {
    console.error('Failed to load persistent data:', e);
  }
}

async function savePersistentData() {
  try {
    await songloft.storage.set('playback_history', playbackHistory);
    await songloft.storage.set('favorites', favorites);
    await songloft.storage.set('playlists', playlists);
  } catch (e) {
    console.error('Failed to save persistent data:', e);
  }
}

// ==================== 路由注册 ====================

function registerRoutes() {
  // ===== 原有 API =====
  router.get('/api/music/search', handleSearch);
  router.get('/api/music/url', handleGetUrl);
  router.get('/api/music/lyric', handleGetLyric);
  router.get('/api/music/playlist', handleGetPlaylists);
  router.get('/api/music/leaderboard', handleGetLeaderboard);
  router.get('/api/music/hot-search', handleGetHotSearch);
  
  // ===== v2.0 新增 API =====
  
  // 播放控制
  router.post('/api/lx/player/control', handlePlayerControl);
  router.get('/api/lx/player/status', handlePlayerStatus);
  router.post('/api/lx/player/push', handlePlayerPush);
  
  // 播放列表管理
  router.get('/api/lx/playlists', handleGetPlaylistsList);
  router.post('/api/lx/playlist/create', handleCreatePlaylist);
  router.post('/api/lx/playlist/add', handleAddToPlaylist);
  router.get('/api/lx/playlist/:id', handleGetPlaylistDetail);
  router.delete('/api/lx/playlist/:id', handleDeletePlaylist);
  
  // 收藏功能
  router.get('/api/lx/favorites', handleGetFavorites);
  router.post('/api/lx/favorite/add', handleAddFavorite);
  router.post('/api/lx/favorite/remove', handleRemoveFavorite);
  
  // 历史记录
  router.get('/api/lx/history', handleGetHistory);
  router.delete('/api/lx/history', handleClearHistory);
  
  // 自动追加歌曲
  router.get('/api/lx/auto-add/status', handleGetAutoAddStatus);
  router.post('/api/lx/auto-add/config', handleSetAutoAddConfig);
  
  // AI 语音分析（可选）
  router.post('/api/lx/ai/parse', handleAIParse);
  router.get('/api/lx/ai/config', handleGetAIConfig);
  router.post('/api/lx/ai/config', handleSetAIConfig);
  
  // 配置管理
  router.get('/api/config', handleGetConfig);
  router.post('/api/config', handleSaveConfig);
  
  // 静态页面
  router.get('/', handleIndex);
}

// ==================== 播放控制 ====================

async function handlePlayerControl(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { action, position } = body;
    
    if (!action) {
      return jsonResponse({ error: 'action is required' }, 400);
    }
    
    // 通过 Songloft 主程序控制播放
    switch (action) {
      case 'play':
        await songloft.comm.send('songloft-core', 'player:play', {});
        isPlaying = true;
        break;
      case 'pause':
        await songloft.comm.send('songloft-core', 'player:pause', {});
        isPlaying = false;
        break;
      case 'next':
        await songloft.comm.send('songloft-core', 'player:next', {});
        break;
      case 'prev':
        await songloft.comm.send('songloft-core', 'player:prev', {});
        break;
      case 'seek':
        if (position === undefined) {
          return jsonResponse({ error: 'position is required for seek' }, 400);
        }
        await songloft.comm.send('songloft-core', 'player:seek', { position });
        break;
      default:
        return jsonResponse({ error: 'invalid action' }, 400);
    }
    
    return jsonResponse({
      success: true,
      action,
      isPlaying,
    });
  } catch (e) {
    console.error('Player control error:', e);
    return jsonResponse({ error: 'Failed to control player', message: (e as Error).message }, 500);
  }
}

async function handlePlayerStatus(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    return jsonResponse({
      success: true,
      data: {
        isPlaying,
        currentPlaying,
        history: playbackHistory.slice(-10),
        favorites: favorites.length,
        playlists: playlists.length,
      },
    });
  } catch (e) {
    console.error('Player status error:', e);
    return jsonResponse({ error: 'Failed to get player status', message: (e as Error).message }, 500);
  }
}

async function handlePlayerPush(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { musicId, source, device } = body;
    
    if (!musicId || !source) {
      return jsonResponse({ error: 'musicId and source are required' }, 400);
    }
    
    // 获取播放 URL
    const config = await loadConfig();
    let url: string;
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const response = await fetch(`${config.tuneFreeApiUrl}/music/url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ musicId, source }),
      });
      
      const data = await response.json();
      url = data.url;
    } else {
      return jsonResponse({ error: 'No available music source' }, 400);
    }
    
    // 添加到播放历史
    const songInfo: SongInfo = {
      musicId,
      title: body.title || 'Unknown',
      artist: body.artist || 'Unknown',
      duration: body.duration || 0,
      source,
      url,
      cover: body.cover,
      album: body.album,
    };
    
    currentPlaying = songInfo;
    playbackHistory.push(songInfo);
    if (playbackHistory.length > 100) {
      playbackHistory.shift();
    }
    await savePersistentData();
    
    // 推送到设备
    if (device) {
      await songloft.comm.send('songloft-core', 'device:play', {
        device,
        url,
        title: songInfo.title,
        artist: songInfo.artist,
      });
    }
    
    return jsonResponse({
      success: true,
      data: {
        url,
        device: device || config.defaultDevice,
      },
    });
  } catch (e) {
    console.error('Player push error:', e);
    return jsonResponse({ error: 'Failed to push music', message: (e as Error).message }, 500);
  }
}

// ==================== 播放列表管理 ====================

async function handleGetPlaylistsList(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    return jsonResponse({
      success: true,
      data: playlists.map(pl => ({
        id: pl.id,
        name: pl.name,
        songCount: pl.songs.length,
        createdAt: pl.createdAt,
      })),
    });
  } catch (e) {
    console.error('Get playlists error:', e);
    return jsonResponse({ error: 'Failed to get playlists', message: (e as Error).message }, 500);
  }
}

async function handleCreatePlaylist(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { name, songs } = body;
    
    if (!name) {
      return jsonResponse({ error: 'name is required' }, 400);
    }
    
    const newPlaylist: PlaylistInfo = {
      id: Date.now(),
      name,
      songs: songs || [],
      createdAt: Date.now(),
    };
    
    playlists.push(newPlaylist);
    await savePersistentData();
    
    return jsonResponse({
      success: true,
      data: newPlaylist,
    });
  } catch (e) {
    console.error('Create playlist error:', e);
    return jsonResponse({ error: 'Failed to create playlist', message: (e as Error).message }, 500);
  }
}

async function handleAddToPlaylist(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { playlistId, songs } = body;
    
    if (!playlistId || !songs) {
      return jsonResponse({ error: 'playlistId and songs are required' }, 400);
    }
    
    const playlist = playlists.find(pl => pl.id === playlistId);
    if (!playlist) {
      return jsonResponse({ error: 'Playlist not found' }, 404);
    }
    
    playlist.songs.push(...songs);
    await savePersistentData();
    
    return jsonResponse({
      success: true,
      data: playlist,
    });
  } catch (e) {
    console.error('Add to playlist error:', e);
    return jsonResponse({ error: 'Failed to add to playlist', message: (e as Error).message }, 500);
  }
}

async function handleGetPlaylistDetail(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const playlistId = parseInt(query.id);
    
    if (!playlistId) {
      return jsonResponse({ error: 'playlist id is required' }, 400);
    }
    
    const playlist = playlists.find(pl => pl.id === playlistId);
    if (!playlist) {
      return jsonResponse({ error: 'Playlist not found' }, 404);
    }
    
    return jsonResponse({
      success: true,
      data: playlist,
    });
  } catch (e) {
    console.error('Get playlist detail error:', e);
    return jsonResponse({ error: 'Failed to get playlist detail', message: (e as Error).message }, 500);
  }
}

async function handleDeletePlaylist(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const playlistId = parseInt(query.id);
    
    if (!playlistId) {
      return jsonResponse({ error: 'playlist id is required' }, 400);
    }
    
    playlists = playlists.filter(pl => pl.id !== playlistId);
    await savePersistentData();
    
    return jsonResponse({
      success: true,
    });
  } catch (e) {
    console.error('Delete playlist error:', e);
    return jsonResponse({ error: 'Failed to delete playlist', message: (e as Error).message }, 500);
  }
}

// ==================== 收藏功能 ====================

async function handleGetFavorites(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    return jsonResponse({
      success: true,
      data: favorites,
    });
  } catch (e) {
    console.error('Get favorites error:', e);
    return jsonResponse({ error: 'Failed to get favorites', message: (e as Error).message }, 500);
  }
}

async function handleAddFavorite(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const song: SongInfo = body;
    
    if (!song.musicId) {
      return jsonResponse({ error: 'musicId is required' }, 400);
    }
    
    // 检查是否已存在
    const exists = favorites.some(f => f.musicId === song.musicId);
    if (!exists) {
      favorites.push(song);
      await savePersistentData();
    }
    
    return jsonResponse({
      success: true,
      data: favorites,
    });
  } catch (e) {
    console.error('Add favorite error:', e);
    return jsonResponse({ error: 'Failed to add favorite', message: (e as Error).message }, 500);
  }
}

async function handleRemoveFavorite(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { musicId } = body;
    
    if (!musicId) {
      return jsonResponse({ error: 'musicId is required' }, 400);
    }
    
    favorites = favorites.filter(f => f.musicId !== musicId);
    await savePersistentData();
    
    return jsonResponse({
      success: true,
      data: favorites,
    });
  } catch (e) {
    console.error('Remove favorite error:', e);
    return jsonResponse({ error: 'Failed to remove favorite', message: (e as Error).message }, 500);
  }
}

// ==================== 历史记录 ====================

async function handleGetHistory(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const limit = parseInt(query.limit || '50');
    
    return jsonResponse({
      success: true,
      data: playbackHistory.slice(-limit),
    });
  } catch (e) {
    console.error('Get history error:', e);
    return jsonResponse({ error: 'Failed to get history', message: (e as Error).message }, 500);
  }
}

async function handleClearHistory(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    playbackHistory = [];
    await savePersistentData();
    
    return jsonResponse({
      success: true,
    });
  } catch (e) {
    console.error('Clear history error:', e);
    return jsonResponse({ error: 'Failed to clear history', message: (e as Error).message }, 500);
  }
}

// ==================== 自动追加歌曲 ====================

async function handleGetAutoAddStatus(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const config = await loadConfig();
    
    return jsonResponse({
      success: true,
      data: {
        enabled: config.autoAddSong,
        maxCount: config.autoAddMaxCount,
      },
    });
  } catch (e) {
    console.error('Get auto add status error:', e);
    return jsonResponse({ error: 'Failed to get auto add status', message: (e as Error).message }, 500);
  }
}

async function handleSetAutoAddConfig(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { enabled, maxCount } = body;
    
    const config = await loadConfig();
    if (enabled !== undefined) {
      config.autoAddSong = enabled;
    }
    if (maxCount !== undefined) {
      config.autoAddMaxCount = maxCount;
    }
    
    await saveConfig(config);
    
    return jsonResponse({
      success: true,
      data: {
        enabled: config.autoAddSong,
        maxCount: config.autoAddMaxCount,
      },
    });
  } catch (e) {
    console.error('Set auto add config error:', e);
    return jsonResponse({ error: 'Failed to set auto add config', message: (e as Error).message }, 500);
  }
}

// ==================== AI 语音分析 ====================

async function handleAIParse(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { text } = body;
    
    if (!text) {
      return jsonResponse({ error: 'text is required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (!config.aiEnabled || !config.aiApiKey) {
      return jsonResponse({ error: 'AI not enabled or no API key' }, 400);
    }
    
    // 调用 AI API 分析
    const prompt = `请从以下文本中提取歌曲名和歌手名，返回 JSON 格式：{"songName": "xxx", "artist": "xxx"}
文本：${text}`;
    
    const response = await fetch(`${config.aiBaseUrl || 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.aiApiKey}`,
      },
      body: JSON.stringify({
        model: config.aiModel || 'qwen-plus',
        messages: [{ role: 'user', content: prompt }],
      }),
    });
    
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '{}';
    const result = JSON.parse(content);
    
    return jsonResponse({
      success: true,
      data: result,
    });
  } catch (e) {
    console.error('AI parse error:', e);
    return jsonResponse({ error: 'Failed to parse with AI', message: (e as Error).message }, 500);
  }
}

async function handleGetAIConfig(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const config = await loadConfig();
    
    return jsonResponse({
      success: true,
      data: {
        enabled: config.aiEnabled,
        baseUrl: config.aiBaseUrl,
        model: config.aiModel,
        hasApiKey: !!config.aiApiKey,
      },
    });
  } catch (e) {
    console.error('Get AI config error:', e);
    return jsonResponse({ error: 'Failed to get AI config', message: (e as Error).message }, 500);
  }
}

async function handleSetAIConfig(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const config = await loadConfig();
    
    if (body.enabled !== undefined) {
      config.aiEnabled = body.enabled;
    }
    if (body.baseUrl !== undefined) {
      config.aiBaseUrl = body.baseUrl;
    }
    if (body.apiKey !== undefined) {
      config.aiApiKey = body.apiKey;
    }
    if (body.model !== undefined) {
      config.aiModel = body.model;
    }
    
    await saveConfig(config);
    
    return jsonResponse({
      success: true,
      data: {
        enabled: config.aiEnabled,
        baseUrl: config.aiBaseUrl,
        model: config.aiModel,
      },
    });
  } catch (e) {
    console.error('Set AI config error:', e);
    return jsonResponse({ error: 'Failed to set AI config', message: (e as Error).message }, 500);
  }
}

// ==================== 原有功能（保持兼容） ====================

async function handleSearch(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const keyword = query.keyword;
    const page = parseInt(query.page || '1');
    const limit = parseInt(query.limit || '20');
    const source = query.source || 'all';
    
    if (!keyword) {
      return jsonResponse({ error: 'keyword is required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const response = await fetch(`${config.tuneFreeApiUrl}/search?keyword=${encodeURIComponent(keyword)}&page=${page}&limit=${limit}&source=${source}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return jsonResponse(data);
    }
    
    return jsonResponse({ error: 'No available music source' }, 400);
  } catch (e) {
    console.error('Search error:', e);
    return jsonResponse({ error: 'Search failed', message: (e as Error).message }, 500);
  }
}

async function handleGetUrl(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { musicId, source, albumId } = body;
    
    if (!musicId || !source) {
      return jsonResponse({ error: 'musicId and source are required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const response = await fetch(`${config.tuneFreeApiUrl}/music/url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ musicId, source, albumId }),
      });
      
      const data = await response.json();
      return jsonResponse(data);
    }
    
    return jsonResponse({ error: 'No available music source' }, 400);
  } catch (e) {
    console.error('Get URL error:', e);
    return jsonResponse({ error: 'Failed to get play URL', message: (e as Error).message }, 500);
  }
}

async function handleGetLyric(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const { musicId, source, albumId } = body;
    
    if (!musicId || !source) {
      return jsonResponse({ error: 'musicId and source are required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const response = await fetch(`${config.tuneFreeApiUrl}/music/lyric`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ musicId, source, albumId }),
      });
      
      const data = await response.json();
      return jsonResponse(data);
    }
    
    return jsonResponse({ error: 'Lyric not found' }, 404);
  } catch (e) {
    console.error('Get lyric error:', e);
    return jsonResponse({ error: 'Failed to get lyric', message: (e as Error).message }, 500);
  }
}

async function handleGetPlaylists(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const source = query.source;
    const tagId = query.tagId || '';
    const page = parseInt(query.page || '1');
    
    if (!source) {
      return jsonResponse({ error: 'source is required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const response = await fetch(`${config.tuneFreeApiUrl}/playlist?source=${source}&tagId=${tagId}&page=${page}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      
      const data = await response.json();
      return jsonResponse({
        success: true,
        data: data,
      });
    }
    
    return jsonResponse({ error: 'No available music source' }, 400);
  } catch (e) {
    console.error('Get playlists error:', e);
    return jsonResponse({ error: 'Failed to get playlists', message: (e as Error).message }, 500);
  }
}

async function handleGetLeaderboard(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const source = query.source;
    const boardId = query.boardId;
    const page = parseInt(query.page || '1');
    
    if (!source) {
      return jsonResponse({ error: 'source is required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const url = boardId 
        ? `${config.tuneFreeApiUrl}/leaderboard?source=${source}&boardId=${boardId}&page=${page}`
        : `${config.tuneFreeApiUrl}/leaderboard?source=${source}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      
      const data = await response.json();
      return jsonResponse({
        success: true,
        data: data,
      });
    }
    
    return jsonResponse({ error: 'No available music source' }, 400);
  } catch (e) {
    console.error('Get leaderboard error:', e);
    return jsonResponse({ error: 'Failed to get leaderboard', message: (e as Error).message }, 500);
  }
}

async function handleGetHotSearch(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const source = query.source;
    
    if (!source) {
      return jsonResponse({ error: 'source is required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const response = await fetch(`${config.tuneFreeApiUrl}/hot-search?source=${source}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      
      const data = await response.json();
      return jsonResponse({
        success: true,
        data: data,
      });
    }
    
    return jsonResponse({ error: 'No available music source' }, 400);
  } catch (e) {
    console.error('Get hot search error:', e);
    return jsonResponse({ error: 'Failed to get hot search', message: (e as Error).message }, 500);
  }
}

async function handleGetConfig(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const config = await loadConfig();
    return jsonResponse({
      success: true,
      data: config,
    });
  } catch (e) {
    console.error('Get config error:', e);
    return jsonResponse({ error: 'Failed to get config', message: (e as Error).message }, 500);
  }
}

async function handleSaveConfig(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const body = JSON.parse(req.body ? new TextDecoder().decode(req.body) : '{}');
    const config: PluginConfig = { ...DEFAULT_CONFIG, ...body };
    await saveConfig(config);
    
    return jsonResponse({
      success: true,
      data: config,
    });
  } catch (e) {
    console.error('Save config error:', e);
    return jsonResponse({ error: 'Failed to save config', message: (e as Error).message }, 500);
  }
}

async function handleIndex(req: HTTPRequest): Promise<HTTPResponse> {
  const staticContent = await songloft.fs.readFile('static/index.html', { encoding: 'utf8' });
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'text/html' },
    body: staticContent,
  };
}

// ==================== 辅助功能 ====================

function setupPlaybackListeners() {
  // 监听播放结束事件
  songloft.comm.onMessage('song-ended', async (payload, from) => {
    const config = await loadConfig();
    
    if (config.autoAddSong && currentPlaying) {
      // 自动追加同歌手的歌曲
      await autoAddSong(currentPlaying);
    }
  });
}

async function autoAddSong(currentSong: SongInfo) {
  try {
    const config = await loadConfig();
    const artist = currentSong.artist;
    
    if (!artist) return;
    
    // 搜索同歌手的歌曲
    const response = await fetch(`${config.tuneFreeApiUrl}/search?keyword=${encodeURIComponent(artist)}&page=1&limit=${config.autoAddMaxCount}&source=all`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    
    const data = await response.json();
    
    if (data.data && data.data.length > 0) {
      // 过滤掉已经播放过的歌曲
      const newSongs = data.data.filter((song: any) => 
        !playbackHistory.some(h => h.musicId === song.musicId)
      ).slice(0, config.autoAddMaxCount);
      
      console.log(`Auto-added ${newSongs.length} songs by ${artist}`);
      
      // 可以通过 Songloft 主程序添加到播放队列
      for (const song of newSongs) {
        await songloft.comm.send('songloft-core', 'queue:add', song);
      }
    }
  } catch (e) {
    console.error('Auto add song error:', e);
  }
}

// HTTP 请求入口
export async function onHTTPRequest(req: HTTPRequest): Promise<HTTPResponse> {
  return await router.handle(req);
}
