# 🎵 网易云音乐音源 (Netease Music Source)

<p align="center"> <img src="https://img.shields.io/badge/version-1.1.0-brightgreen" alt="version"> <img src="https://img.shields.io/badge/license-none-lightgrey" alt="license"> <img src="https://img.shields.io/badge/platform-MusicFree-orange" alt="platform"> <img src="https://img.shields.io/github/stars/duoduo61/netease-music-source?style=social" alt="stars"> </p>

**网易云音乐音源** 是专为 **MusicFree** 打造的免费网抑云音源插件，历时200+天完成开发，已完成搜索、歌单、专辑、歌手、榜单、歌词、评论与播放地址解析功能。

> - 作者 B 站：[space.bilibili.com/3546713002346791](https://space.bilibili.com/3546713002346791)

> - 作者主页：https://duoduo61.de5.net/

## 📦 音质支持

| MusicFree 音质 | 实际尝试顺序       | 说明                   |
| -------------- | ------------------ | ---------------------- |
| `low`          | 128k               | 标准音质               |
| `standard`     | 128k               | 标准音质               |
| `high`         | 320k → 128k        | 高音质拿不到时自动降档 |
| `super`        | flac → 320k → 128k | 无损优先，逐档回退     |

## ⚡ 播放地址解析

| # | tag | 后端 | 覆盖音质 |
| --- | --- | --- | --- |
| 1 | `nianxinxz` | 念心 | 128k / 320k / flac / hires / 全景声 / 母带 |
| 2 | `kxwa` | 星海音源 | 128k / 320k / flac / hires |
| 3 | `iosxt` | iosxt | 128k / 320k / flac / hires |
| 4 | `baiji` | 白姬 | 128k / 320k / flac |
| 5 | `puduoduo` | puduoduo | 128k / 320k / flac / hires |
| 6 | `byfuns` | byfuns | 128k / 320k / flac / hires |
| 7 | `qjqq` | 千江 | 128k / 320k / flac / hires |
| 8 | `meting` | 祈杰 Meting | 128k / 320k / flac / hires |
| 9 | `wwoyun` | NeteaseCloudMusicApi | 128k / 320k / flac / hires |
| 10 | `ncmapi` | NeteaseCloudMusicApi Enhanced | 128k / 320k / flac / hires / 全景声 / 母带 |
| 11 | `gdstudio` | GD 音乐台 | 128k / 320k / flac |
| 12 | `official` | 网易云官方接口 | 128k / 320k / flac / hires |


## 📌 仓库与在线导入

**仓库地址**：https://github.com/duoduo61/netease-music-source

**在线导入地址**：https://gh-proxy.org/raw.githubusercontent.com/duoduo61/netease-music-source/refs/heads/main/latest.js

## 🔧 安装与使用



### 💬 评论区排序（可选）

插件内置一个用户变量，可在 MusicFree 的插件设置里填写：

| 变量名         | 取值             | 说明                               |
| -------------- | ---------------- | ---------------------------------- |
| `commentOrder` | `hot` / `latest` | 热门评论 / 最新评论，留空默认 热门 |

## 📄 插件接口一览

| 字段 / 方法 | 说明 |
| --- | --- |
| `platform` | `网易云音乐` |
| `version` | `1.1.0` |
| `primaryKey` | `['id']` |
| `cacheControl` | `no-cache` |
| `defaultSearchType` | `music` |
| `supportedSearchType` | `music` / `album` / `artist` / `sheet` |
| `search` | 搜索（四类分页；官方云搜索与普通搜索互为兜底） |
| `getMusicInfo` | 按 id 反查单曲信息 |
| `getMediaSource` | 播放地址（12 后端 + 逐档回退 + 缓存） |
| `getLyric` | 歌词 + 翻译 |
| `getAlbumInfo` | 专辑详情与曲目 |
| `getArtistWorks` | 歌手作品（`music` / `album`） |
| `getMusicSheetInfo` / `getSheetInfo` | 歌单详情 |
| `getTopLists` / `getTopListDetail` | 榜单列表与详情（含「推荐新歌」） |
| `getRecommendSheetTags` / `getRecommendSheetsByTag` | 推荐歌单分类与列表（热门歌单） |
| `getRecommendPlaylistTags` / `getRecommendPlaylistsByTag` | 同上，新版 MusicFree 的方法名别名 |
| `getMusicComments` / `getComments` | 评论（热门 / 最新） |
| `getHotComments` | 热门评论快捷入口 |
| `getCommentReplies` | 楼中楼回复 |
| `setCommentOrder` | 运行时切换评论排序 |
| `importMusicItem` / `importMusicSheet` | 从链接导入单曲 / 歌单 |

## 📈 更新日志

### v1.1.0（2027-01-01）
- 祝大家元旦快乐ヾ(≧▽≦*)o
- 新增iosxt/白姬/puduoduo/byfuns/千江五个解析接口
- 新增热门歌单与推荐新歌
- 移除失效的白子接口
  
### v1.0.1（2026-12-27）
- 修复评论区bug
- 添加使用说明
  
### v1.0.0（2026-12-20）
- 首发版本

## 🔒 免责声明

- 本音源仅涉及音乐检索与播放地址解析，**不收集、不上传任何个人信息**，无需登录、无需 Cookie。

- 所有音频内容版权归 **网易云音乐** 及各版权方所有，本项目仅供技术交流与学习，请勿用于商业用途。

- 因使用本插件产生的任何后果由使用者自行承担；请支持正版音乐。

## 🙏 特别鸣谢

- 「𝖧౿ᥣᥣ𝗈 Ԝ𝗈𝗋ᥣᑯ JS」

- 「GD Studio」— 提供公共音乐 API

- 「星海音乐」— 提供解析接口

- MusicFree 作者猫头猫

- 其他所有音源维护者
