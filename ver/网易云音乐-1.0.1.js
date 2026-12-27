/*!
 * @name 网易云音乐
 * @platform 网易云音乐
 * @version 1.0.1
 * @description 更新内容:
   v1.0.1(20261222):1.修复评论区bug 2.添加使用说明
 * @author duoduo61
 * @homepage https://duoduo61.de5.net/
 * @license none
 */
 
//
const PLATFORM = '网易云音乐';
const NET_ORIGIN = 'https://music.163.com';
const NCM_API = 'https://ncm-api.prod.gbclstudio.cn';
const METING_API = 'https://api.qijieya.cn/meting/';

/* 默认评论设置: latest / hot */
const COMMENT_ORDER = 'hot';

const PAGE_SIZE = 30;          // 搜索每页条数
const LIST_PAGE_SIZE = 50;     // 专辑/歌单详情每页条数
const ARTIST_ALBUM_SIZE = 30;  // 作者专辑每页条数

const TIMEOUT = 10000;         // 默认请求超时时间
const CACHE_TTL = 20 * 60 * 1000; // 播放地址缓存时间

const UA_PC =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const UA_MOBILE =
  'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36';

function get(obj, path) {
  const parts = String(path).split('.');
  let cur = obj;
  for (let i = 0; i < parts.length; i++) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[parts[i]];
  }
  return cur;
}

function pick(obj, path) {
  const parts = String(path).split('.');
  let cur = obj;
  for (let i = 0; i < parts.length; i++) {
    if (cur === null || cur === undefined) return undefined;
    const key = parts[i];
    if (Array.isArray(cur) && !/^\d+$/.test(key)) {
      cur = cur.map((v) => (v === null || v === undefined ? undefined : v[key])).find((v) => v !== undefined && v !== null);
    } else {
      cur = cur[key];
    }
  }
  return cur;
}

/* 只接受 http/https 链接 */
function asUrl(v) {
  if (typeof v !== 'string') return '';
  const s = v.trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (s.indexOf('//') === 0) return 'https:' + s;
  return '';
}

/* 封面统一转 https */
function toHttps(url) {
  const s = asUrl(url);
  if (!s) return '';
  return s.replace(/^http:\/\//i, 'https://');
}

function parseJson(text) {
  if (text === null || text === undefined) return null;
  if (typeof text === 'object') return text;
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (isNaN(d.getTime())) return '';
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
}

function firstNonEmpty() {
  for (let i = 0; i < arguments.length; i++) {
    const v = arguments[i];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return '';
}

function joinNames(list) {
  if (!Array.isArray(list)) return '';
  return list
    .map((it) => (it && it.name) || '')
    .filter(Boolean)
    .join(' / ');
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64Encode(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) {
      bytes.push(c);
    } else if (c < 0x800) {
      bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const c2 = str.charCodeAt(++i);
      const cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
      bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    } else {
      bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = bytes[i + 1];
    const b3 = bytes[i + 2];
    out += B64_CHARS[b1 >> 2];
    out += B64_CHARS[((b1 & 3) << 4) | ((b2 === undefined ? 0 : b2) >> 4)];
    out += b2 === undefined ? '=' : B64_CHARS[((b2 & 15) << 2) | ((b3 === undefined ? 0 : b3) >> 6)];
    out += b3 === undefined ? '=' : B64_CHARS[b3 & 63];
  }
  return out;
}

//
function mergeHeaders(base, extra) {
  const out = {};
  let k;
  if (base) for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
  if (extra) for (k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) out[k] = extra[k];
  return out;
}

function viaFetch(url, opt) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const init = { method: opt.method, headers: opt.headers };
  if (opt.body !== undefined && opt.body !== null) init.body = opt.body;
  if (opt.follow === false) init.redirect = 'manual';
  if (ctrl) init.signal = ctrl.signal;

  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      if (ctrl) {
        try {
          ctrl.abort();
        } catch (e) {}
      }
      reject(new Error('请求超时'));
    }, opt.timeout);

    fetch(url, init)
      .then((resp) =>
        resp.text().then((text) => ({
          statusCode: resp.status,
          body: text,
          finalUrl: resp.url || url,
          headers: resp.headers,
        }))
      )
      .then(
        (r) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(r);
        },
        (err) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          reject(err instanceof Error ? err : new Error(String(err)));
        }
      );
  });
}

function viaXHR(url, opt) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(opt.method || 'GET', url, true);
    xhr.timeout = opt.timeout || TIMEOUT;
    const headers = opt.headers || {};
    for (const k in headers) {
      if (Object.prototype.hasOwnProperty.call(headers, k)) {
        try {
          xhr.setRequestHeader(k, headers[k]);
        } catch (e) {}
      }
    }
    xhr.onload = () =>
      resolve({
        statusCode: xhr.status,
        body: xhr.responseText,
        finalUrl: xhr.responseURL || url,
        headers: parseRawHeaders(xhr.getAllResponseHeaders ? xhr.getAllResponseHeaders() : ''),
      });
    xhr.onerror = () => reject(new Error('网络请求失败'));
    xhr.ontimeout = () => reject(new Error('请求超时'));
    xhr.onabort = () => reject(new Error('请求已取消'));
    xhr.send(opt.body === undefined || opt.body === null ? null : opt.body);
  });
}

