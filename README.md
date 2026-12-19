# 🎵 网易云音乐音源 (Netease Music Source)

<p align="center"> <img src="https://img.shields.io/badge/version-1.0.0-brightgreen" alt="version"> <img src="https://img.shields.io/badge/license-none-lightgrey" alt="license"> <img src="https://img.shields.io/badge/platform-MusicFree-orange" alt="platform"> <img src="https://img.shields.io/github/stars/duoduo61/wy-musicfree-js?style=social" alt="stars"> </p>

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

| #    | tag         | 后端                          | 覆盖音质                                   |
| ---- | ----------- | ----------------------------- | ------------------------------------------ |
| 1    | `nianxinxz` | 念心                          | 128k / 320k / flac / hires / 全景声 / 母带 |
| 2    | `baimusic`  | 白子                          | 128k / 320k / flac / hires                 |
| 3    | `kxwa`      | 星海音源                      | 128k / 320k / flac / hires                 |
| 4    | `meting`    | 祈杰 Meting API               | 128k / 320k / flac / hires                 |
| 5    | `wwoyun`    | NeteaseCloudMusicApi          | 128k / 320k / flac / hires                 |
| 6    | `ncmapi`    | NeteaseCloudMusicApi Enhanced | 128k / 320k / flac / hires / 全景声 / 母带 |
| 7    | `gdstudio`  | GD 音乐台                     | 128k / 320k / flac                         |
| 8    | `official`  | 网易云官方接口                | 128k / 320k / flac / hires                 |

> 注：以上后端均为第三方公益/公共接口，可用性随时可能变化。插件已做「解析失败即换下一个」，但无法保证长期稳定；如遇大面积失效，通常需要等待上游恢复或替换后端。

## 📌 仓库与在线导入

**仓库地址**：https://github.com/duoduo61/netease-music-source

**在线导入地址**：https://raw.githubusercontent.com/duoduo61/netease-music-source/refs/heads/main/%E7%BD%91%E6%98%93%E4%BA%91%E9%9F%B3%E4%B9%90-1.0.0.js

## 🔧 安装与使用



### 💬 评论区排序（可选）

插件内置一个用户变量，可在 MusicFree 的插件设置里填写：

| 变量名         | 取值             | 说明                               |
| -------------- | ---------------- | ---------------------------------- |
| `commentOrder` | `hot` / `latest` | 热门评论 / 最新评论，留空默认 热门 |

## 📄 插件接口一览

| 字段 / 方法                            | 说明                                   |
| -------------------------------------- | -------------------------------------- |
| `platform`                             | `网易云音乐`                           |
| `version`                              | `1.0.0`                                |
| `primaryKey`                           | `['id']`                               |
| `cacheControl`                         | `no-cache`                             |
| `defaultSearchType`                    | `music`                                |
| `supportedSearchType`                  | `music` / `album` / `artist` / `sheet` |
| `search`                               | 搜索（四种类型分页）                   |
| `getMediaSource`                       | 播放地址（8 后端 + 逐档回退 + 缓存）   |
| `getLyric`                             | 歌词 + 翻译                            |
| `getAlbumInfo`                         | 专辑详情与曲目                         |
| `getArtistWorks`                       | 歌手作品（`music` / `album`）          |
| `getMusicSheetInfo` / `getSheetInfo`   | 歌单详情                               |
| `getTopLists` / `getTopListDetail`     | 榜单列表与详情                         |
| `getMusicComments` / `getComments`     | 评论（热门 / 最新）                    |
| `getHotComments`                       | 热门评论快捷入口                       |
| `getCommentReplies`                    | 楼中楼回复                             |
| `setCommentOrder`                      | 运行时切换评论排序                     |
| `importMusicItem` / `importMusicSheet` | 从链接导入单曲 / 歌单                  |

## 📈 更新日志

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

- MusicFree 作者猫头猫及所有音源维护者
