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

import { router, jsonResponse, type RouterContext } from '@songloft/plugin-sdk';
import { Registry, KgSearcher, KwSearcher, TxSearcher, WySearcher, MgSearcher } from '@songloft/musicsdk';

// 初始化音乐 SDK 注册表
const registry = new Registry();

// 注册所有支持的音源
registry.register(new KgSearcher()); // 酷狗
registry.register(new KwSearcher()); // 酷我
registry.register(new TxSearcher()); // 腾讯
registry.register(new WySearcher()); // 网易云
registry.register(new MgSearcher()); // 咪咕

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
export async function onActivate() {
  console.log('Online Music Plugin activated!');
  
  // 加载配置
  const config = await loadConfig();
  console.log('Plugin config loaded:', config);
  
  // 注册路由
  registerRoutes();
}

export async function onDeactivate() {
  console.log('Online Music Plugin deactivated!');
}

// 加载配置
async function loadConfig(): Promise<PluginConfig> {
  try {
    const stored = await storage.get('plugin_config');
    if (stored) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
    }
  } catch (e) {
    console.error('Failed to load config:', e);
  }
  return DEFAULT_CONFIG;
}

// 保存配置
async function saveConfig(config: PluginConfig): Promise<void> {
  try {
    await storage.set('plugin_config', JSON.stringify(config));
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
async function handleSearch(ctx: RouterContext) {
  try {
    const { keyword, page = 1, limit = 20, source = 'all' } = ctx.query;
    
    if (!keyword) {
      return jsonResponse(ctx, 400, { error: 'keyword is required' });
    }
    
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    
    let results: any[] = [];
    
    if (source === 'all') {
      // 搜索所有平台
      const platforms = registry.all();
      const searchPromises = platforms.map(async (platform) => {
        try {
          const searcher = registry.get(platform.id);
          if (searcher) {
            const result = await searcher.search(keyword, pageNum, limitNum);
            return result.list.map((item) => ({ ...item, source: platform.id }));
          }
        } catch (e) {
          console.error(`Search failed for ${platform.id}:`, e);
        }
        return [];
      });
      
      const platformResults = await Promise.all(searchPromises);
      results = platformResults.flat();
    } else {
      // 搜索指定平台
      const searcher = registry.get(source as string);
      if (searcher) {
        const result = await searcher.search(keyword, pageNum, limitNum);
        results = result.list;
      }
    }
    
    return jsonResponse(ctx, 200, {
      success: true,
      data: results,
      total: results.length,
      page: pageNum,
      limit: limitNum,
    });
  } catch (e) {
    console.error('Search error:', e);
    return jsonResponse(ctx, 500, { error: 'Search failed', message: (e as Error).message });
  }
}

// 获取播放 URL
async function handleGetUrl(ctx: RouterContext) {
  try {
    const { musicId, source, albumId } = ctx.query;
    
    if (!musicId || !source) {
      return jsonResponse(ctx, 400, { error: 'musicId and source are required' });
    }
    
    // 这里需要根据不同平台实现获取播放 URL 的逻辑
    // 由于 musicsdk 主要是搜索接口，播放 URL 获取需要各平台自己实现
    // 这里提供一个框架
    
    const config = await loadConfig();
    
    if (config.enableTuneFree && config.tuneFreeApiUrl) {
      // 使用 TuneFree API
      const response = await fetch(`${config.tuneFreeApiUrl}/music/url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ musicId, source, albumId }),
      });
      
      const data = await response.json();
      return jsonResponse(ctx, 200, data);
    }
    
    return jsonResponse(ctx, 400, { error: 'No available music source' });
  } catch (e) {
    console.error('Get URL error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to get play URL', message: (e as Error).message });
  }
}

// 获取歌词
async function handleGetLyric(ctx: RouterContext) {
  try {
    const { musicId, source, albumId } = ctx.query;
    
    if (!musicId || !source) {
      return jsonResponse(ctx, 400, { error: 'musicId and source are required' });
    }
    
    const songInfo: Record<string, unknown> = {
      musicId,
      source,
      albumId,
    };
    
    // 使用 musicsdk 的歌词获取器
    const fetcher = registry.getLyricFetcher(source as string);
    if (fetcher) {
      const params = fetcher.lyricParams(songInfo);
      if (params) {
        const lyricResult = await fetcher.getLyric(songInfo);
        return jsonResponse(ctx, 200, {
          success: true,
          data: lyricResult,
        });
      }
    }
    
    return jsonResponse(ctx, 404, { error: 'Lyric not found' });
  } catch (e) {
    console.error('Get lyric error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to get lyric', message: (e as Error).message });
  }
}

// 获取歌单列表
async function handleGetPlaylists(ctx: RouterContext) {
  try {
    const { source, tagId, page = 1 } = ctx.query;
    
    if (!source) {
      return jsonResponse(ctx, 400, { error: 'source is required' });
    }
    
    const provider = registry.getSongListProvider(source as string);
    if (!provider) {
      return jsonResponse(ctx, 404, { error: 'Provider not found' });
    }
    
    const result = await provider.getList(tagId as string, parseInt(page as string));
    
    return jsonResponse(ctx, 200, {
      success: true,
      data: result,
    });
  } catch (e) {
    console.error('Get playlists error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to get playlists', message: (e as Error).message });
  }
}

// 获取歌单详情
async function handleGetPlaylistDetail(ctx: RouterContext) {
  try {
    const { playlistId, source, page = 1 } = ctx.query;
    
    if (!playlistId || !source) {
      return jsonResponse(ctx, 400, { error: 'playlistId and source are required' });
    }
    
    const provider = registry.getSongListProvider(source as string);
    if (!provider) {
      return jsonResponse(ctx, 404, { error: 'Provider not found' });
    }
    
    const result = await provider.getListDetail(playlistId, parseInt(page as string));
    
    return jsonResponse(ctx, 200, {
      success: true,
      data: result,
    });
  } catch (e) {
    console.error('Get playlist detail error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to get playlist detail', message: (e as Error).message });
  }
}

// 获取排行榜
async function handleGetLeaderboard(ctx: RouterContext) {
  try {
    const { source, boardId, page = 1 } = ctx.query;
    
    if (!source) {
      return jsonResponse(ctx, 400, { error: 'source is required' });
    }
    
    const provider = registry.getLeaderboardProvider(source as string);
    if (!provider) {
      return jsonResponse(ctx, 404, { error: 'Provider not found' });
    }
    
    const boards = provider.getBoards(source);
    
    if (boardId) {
      const result = await provider.getList(source, boardId, parseInt(page as string));
      return jsonResponse(ctx, 200, {
        success: true,
        data: result,
      });
    }
    
    return jsonResponse(ctx, 200, {
      success: true,
      data: boards,
    });
  } catch (e) {
    console.error('Get leaderboard error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to get leaderboard', message: (e as Error).message });
  }
}

// 获取热搜
async function handleGetHotSearch(ctx: RouterContext) {
  try {
    const { source } = ctx.query;
    
    if (!source) {
      return jsonResponse(ctx, 400, { error: 'source is required' });
    }
    
    const fetcher = registry.getHotSearchFetcher(source as string);
    if (!fetcher) {
      return jsonResponse(ctx, 404, { error: 'Fetcher not found' });
    }
    
    const result = await fetcher.getHotSearch(source);
    
    return jsonResponse(ctx, 200, {
      success: true,
      data: result,
    });
  } catch (e) {
    console.error('Get hot search error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to get hot search', message: (e as Error).message });
  }
}

// 获取配置
async function handleGetConfig(ctx: RouterContext) {
  try {
    const config = await loadConfig();
    return jsonResponse(ctx, 200, {
      success: true,
      data: config,
    });
  } catch (e) {
    console.error('Get config error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to get config', message: (e as Error).message });
  }
}

// 保存配置
async function handleSaveConfig(ctx: RouterContext) {
  try {
    const body = await ctx.req.json();
    const config: PluginConfig = { ...DEFAULT_CONFIG, ...body };
    await saveConfig(config);
    
    return jsonResponse(ctx, 200, {
      success: true,
      data: config,
    });
  } catch (e) {
    console.error('Save config error:', e);
    return jsonResponse(ctx, 500, { error: 'Failed to save config', message: (e as Error).message });
  }
}

// 首页
async function handleIndex(ctx: RouterContext) {
  // 返回静态页面
  const staticContent = await static.get('index.html');
  return new Response(staticContent, {
    headers: { 'Content-Type': 'text/html' },
  });
}