/* "a: b\r\nc: d" → { a: 'b', c: 'd' } */
function parseRawHeaders(raw) {
  const out = {};
  String(raw || '')
    .split(/\r?\n/)
    .forEach((line) => {
      const i = line.indexOf(':');
      if (i > 0) out[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    });
  return out;
}

function getHeader(res, name) {
  const hs = res && res.headers;
  if (!hs) return '';
  if (typeof hs.get === 'function') {
    const v = hs.get(name);
    return v || '';
  }
  const key = String(name).toLowerCase();
  for (const k in hs) {
    if (Object.prototype.hasOwnProperty.call(hs, k) && k.toLowerCase() === key) return hs[k] || '';
  }
  return '';
}

function viaAxios(url, opt) {
  let axios;
  try {
    axios = require('axios');
  } catch (e) {
    return Promise.reject(new Error('当前环境缺少网络能力'));
  }
  return axios({
    url,
    method: opt.method,
    headers: opt.headers,
    data: opt.body,
    timeout: opt.timeout,
    maxRedirects: 0,
    validateStatus: () => true,
  }).then((resp) => ({
    statusCode: resp.status,
    body: typeof resp.data === 'string' ? resp.data : JSON.stringify(resp.data),
    finalUrl: url,
  }));
}

function request(url, options) {
  const o = options || {};
  const opt = {
    method: (o.method || 'GET').toUpperCase(),
    headers: o.headers || {},
    body: o.body,
    timeout: o.timeout || TIMEOUT,
    follow: o.follow !== false,
  };
  if (typeof fetch === 'function') {
    return viaFetch(url, opt).catch((err) => {
      if (typeof XMLHttpRequest !== 'undefined') return viaXHR(url, opt);
      throw err;
    });
  }
  if (typeof XMLHttpRequest !== 'undefined') return viaXHR(url, opt);
  return viaAxios(url, opt);
}

//
const NETEASE_HEADERS = {
  Referer: NET_ORIGIN + '/',
  Origin: NET_ORIGIN,
  'User-Agent': UA_PC,
  Cookie: 'appver=2.9.7; os=pc; channel=netease;',
};

function neteaseGet(path, timeout) {
  return request(NET_ORIGIN + path, { headers: NETEASE_HEADERS, timeout: timeout || TIMEOUT }).then((res) => {
    if (res.statusCode >= 400) throw new Error('网易云接口异常 HTTP ' + res.statusCode);
    const data = parseJson(res.body);
    if (!data) throw new Error('网易云接口返回无法解析');
    if (data.code && data.code !== 200) throw new Error('网易云接口错误码 ' + data.code);
    return data;
  });
}

function neteasePost(path, body, timeout) {
  return request(NET_ORIGIN + path, {
    method: 'POST',
    headers: mergeHeaders(NETEASE_HEADERS, { 'Content-Type': 'application/x-www-form-urlencoded' }),
    body: body,
    timeout: timeout || TIMEOUT,
  }).then((res) => {
    if (res.statusCode >= 400) throw new Error('网易云接口异常 HTTP ' + res.statusCode);
    const data = parseJson(res.body);
    if (!data) throw new Error('网易云接口返回无法解析');
    if (data.code && data.code !== 200) throw new Error('网易云接口错误码 ' + data.code);
    return data;
  });
}

//
function formatSong(song) {
  if (!song) return null;
  const artists = song.artists || song.ar || [];
  const album = song.album || song.al || {};
  const durationMs = firstNonEmpty(song.duration, song.dt, 0);
  const item = {
    id: String(song.id),
    title: firstNonEmpty(song.name, song.title, '未知歌曲'),
    artist: joinNames(artists) || '未知歌手',
    album: firstNonEmpty(album.name, ''),
    duration: Math.round(Number(durationMs) / 1000),
    artwork: toHttps(firstNonEmpty(album.picUrl, album.blurPicUrl, '')),
  };
  if (album.id) item.albumId = String(album.id);
  if (typeof song.fee === 'number') item.fee = song.fee;
  if (song.mvid) item.mvId = song.mvid;
  return item;
}

function formatAlbum(album) {
  if (!album) return null;
  return {
    id: String(album.id),
    title: firstNonEmpty(album.name, '未知专辑'),
    artist: firstNonEmpty(get(album, 'artist.name'), joinNames(album.artists), ''),
    artwork: toHttps(firstNonEmpty(album.picUrl, album.blurPicUrl, '')),
    date: formatDate(album.publishTime),
    description: firstNonEmpty(album.description, album.briefDesc, ''),
  };
}

function formatArtist(artist) {
  if (!artist) return null;
  return {
    id: String(artist.id),
    name: firstNonEmpty(artist.name, '未知歌手'),
    avatar: toHttps(firstNonEmpty(artist.picUrl, artist.img1v1Url, '')),
    fans: Number(firstNonEmpty(artist.fansSize, artist.fansCount, 0)) || 0,
    description: firstNonEmpty(artist.briefDesc, (artist.alias || artist.alia || []).join(' / '), ''),
    worksNum: Number(firstNonEmpty(artist.musicSize, 0)) || undefined,
  };
}

function formatSheet(playlist) {
  if (!playlist) return null;
  return {
    id: String(playlist.id),
    title: firstNonEmpty(playlist.name, '未知歌单'),
    coverImg: toHttps(firstNonEmpty(playlist.coverImgUrl, playlist.coverImageUrl, '')),
    description: firstNonEmpty(playlist.description, playlist.updateFrequency, ''),
    artist: firstNonEmpty(get(playlist, 'creator.nickname'), ''),
    playCount: Number(firstNonEmpty(playlist.playCount, 0)) || 0,
    worksNum: Number(firstNonEmpty(playlist.trackCount, 0)) || 0,
  };
}


//
const SEARCH_TYPE_MAP = { music: 1, album: 10, artist: 100, sheet: 1000 };

async function fillSongArtwork(items) {
  const need = items.filter((it) => it && (!it.artwork || !it.duration || !it.album));
  if (!need.length) return;
  try {
    const ids = '[' + need.map((it) => it.id).join(',') + ']';
    const data = await neteasePost('/api/song/detail', 'ids=' + encodeURIComponent(ids), 6000);
    const map = {};
    (data.songs || []).forEach((s) => {
      const pic = firstNonEmpty(get(s, 'album.picUrl'), get(s, 'album.blurPicUrl'), '');
      map[String(s.id)] = {
        artwork: pic ? toHttps(pic) : '',
        album: firstNonEmpty(get(s, 'album.name'), ''),
        duration: Math.round(Number(firstNonEmpty(s.duration, s.dt, 0)) || 0),
      };
    });
    need.forEach((it) => {
      const hit = map[it.id];
      if (!hit) return;
      if (!it.artwork && hit.artwork) it.artwork = hit.artwork;
      if (!it.album && hit.album) it.album = hit.album;
      if (!it.duration && hit.duration) it.duration = hit.duration;
    });
  } catch (e) {
  }
}

/*GD Studio（GD音乐台）公共接口*/
const GD_API_HOSTS = [
  'https://music-api.gdstudio.org/api.php',
  'https://music-api.gdstudio.xyz/api.php',
];

async function gdSearchSongs(keyword, page) {
  for (let i = 0; i < GD_API_HOSTS.length; i++) {
    const url =
      GD_API_HOSTS[i] +
      '?types=search&source=netease&name=' +
      encodeURIComponent(keyword) +
      '&count=' +
      PAGE_SIZE +
      '&pages=' +
      page;
    let data = null;
    try {
      const res = await request(url, { headers: { 'User-Agent': UA_PC }, timeout: 6000 });
      if (res.statusCode >= 400) continue;
      data = parseJson(res.body);
    } catch (e) {
      continue;
    }
    const arr = Array.isArray(data)
      ? data
      : (data && (data.data || data.result || data.songs)) || [];
    if (!Array.isArray(arr) || !arr.length) continue;

    const items = arr
      .map((s) => {
        if (!s) return null;
        const id = firstNonEmpty(s.id, s.song_id, s.url_id, '');
        const name = firstNonEmpty(s.name, s.title, s.song_name, '');
        if (!id || !name) return null;
        const artistList = Array.isArray(s.artist) ? s.artist : Array.isArray(s.artists) ? s.artists : [];
        return {
          id: String(id),
          title: String(name),
          artist:
            (artistList.length ? artistList.join(' / ') : firstNonEmpty(s.artist, s.singer, '')) || '未知歌手',
          album: firstNonEmpty(s.album, '', ''),
          duration: Math.round(Number(firstNonEmpty(s.duration, 0)) || 0),
          artwork: toHttps(firstNonEmpty(s.pic, s.artwork, '')),
        };
      })
      .filter(Boolean);

    if (items.length) return items;
  }
  return null;
}

async function search(query, page, type) {
  const keyword = typeof query === 'string' ? query.trim() : '';
  if (!keyword) return { isEnd: true, data: [] };

  const searchType = SEARCH_TYPE_MAP[type];
  if (!searchType) return { isEnd: true, data: [] };

  const p = Math.max(1, Number(page) || 1);
  const offset = (p - 1) * PAGE_SIZE;

  const path =
    '/api/search/get/web?s=' +
    encodeURIComponent(keyword) +
    '&type=' +
    searchType +
    '&offset=' +
    offset +
    '&limit=' +
    PAGE_SIZE;

  let data = null;
  try {
    data = await neteaseGet(path);
  } catch (e) {
    if (type !== 'music') throw e;
  }
  let result = data && data.result;

  if (type === 'music' && (!result || !(result.songs || []).length)) {
    const gdItems = await gdSearchSongs(keyword, p);
    if (gdItems && gdItems.length) {
      await fillSongArtwork(gdItems);
      return { isEnd: gdItems.length < PAGE_SIZE, data: gdItems };
    }
  }

  if (!result) return { isEnd: true, data: [] };

  if (type === 'music') {
    const songs = result.songs || [];
    const items = songs.map(formatSong).filter(Boolean);
    await fillSongArtwork(items);
    const total = Number(firstNonEmpty(result.songCount, offset + songs.length)) || 0;
    return {
      isEnd: songs.length < PAGE_SIZE || offset + songs.length >= total,
      data: items,
    };
  }

  if (type === 'album') {
    const albums = result.albums || [];
    const total = Number(firstNonEmpty(result.albumCount, offset + albums.length)) || 0;
    return {
      isEnd: albums.length < PAGE_SIZE || offset + albums.length >= total,
      data: albums.map(formatAlbum).filter(Boolean),
    };
  }

  if (type === 'artist') {
    const artists = result.artists || [];
    const total = Number(firstNonEmpty(result.artistCount, offset + artists.length)) || 0;
    return {
      isEnd: artists.length < PAGE_SIZE || offset + artists.length >= total,
      data: artists.map(formatArtist).filter(Boolean),
    };
  }

  // sheet
  const sheets = result.playlists || [];
  const total = Number(firstNonEmpty(result.playlistCount, offset + sheets.length)) || 0;
  return {
    isEnd: sheets.length < PAGE_SIZE || offset + sheets.length >= total,
    data: sheets.map(formatSheet).filter(Boolean),
  };
}


/** 偷地址是gay😂😂😂 **/
const QUALITY_CHAIN = {
  low: ['128k'],
  standard: ['128k'],
  high: ['320k', '128k'],
  super: ['flac', '320k', '128k'],
};

/* 星海音源X-Token获取 */
const yyToken = { value: '', ts: 0, deviceId: '' };

function getYyToken() {
  const now = Date.now();
  if (yyToken.value && now - yyToken.ts < 5 * 60 * 1000) return yyToken.value;
  if (!yyToken.deviceId) {
    yyToken.deviceId = 'mf-' + Math.random().toString(36).slice(2, 8) + now.toString(36).slice(-4);
  }
  const payload = {
    device_id: yyToken.deviceId,
    ip: '0.0.0.0',
    timestamp: Math.floor(now / 1000),
    random: Math.random().toString(36).slice(2, 12),
  };
  yyToken.value = base64Encode(JSON.stringify(payload));
  yyToken.ts = now;
  return yyToken.value;
}

const RESOLVERS = [
  {
    tag: 'nianxinxz', //念心
    api: 'https://mcp.nianxinxz.com/share/ceshi/wy.php?id={id}&level={quality}',
    qualityMap: {
      '128k': 'standard',
      '320k': 'exhigh',
      flac: 'lossless',
      flac24bit: 'hires',
      hires: 'hires',
      atmos: 'jyeffect',
      master: 'jymaster',
    },
    headers: { 'User-Agent': UA_MOBILE },
    after: (data) => {
      if (data && Number(data.code) === 200 && data.url) return data.url;
      throw new Error(firstNonEmpty(get(data, 'msg'), get(data, 'message'), '无播放地址'));
    },
  },
  {
    tag: 'baimusic', //白子
    api: 'http://106.55.0.102/baimusic/musicurl.php?source=wy&musicId={id}&quality={quality}',
    qualityMap: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
    headers: { 'User-Agent': UA_MOBILE },
    after: (data) => {
      if (data && Number(data.code) === 0 && data.url) return data.url;
      if (data && Number(data.code) === 200 && data.url) return data.url;
      throw new Error(firstNonEmpty(get(data, 'msg'), get(data, 'message'), '无播放地址'));
    },
    urlFields: ['url', 'data.url'],
  },
  {
    tag: 'kxwa', //星海音源
    //旧版接口yy.zddyr.top已失效，已修改为最新版本的yy.kxwa.top
    api: 'https://yy.kxwa.top/lx/api/?source=wy&songmid={id}&quality={quality}',
    qualityMap: { '128k': '128k', '320k': '320k', flac: 'flac', hires: 'hires' },
    headers: { 'User-Agent': UA_MOBILE },
    before: (params) => {
      params.headers = params.headers || {};
      params.headers['X-Token'] = getYyToken();
      params.headers['X-Client'] = 'YYMusicSource/v1.0.0 (Android)';
      return params;
    },
    after: (data) => {
      if (data && Number(data.code) === 200 && data.url) return data.url;
      throw new Error(firstNonEmpty(get(data, 'msg'), get(data, 'message'), '无播放地址'));
    },
    urlFields: ['url', 'data.url'],
  },
  {
    tag: 'meting', //祈杰 Meting API
    //直接 302 跳到 CDN 直链
    api: 'https://api.qijieya.cn/meting/?server=netease&type=url&id={id}',
    redirect: true,
    qualityMap: { '128k': '128k', '320k': '320k', flac: 'flac', flac24bit: 'hires', hires: 'hires' },
    headers: { 'User-Agent': UA_PC },
    timeout: 8000,
  },
  {
    tag: 'wwoyun', //zm.wwoyun.cn
    // 标准 NeteaseCloudMusicApi 实例。注意它只认老接口 /song/url?br=，新接口 /song/url/v1 会返回 code -460（"检测到您的网络环境存在风险"）。
    api: 'https://zm.wwoyun.cn/song/url?id={id}&br={quality}',
    qualityMap: { '128k': '128000', '320k': '320000', flac: '999000', flac24bit: '1999000', hires: '1999000' },
    headers: { 'User-Agent': UA_PC },
    after: (data) => {
      const item = data && data.data && data.data[0];
      if (item && item.url) return item.url;
      throw new Error('zm 源无可用地址');
    },
  },
  {
    tag: 'ncmapi', // NeteaseCloudMusicApi Enhanced 实例
    api: NCM_API + '/song/url/v1?id={id}&level={quality}',
    qualityMap: {
      '128k': 'standard',
      '320k': 'exhigh',
      flac: 'lossless',
      flac24bit: 'hires',
      hires: 'hires',
      atmos: 'jyeffect',
      master: 'jymaster',
    },
    headers: { 'User-Agent': UA_PC },
    after: (data) => {
      const item = data && data.data && data.data[0];
      if (item && item.url) return item.url;
      throw new Error('ncm-api 无可用地址');
    },
  },
  {
    tag: 'gdstudio', //GD音乐台
    api: [
      'https://music-api.gdstudio.org/api.php?types=url&source=netease&id={id}&br={quality}',
      'https://music-api.gdstudio.xyz/api.php?types=url&source=netease&id={id}&br={quality}',
    ],
    qualityMap: { '128k': '128', '320k': '999', flac: '740', hires: '999' },
    headers: { 'User-Agent': UA_PC },
    after: (data) => {
      const u = firstNonEmpty(data && data.url, '');
      if (u) return u;
      throw new Error('gdstudio 无可用地址（付费曲返回 size=0）');
    },
  },
  {
    tag: 'official',
    api: NET_ORIGIN + '/api/song/enhance/player/url?ids=%5B{id}%5D&br={quality}',
    qualityMap: { '128k': '128000', '320k': '320000', flac: '999000', flac24bit: '1999000', hires: '1999000' },
    headers: NETEASE_HEADERS,
    after: (data) => {
      const item = get(data, 'data.0') || (data && data.data && data.data[0]);
      if (item && item.url) return item.url;
      throw new Error('官方接口无免费地址（可能为付费/无版权歌曲）');
    },
  },
];

const urlCache = Object.create(null);
const inflight = Object.create(null);

function getCached(key) {
  const hit = urlCache[key];
  if (hit && hit.expire > Date.now()) return hit.url;
  delete urlCache[key];
  return '';
}

function setCached(key, url) {
  urlCache[key] = { url: url, expire: Date.now() + CACHE_TTL };
}

function substitute(value, id, quality) {
  if (typeof value === 'string') {
    return value.replace(/\{id\}/g, id).replace(/\{quality\}/g, quality).replace(/\{keyword\}/g, '');
  }
  if (Array.isArray(value)) return value.map((v) => substitute(v, id, quality));
  if (value && typeof value === 'object') {
    const out = {};
    for (const k in value) {
      if (Object.prototype.hasOwnProperty.call(value, k)) out[k] = substitute(value[k], id, quality);
    }
    return out;
  }
  return value;
}

function buildParams(resolver, id, quality) {
  const level = resolver.qualityMap[quality];
  if (!level) throw new Error('不支持音质 ' + quality);

  let params = {
    method: resolver.method || 'GET',
    url: substitute(resolver.api, id, level),
    headers: mergeHeaders(resolver.headers, null),
    body: undefined,
  };
  if (resolver.body) params.body = JSON.stringify(substitute(resolver.body, id, level));
  if (typeof resolver.before === 'function') params = resolver.before(params) || params;
  if (!params.url || /\{[^}]*\}/.test(params.url)) throw new Error('URL 模板未替换完整');
  return params;
}

