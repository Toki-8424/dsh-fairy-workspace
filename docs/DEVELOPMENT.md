# 维护与验收

从源码仓库根目录操作。运行时只用 Node 内置模块和 DSH 提供的客户端服务。构建使用 Node 22，首次构建前用 npm 安装指定版本的 esbuild。发行包已包含构建产物。

```sh
npm install --ignore-scripts
npm run build
npm test
python3 tests/browser-test.py
python3 tests/standby-test.py
python3 tests/records-test.py
python3 tests/stars-test.py
python3 tests/palette-test.py
python3 tests/companion-test.py
python3 tests/tabs-test.py /path/to/node_modules
python3 tests/client.py /path/to/node_modules
python3 tests/performance.py
npm pack --ignore-scripts
```

浏览器测试需要 Chrome 或 Chromium。React 集成测试另需在独立临时目录安装 `react@18.3.1` 和 `react-dom@18.3.1`，执行 `python3 tests/client.py /path/to/node_modules`。模拟 DSH 的插槽和本地接口，覆盖无媒体开场、保存称呼、恢复、关闭额度、双主题和卸载。语音测试使用模拟服务，不代表某个第三方声库可正常合成。

## 维护入口

- `index.js` 注册宿主路由，`lib` 内分开处理媒体、额度与语音。`src/start.js` 和 `src/end.js` 包围宿主的模块工厂。`tools/build.mjs` 负责模块顺序，并把样式嵌入 `client.js`。只修改源码并重新构建，仓库保留构建产物供直接安装。
- `src/identity.js`、`settings.js` 和 `palette.js` 管理名称、偏好和开场。`model.js`、`tabs.js`、`finder.js` 与 `bridge.js` 对接工作区。`network.js` 管理图形生命周期，`fit.js` 负责排布。`stream.js` 和 `stars.js` 绘制装饰，`records.js` 处理工具记录。
- 升级 DSH 后先检查宿主插槽、工作区和输入框选择器，复测窄窗口、两个皮肤、无额度、动画减弱、后台和卸载。不要在单元测试中使用真实用户数据。

## 绘制开销

用 `python3 tests/performance.py --baseline /path/to/previous` 可比较旧工作区或上一版源码。Chrome 无头模式、像素比 2、387 × 725 CSS 像素任务区域，按画布宽 × 高 × 4 估算像素缓冲字节数。

| 状态 | 上一版定制主题 | 1.0.0 |
| --- | ---: | ---: |
| 初始化 | 4,458,016 | 0 |
| 活跃绘制 | 22,054,816 | 10,499,872 |
| 模拟页面隐藏 | 22,054,816 | 0 |
| 待机 | 22,054,816 | 0 |

本场景活跃画布按逻辑尺寸估算减少 52.4%。在 120 条记录、30 次文本更新场景中，受测选择器匹配从 3630 次降到 0。数据不包含浏览器其他内存、显存、JS 堆、进程常驻内存或语音引擎，不能推算整机降幅。
