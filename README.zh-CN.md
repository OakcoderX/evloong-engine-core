# 电龙赛车引擎核心

[English](README.md) · [在线试玩](https://evloong.crdc95k4nj.chatgpt.site/?lang=en) · [Astra Games 作品页](https://astra-games.ycombinator.com/g/ev-loong-electric-racing-ji)

这是电龙赛车 EV-LOONG 的**引擎核心预览**，不是完整游戏，也不是可独立发行的整套引擎。保留真实游戏中的四轮悬挂、基于曲率和坡度预判刹车、积水分布、轮胎痕迹，以及部分 Three.js r187 渲染特效。不包含品牌车辆、真实赛道、图像、音乐、录音、私有数据和网站后台。

## 试玩和参与测试

**电龙赛车**是可以直接玩的网页游戏；**电龙赛车引擎核心**是从游戏中拆出的 MIT 开源模块；**Astra Games** 是同一款游戏在 YC 的作品页。SoloPup 是开发者，[SoloPup Memory](https://github.com/OakcoderX/solopup-memory) 是另一个独立项目，不是赛车或引擎的依赖。

- **玩家：** [打开网页版游戏](https://evloong.crdc95k4nj.chatgpt.site/)。玩得开心的话，欢迎去 [Astra Games 作品页](https://astra-games.ycombinator.com/g/ev-loong-electric-racing-ji) 点个赞。也欢迎[聊聊第一次试玩的感受](https://github.com/OakcoderX/evloong-engine-core/issues/2)。
- **开发者：** [下载引擎核心预览](https://github.com/OakcoderX/evloong-engine-core/releases/tag/v0.1.0-preview.1)，[参加弯前刹车小样测试](https://github.com/OakcoderX/evloong-engine-core/issues/1)，不用 WebGL，也不用真实赛道数据。

### SoloPup 的两款独立赛车游戏

| 游戏 | 原始试玩入口 | 作者作品页与反馈 |
| --- | --- | --- |
| **电龙赛车**：七条赛道、赛事演播、拍照模式 | [试玩公路版](https://evloong.crdc95k4nj.chatgpt.site/?lang=en) | [Astra Games 与开发记录](https://astra-games.ycombinator.com/g/ev-loong-electric-racing-ji) · [首次试玩反馈](https://github.com/OakcoderX/evloong-engine-core/issues/2) |
| **电龙·东川越野**：云南红土丘陵 6.89 公里路线、涉水与天气变化 | [试玩东川版](https://evloong-dongchuan.crdc95k4nj.chatgpt.site/?lang=en) | [Astra Games](https://astra-games.ycombinator.com/g/ev-loong-dongchuan-off-road-xy) · [首次试玩反馈](https://github.com/OakcoderX/evloong-engine-core/issues/5) |

两款游戏均由人主导、通过 GPT-6.3 Astra/Codex 多轮开发迭代完成，不是一次提示词生成。[Awesome GPT-6.3 Astra 赛车分类](https://github.com/coolbat/awesome-gpt-6-3-astra#racing-terrain-and-strategy) 已收录两款作品，这是社区目录链接，不是独立性能或兼容认证。本仓库介绍的是原版场地赛车的部分组件，不是东川越野的源码。

[工程小样：AI 为什么在进弯前就刹车](docs/engine-showcase.md)。

运行 `npm test` 检查核心算法。用 Python 3 运行 `python3 -m http.server 8080 --bind 127.0.0.1`，打开 [刹车预判小样](http://127.0.0.1:8080/examples/)，改变弯道曲率，可以看到赛车在入弯前就降速。这个示例不需要 WebGL。[试玩正式游戏](https://evloong.crdc95k4nj.chatgpt.site/?lang=en)需 WebGL。

源自游戏构建 `1218-e2-rc71`。完整驾驶循环、碰撞、AI 控制器与赛道渲染仍依赖原游戏。本包未验证 GPU 编译与手机性能。Three.js 的原始 MIT 许可保留在 `vendor/three/LICENSE`；本仓库的自研引擎代码与文档按 [MIT 许可](LICENSE) 开放，不包括独立站点内的游戏素材、品牌或作品页内容。