function normalizeMediaUrl(url) {
  const s = asUrl(url);
  if (!s) return '';
  if (/^http:\/\//i.test(s) && /(^|\/\/)[^/]*music\.126\.net/i.test(s)) {
    return s.replace(/^http:/i, 'https:');
  }
  return s;
}

/*祈杰 Meting API接口处理*/
async function resolveByRedirect(params, resolver) {
  const timeout = resolver.timeout || TIMEOUT;

  let res = await request(params.url, { method: 'HEAD', headers: params.headers, timeout, follow: false });
  const loc = getHeader(res, 'location');
  if (loc) return normalizeMediaUrl(loc);
  if (res.statusCode >= 200 && res.statusCode < 300 && res.finalUrl && res.finalUrl !== params.url) {
    return normalizeMediaUrl(res.finalUrl);
  }

  res = await request(params.url, { method: 'HEAD', headers: params.headers, timeout });
  if (res.finalUrl && res.finalUrl !== params.url && asUrl(res.finalUrl)) return normalizeMediaUrl(res.finalUrl);
  const bodyUrl = asUrl(res.body);
  if (bodyUrl) return normalizeMediaUrl(bodyUrl);

  throw new Error('无跳转地址（多为付费/无版权歌曲）');
}

async function runResolverOnce(resolver, id, quality) {
  const params = buildParams(resolver, id, quality);

  if (resolver.redirect) return resolveByRedirect(params, resolver);

  const res = await request(params.url, {
    method: params.method,
    headers: params.headers,
    body: params.body,
    timeout: resolver.timeout || TIMEOUT,
  });

  if (res.statusCode >= 400) throw new Error('HTTP ' + res.statusCode);
  if (res.statusCode >= 300 && res.statusCode < 400 && asUrl(res.finalUrl)) {
    return normalizeMediaUrl(res.finalUrl);
  }

  const direct = asUrl(res.body);
  if (direct) return normalizeMediaUrl(direct);

  const data = parseJson(res.body);
  if (!data) throw new Error('返回内容无法解析');

  const parsed = typeof resolver.after === 'function' ? resolver.after(data) : data;
  const parsedUrl = asUrl(parsed);
  if (parsedUrl) return normalizeMediaUrl(parsedUrl);

  const fields = resolver.urlFields || ['url', 'data.url', 'playUrl'];
  for (let i = 0; i < fields.length; i++) {
    const u = asUrl(pick(parsed, fields[i]));
    if (u) return normalizeMediaUrl(u);
  }
  throw new Error('响应中没有可用链接');
}

