# 电龙赛车引擎核心

[English](README.md) · [在线试玩](https://evloong.crdc95k4nj.chatgpt.site/?lang=en) · [Astra Games 作品页](https://astra-games.ycombinator.com/g/ev-loong-electric-racing-ji)

这是电龙赛车 EV-LOONG 的**引擎核心预览**，不是完整游戏，也不是可独立发行的整套引擎。保留真实游戏中的四轮悬挂、基于曲率和坡度预判刹车、积水分布、轮胎痕迹，以及部分 Three.js r187 渲染特效。不包含品牌车辆、真实赛道、图像、音乐、录音、私有数据和网站后台。

运行 `npm test` 检查核心算法。用 Python 3 运行 `python3 -m http.server 8080 --bind 127.0.0.1`，打开 [刹车预判小样](http://127.0.0.1:8080/examples/)，改变弯道曲率，可以看到赛车在入弯前就降速。这个示例不需要 WebGL。[试玩正式游戏](https://evloong.crdc95k4nj.chatgpt.site/?lang=en)需 WebGL。

源自游戏构建 `1218-e2-rc71`。完整驾驶循环、碰撞、AI 控制器与赛道渲染仍依赖原游戏。本包未验证 GPU 编译与手机性能。Three.js 的原始 MIT 许可保留在 `vendor/three/LICENSE`；本仓库的自研引擎代码与文档按 [MIT 许可](LICENSE) 开放，不包括独立站点内的游戏素材、品牌或作品页内容。
