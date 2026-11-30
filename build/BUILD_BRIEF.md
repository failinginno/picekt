# 零号金库
buildStage: whitebox
buildPath: custom
targetFinish: 可运行、可保存进度的机制原型，继承上一版拆包动画。
experienceProfile: system-led
targetPlatform/targetRuntime: 桌面和移动网页 / 现代浏览器
testedRuntime: Codex in-app Chromium，Windows
engine: buildless HTML/CSS/JavaScript + Canvas/Web Audio
runtimeVersion: Node v24.18.0
packageManager: none
install/build: NONE；部署目录 dist
start: node server.cjs（127.0.0.1:4174）
modelCheck: node tests/engine.test.cjs
verify: NOT_APPLICABLE（机制白盒；另行浏览器验证实际输入与结果）

状态、动作、数值、设计结果见 design/GAME_DESIGN.md。引擎是状态唯一提交者，页面只渲染结果；UI动画不参与游戏随机数。固定种子、版本化快照；待结算结果防重复扣费和重复领取。

最大风险：抽卡与充能闭环的资源可达性；引擎测试与真实浏览器路径分别验证因果与交互。手机布局仅作浏览器尺寸检查，不证明真机性能。无服务端、抗篡改、代币、支付、链上随机数、真实资金金库。原创SVG遗物替代参考角色素材；拆包表现沿用参考实现。

PRISMVIA revision: UI locales en(default)/zh/ja/ko; imagegen original atlas and Wonderheart in dist/assets; light CSS in dist/prism.css. Numerical rules unchanged. Additional modelCheck: node tests/i18n.test.cjs and node tests/storage.test.cjs. Proposed token ticker PVIA, no issuance or Flap integration.