async function runResolver(resolver, id, quality) {
  const apis = Array.isArray(resolver.api) ? resolver.api : [resolver.api];
  if (apis.length === 1) return runResolverOnce(resolver, id, quality);

  let lastError = null;
  for (let i = 0; i < apis.length; i++) {
    try {
      return await runResolverOnce(Object.assign({}, resolver, { api: apis[i] }), id, quality);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error('所有镜像均不可用');
}

/**依次用同一音质试遍所有解析接口**/
async function tryLevel(id, level, errors) {
  for (let i = 0; i < RESOLVERS.length; i++) {
    const resolver = RESOLVERS[i];
    if (!resolver.qualityMap[level]) continue;
    try {
      const url = await runResolver(resolver, id, level);
      if (url) return url;
    } catch (e) {
      errors.push(resolver.tag + '(' + level + '): ' + firstNonEmpty(e && e.message, e));
    }
  }
  return '';
}

async function getMediaSource(musicItem, quality) {
  const id = musicItem && musicItem.id !== undefined && musicItem.id !== null ? String(musicItem.id) : '';
  if (!id) throw new Error('缺少歌曲 id');

  const q = QUALITY_CHAIN[quality] ? quality : 'high';
  const key = id + '@' + q;

  const cached = getCached(key);
  if (cached) return { url: cached, quality: q };
  if (inflight[key]) return inflight[key];

  const task = (async () => {
    const errors = [];
    const chain = QUALITY_CHAIN[q];
    for (let i = 0; i < chain.length; i++) {
      const url = await tryLevel(id, chain[i], errors);
      if (url) {
        setCached(key, url);
        return { url: url, quality: q };
      }
    }
    throw new Error('获取播放地址失败：' + errors.slice(0, 3).join(' | '));
  })();

  inflight[key] = task;
  try {
    return await task;
  } finally {
    delete inflight[key];
  }
}


//
function pickLyricPayload(data) {
  const lrc = firstNonEmpty(get(data, 'lrc.lyric'), '');
  if (!lrc) return null;
  const trans = firstNonEmpty(get(data, 'tlyric.lyric'), '');
  return trans ? { rawLrc: lrc, translation: trans } : { rawLrc: lrc };
}

async function getLyric(musicItem) {
  const id = String(musicItem.id);

  // 1.官方歌词接口
  try {
    const data = await neteaseGet('/api/song/lyric?id=' + id + '&lv=-1&kv=-1&tv=-1');
    const payload = pickLyricPayload(data);
    if (payload) return payload;
  } catch (e) {
  }

  // 2.ncm-api接口
  try {
    const res = await request(NCM_API + '/lyric?id=' + id + '&lv=-1&tv=-1', {
      headers: { 'User-Agent': UA_PC },
      timeout: 8000,
    });
    const payload = pickLyricPayload(parseJson(res.body));
    if (payload) return payload;
  } catch (e) {
  }

  // 3.Meting接口
  try {
    const res = await request(METING_API + '?server=netease&type=lrc&id=' + id, {
      headers: { 'User-Agent': UA_PC },
      timeout: 8000,
    });
    const lrc = res.statusCode < 400 ? String(res.body || '').trim() : '';
    if (lrc && lrc.charAt(0) === '[') return { rawLrc: lrc };
  } catch (e) {
  }

  return null;
}

async function getAlbumInfo(albumItem, page) {
  const p = Math.max(1, Number(page) || 1);
  const data = await neteaseGet('/api/album/' + albumItem.id + '?ext=true');
  const album = data.album || {};
  const songs = album.songs || [];
  const start = (p - 1) * LIST_PAGE_SIZE;
  const slice = songs.slice(start, start + LIST_PAGE_SIZE);
  const musicList = slice.map(formatSong).filter(Boolean);

  const cover = toHttps(album.picUrl);
  if (cover) {
    musicList.forEach((it) => {
      if (!it.artwork) it.artwork = cover;
    });
  }

  return {
    isEnd: start + LIST_PAGE_SIZE >= songs.length,
    albumItem: {
      id: String(firstNonEmpty(album.id, albumItem.id)),
      title: firstNonEmpty(album.name, albumItem.title, ''),
      artist: firstNonEmpty(get(album, 'artist.name'), get(albumItem, 'artist'), ''),
      artwork: firstNonEmpty(cover, get(albumItem, 'artwork'), ''),
      date: formatDate(album.publishTime),
      description: firstNonEmpty(album.description, get(albumItem, 'description'), ''),
    },
    musicList: musicList,
  };
}

async function getArtistWorks(artistItem, page, type) {
  const p = Math.max(1, Number(page) || 1);
  const id = artistItem.id;

  if (type === 'album') {
    const offset = (p - 1) * ARTIST_ALBUM_SIZE;
    const data = await neteaseGet(
      '/api/artist/albums/' + id + '?limit=' + ARTIST_ALBUM_SIZE + '&offset=' + offset
    );
    const albums = data.hotAlbums || [];
    return { isEnd: !data.more, data: albums.map(formatAlbum).filter(Boolean) };
  }

  if (type === 'music') {
    if (p > 1) return { isEnd: true, data: [] };
    const data = await neteaseGet('/api/artist/' + id);
    const hot = data.hotSongs || [];
    const items = hot.map(formatSong).filter(Boolean);
    const avatar = toHttps(firstNonEmpty(get(data, 'artist.picUrl'), ''));
    if (avatar) items.forEach((it) => (it.artwork = it.artwork || avatar));
    return { isEnd: true, data: items };
  }

  return { isEnd: true, data: [] };
}

const sheetCache = Object.create(null);

async function fetchPlaylist(id) {
  const key = String(id);
  const hit = sheetCache[key];
  if (hit && hit.expire > Date.now()) return hit.data;
  const data = await neteaseGet('/api/v6/playlist/detail?id=' + key + '&n=1000&s=0');
  const playlist = data.playlist || {};
  sheetCache[key] = { data: playlist, expire: 10 * 60 * 1000 };
  return playlist;
}

async function getMusicSheetInfo(sheetItem, page) {
  const p = Math.max(1, Number(page) || 1);
  const playlist = await fetchPlaylist(sheetItem.id);
  const tracks = playlist.tracks || [];
  const start = (p - 1) * LIST_PAGE_SIZE;
  const musicList = tracks.slice(start, start + LIST_PAGE_SIZE).map(formatSong).filter(Boolean);

  return {
    isEnd: start + LIST_PAGE_SIZE >= tracks.length,
    musicList: musicList,
    title: firstNonEmpty(playlist.name, get(sheetItem, 'title'), ''),
    coverImg: toHttps(firstNonEmpty(playlist.coverImgUrl, get(sheetItem, 'coverImg'), '')),
    description: firstNonEmpty(playlist.description, get(sheetItem, 'description'), ''),
  };
}

async function getTopLists() {
  const data = await neteaseGet('/api/toplist');
  const list = data.list || [];
  const items = list
    .map((it) =>
      formatSheet({
        id: it.id,
        name: it.name,
        coverImgUrl: firstNonEmpty(it.coverImgUrl, it.coverImageUrl, ''),
        description: firstNonEmpty(it.updateFrequency, ''),
      })
    )
    .filter(Boolean);
  return [{ title: '网易云音乐榜单', data: items }];
}

async function getTopListDetail(topListItem, page) {
  const p = Math.max(1, Number(page) || 1);
  const playlist = await fetchPlaylist(topListItem.id);
  const tracks = playlist.tracks || [];
  const start = (p - 1) * LIST_PAGE_SIZE;
  return {
    isEnd: start + LIST_PAGE_SIZE >= tracks.length,
    musicList: tracks.slice(start, start + LIST_PAGE_SIZE).map(formatSong).filter(Boolean),
    id: String(topListItem.id),
    title: firstNonEmpty(playlist.name, get(topListItem, 'title'), ''),
    coverImg: toHttps(firstNonEmpty(get(playlist, 'coverImgUrl'), '')),
    description: firstNonEmpty(playlist.description, ''),
  };
}


const COMMENT_LIMIT = 20;
let commentOrder = COMMENT_ORDER === 'latest' ? 'latest' : 'hot';

function setCommentOrder(order) {
  const v = normalizeOrder(order);
  if (v) commentOrder = v;
  return commentOrder;
}

function getUserVariables() {
  try {
    const e =
      typeof env !== 'undefined' && env
        ? env
        : typeof globalThis !== 'undefined' && globalThis && globalThis.env
        ? globalThis.env
        : null;
    if (e && typeof e.getUserVariables === 'function') return e.getUserVariables() || {};
  } catch (err) {
  }
  return {};
}

function normalizeOrder(value) {
  const v = String(value || '').trim().toLowerCase();
  if (!v) return '';
  if (v === 'latest' || v === 'new' || v === 'time' || v === '最新' || v === '最新评论') return 'latest';
  if (v === 'hot' || v === 'like' || v === 'likes' || v === '热门' || v === '热门评论') return 'hot';
  return '';
}

function pickCommentOrder(order) {
  const direct = normalizeOrder(order);
  if (direct) return direct;

  const vars = getUserVariables();
  const fromApp = normalizeOrder(vars.commentOrder || vars.comment_order);
  if (fromApp) return fromApp;

  return commentOrder;
}

async function fetchHotCommentPage(threadId, page) {
  const offset = (page - 1) * COMMENT_LIMIT;
  const path =
    '/api/v1/resource/hotcomments/' + threadId + '?limit=' + COMMENT_LIMIT + '&offset=' + offset;
  try {
    return await neteaseGet(path);
  } catch (e) {
    const scope = parseThreadId(threadId);
    const res = await request(
      NCM_API + '/comment/hot?id=' + scope.id + '&type=' + scope.floorType + '&limit=' + COMMENT_LIMIT + '&offset=' + offset,
      { headers: { 'User-Agent': UA_PC }, timeout: 10000 }
    );
    const data = parseJson(res.body);
    if (!data || (data.code && data.code !== 200)) throw new Error('热门评论接口不可用');
    return data;
  }
}

const COMMENT_THREAD = {
  music: 'R_SO_4_',
  song: 'R_SO_4_',
  album: 'R_AL_3_',
  mv: 'R_MV_5_',
  sheet: 'A_PL_0_',
  playlist: 'A_PL_0_',
};

const FLOOR_TYPE = {
  R_SO_4_: 0,
  R_MV_5_: 1,
  A_PL_0_: 2,
  R_AL_3_: 3,
};

const NCM_COMMENT_PATH = {
  R_SO_4_: 'music',
  R_AL_3_: 'album',
  R_MV_5_: 'mv',
  A_PL_0_: 'playlist',
};

function formatComment(item) {
  if (!item) return null;
  const user = item.user || {};
  const c = {
    id: String(firstNonEmpty(item.commentId, item.id, '')),
    nickName: firstNonEmpty(user.nickname, '匿名用户'),
    avatar: toHttps(firstNonEmpty(user.avatarUrl, '')),
    comment: firstNonEmpty(item.content, ''),
    like: Number(firstNonEmpty(item.likedCount, 0)) || 0,
    createAt: Number(firstNonEmpty(item.time, 0)) || 0,
  };

  const loc = firstNonEmpty(get(item, 'ipLocation.location'), '');
  if (loc) c.location = loc;

  const replies = (item.beReplied || [])
    .map((r) => {
      const ru = r.user || {};
      const one = {
        id: String(firstNonEmpty(r.beRepliedCommentId, '')),
        nickName: firstNonEmpty(ru.nickname, '匿名用户'),
        avatar: toHttps(firstNonEmpty(ru.avatarUrl, '')),
        comment: firstNonEmpty(r.content, ''),
        like: 0,
        createAt: 0,
      };
      const rloc = firstNonEmpty(get(ru, 'locationInfo.title'), '');
      if (rloc) one.location = rloc;
      return one;
    })
    .filter(Boolean);
  if (replies.length) c.replies = replies;

  return c;
}

function commentThreadId(id, type) {
  const prefix = COMMENT_THREAD[type] || COMMENT_THREAD.music;
  return prefix + String(id);
}

function parseThreadId(threadId) {
  const keys = Object.keys(NCM_COMMENT_PATH);
  for (let i = 0; i < keys.length; i++) {
    if (threadId.indexOf(keys[i]) === 0) {
      return {
        prefix: keys[i],
        kind: NCM_COMMENT_PATH[keys[i]],
        id: threadId.slice(keys[i].length),
        floorType: FLOOR_TYPE[keys[i]],
      };
    }
  }
  return { prefix: COMMENT_THREAD.music, kind: 'music', id: threadId, floorType: 0 };
}

async function ncmComments(threadId, page) {
  const scope = parseThreadId(threadId);
  const offset = (page - 1) * COMMENT_LIMIT;
  const res = await request(
    NCM_API +
      '/comment/' +
      scope.kind +
      '?id=' +
      scope.id +
      '&limit=' +
      COMMENT_LIMIT +
      '&offset=' +
      offset,
    { headers: { 'User-Agent': UA_PC }, timeout: 10000 }
  );
  const data = parseJson(res.body);
  if (!data || (data.code && data.code !== 200)) throw new Error('ncm-api 评论接口不可用');
  return data;
}

async function fetchCommentPage(threadId, page) {
  const offset = (page - 1) * COMMENT_LIMIT;
  const simplePath =
    '/api/v1/resource/comments/' + threadId + '?limit=' + COMMENT_LIMIT + '&offset=' + offset;
  const fullPath = simplePath + (page === 1 ? '&total=true&hot=true' : '&total=false');

  try {
    return await neteaseGet(fullPath);
  } catch (e) {
    try {
      return await neteaseGet(simplePath);
    } catch (e2) {
      return await ncmComments(threadId, page);
    }
  }
}

async function getMusicComments(musicItem, page, type, order) {
  const id = musicItem && musicItem.id !== undefined && musicItem.id !== null ? String(musicItem.id) : '';
  if (!id) throw new Error('缺少评论对象 id');

  const p = Math.max(1, Number(page) || 1);
  const useOrder = pickCommentOrder(order);
  const threadId = commentThreadId(id, type || (musicItem && musicItem.type) || 'music');

  const raw =
    useOrder === 'hot' ? await fetchHotCommentPage(threadId, p) : await fetchCommentPage(threadId, p);

  const list = (useOrder === 'hot' ? raw.hotComments || raw.comments : raw.comments || [])
    .map(formatComment)
    .filter(Boolean);
  const total = Number(firstNonEmpty(raw.total, (p - 1) * COMMENT_LIMIT + list.length)) || 0;

  return {
    isEnd:
      raw.more === false ||
      list.length < COMMENT_LIMIT ||
      (p - 1) * COMMENT_LIMIT + list.length >= total,
    data: list,
    order: useOrder,
    total: total,
  };
}

async function getHotComments(musicItem, type) {
  return getMusicComments(musicItem, 1, type, 'hot');
}

async function getCommentReplies(musicItem, commentId, page, type) {
  const id = musicItem && musicItem.id !== undefined && musicItem.id !== null ? String(musicItem.id) : '';
  if (!id || !commentId) throw new Error('缺少歌曲 id 或评论 id');

  const p = Math.max(1, Number(page) || 1);
  const threadId = commentThreadId(id, type || (musicItem && musicItem.type) || 'music');
  const scope = parseThreadId(threadId);

  const res = await request(
    NCM_API +
      '/comment/floor?parentCommentId=' +
      commentId +
      '&id=' +
      scope.id +
      '&type=' +
      scope.floorType +
      '&limit=40&offset=0',
    { headers: { 'User-Agent': UA_PC }, timeout: 10000 }
  );
  const data = parseJson(res.body);
  if (!data || (data.code && data.code !== 200)) throw new Error('楼中楼接口不可用');

  const payload = data.data || {};
  const all = (payload.comments || []).map(formatComment).filter(Boolean);
  const total = Number(payload.totalCount || all.length) || 0;
  const from = (p - 1) * COMMENT_LIMIT;
  const list = all.slice(from, from + COMMENT_LIMIT);

  return {
    isEnd: from + list.length >= Math.min(total, all.length) || list.length < COMMENT_LIMIT,
    data: list,
    total: total,
  };
}


function extractId(urlLike) {
  const str = String(urlLike || '').trim();
  let m = str.match(/[?&#]id=(\d+)/);
  if (m) return m[1];
  m = str.match(/\/(\d{4,})(?:[?&#/]|$)/);
  if (m) return m[1];
  m = str.match(/^(\d+)$/);
  if (m) return m[1];
  return '';
}

async function getSongByIds(ids) {
  const data = await neteasePost('/api/song/detail', 'ids=' + encodeURIComponent('[' + ids.join(',') + ']'));
  const songs = data.songs || [];
  const list = songs.map(formatSong).filter(Boolean);
  await fillSongArtwork(list);
  return list;
}

async function importMusicItem(urlLike) {
  const id = extractId(urlLike);
  if (!id) return null;
  const list = await getSongByIds([id]);
  return list[0] || null;
}

async function importMusicSheet(urlLike) {
  let id = extractId(urlLike);
  if (!id) {
    try {
      const res = await request(String(urlLike), { headers: { 'User-Agent': UA_PC }, timeout: 8000 });
      id = extractId(res.finalUrl || '');
    } catch (e) {
      id = '';
    }
  }
  if (!id) return null;
  const playlist = await fetchPlaylist(id);
  const tracks = playlist.tracks || [];
  const list = tracks.map(formatSong).filter(Boolean);
  await fillSongArtwork(list);
  return list.length ? list : null;
}

module.exports = {
  platform: PLATFORM,
  version: '1.0.1',
  author: 'By.鲸落声屿',
  primaryKey: ['id'],
  cacheControl: 'no-cache',
  defaultSearchType: 'music',
  supportedSearchType: ['music', 'album', 'artist', 'sheet'],
  description:
    '网易云音乐 MusicFree 插件\n\n' +
    '现在Musicfree的作者猫头猫已经复活，并更新到了1.0+版本，但网易云的音源却一个个的失效(ikun、Huibq、元力均已无法解析)。于是，经过200+天的制作和优化，本音源如愿诞生。如果这个音源对你有些帮助，请给我个免费的关注吧。\n\n' +
    '本音源仅供交流学习使用，请支持正版，不然杰伦买不起奶茶了[狗头]\n\n' +
    '作者B站:https://space.bilibili.com/3546713002346791\n\n' +
    '特别鸣谢：\n' +
    '「𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ JS」\n' +
    '「GD Studio」\n' +
    '「星海音乐」\n\n' +
    'By.鲸落声屿\n',

  userVariables: [
    {
      key: 'commentOrder',
      name: '评论排序：hot 热门 / latest 最新',
      hint: '填 hot 看热门评论，填 latest 按时间倒序，留空默认热门',
    },
  ],
  search,
  getMediaSource,
  getLyric,
  getAlbumInfo,
  getArtistWorks,
  getMusicSheetInfo,
  getSheetInfo: getMusicSheetInfo,
  getTopLists,
  getTopListDetail,
  getMusicComments,
  getComments: getMusicComments,
  getHotComments,
  getCommentReplies,
  setCommentOrder,
  importMusicItem,
  importMusicSheet,
};
/*发布时间:2026-12-22*/
