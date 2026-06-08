/**
 * Songloft Online Music Plugin
 * 在线音乐插件 - 支持多平台音乐搜索和播放
 * 
 * 功能特性:
 * - 集成 TuneFree API 开放接口
 * - 支持多个音乐平台 (kg, kw, tx, wy, mg)
 * - 在线搜索和播放
 * - 歌单管理
 * - 歌词显示
 */

import { createRouter, jsonResponse, parseQuery, type HTTPRequest, type HTTPResponse } from '@songloft/plugin-sdk';

const router = createRouter();

// 插件配置接口
interface PluginConfig {
  tuneFreeApiUrl?: string;
  enableTuneFree: boolean;
  enableLocalMusic: boolean;
  autoAddSong: boolean;
}

// 默认配置
const DEFAULT_CONFIG: PluginConfig = {
  tuneFreeApiUrl: 'https://api.tunefree.fun',
  enableTuneFree: true,
  enableLocalMusic: false,
  autoAddSong: false,
};

// 插件生命周期
export async function onInit() {
  console.log('Online Music Plugin initialized!');
  
  // 加载配置
  const config = await loadConfig();
  console.log('Plugin config loaded:', config);
  
  // 注册路由
  registerRoutes();
}

export async function onDeinit() {
  console.log('Online Music Plugin deinitialized!');
}

// 加载配置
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

// 保存配置
async function saveConfig(config: PluginConfig): Promise<void> {
  try {
    await songloft.storage.set('plugin_config', config);
  } catch (e) {
    console.error('Failed to save config:', e);
    throw e;
  }
}

// 注册路由
function registerRoutes() {
  // 搜索音乐
  router.get('/api/music/search', handleSearch);
  
  // 获取播放 URL
  router.get('/api/music/url', handleGetUrl);
  
  // 获取歌词
  router.get('/api/music/lyric', handleGetLyric);
  
  // 获取歌单列表
  router.get('/api/music/playlist', handleGetPlaylists);
  
  // 获取歌单详情
  router.get('/api/music/playlist/detail', handleGetPlaylistDetail);
  
  // 获取排行榜
  router.get('/api/music/leaderboard', handleGetLeaderboard);
  
  // 获取热搜
  router.get('/api/music/hot-search', handleGetHotSearch);
  
  // 配置管理
  router.get('/api/config', handleGetConfig);
  router.post('/api/config', handleSaveConfig);
  
  // 静态页面
  router.get('/', handleIndex);
}

// 路由处理函数

// 搜索音乐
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
    
    // 使用 TuneFree API 搜索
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

// 获取播放 URL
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

// 获取歌词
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

// 获取歌单列表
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

// 获取歌单详情
async function handleGetPlaylistDetail(req: HTTPRequest): Promise<HTTPResponse> {
  try {
    const query = parseQuery(req.query);
    const playlistId = query.playlistId;
    const source = query.source;
    const page = parseInt(query.page || '1');
    
    if (!playlistId || !source) {
      return jsonResponse({ error: 'playlistId and source are required' }, 400);
    }
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      const response = await fetch(`${config.tuneFreeApiUrl}/playlist/detail?playlistId=${playlistId}&source=${source}&page=${page}`, {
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
    console.error('Get playlist detail error:', e);
    return jsonResponse({ error: 'Failed to get playlist detail', message: (e as Error).message }, 500);
  }
}

// 获取排行榜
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

// 获取热搜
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

// 获取配置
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

// 保存配置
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

// 首页
async function handleIndex(req: HTTPRequest): Promise<HTTPResponse> {
  // 返回静态页面
  const staticContent = await songloft.fs.readFile('static/index.html', { encoding: 'utf8' });
  return {
    statusCode: 200,
    headers: { 'Content-Type': 'text/html' },
    body: staticContent,
  };
}

// HTTP 请求入口
export async function onHTTPRequest(req: HTTPRequest): Promise<HTTPResponse> {
  return await router.handle(req);
}
