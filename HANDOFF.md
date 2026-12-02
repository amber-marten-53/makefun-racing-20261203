# BRINE//VECTOR — 本地构建交接

## 交付定位与边界

- 比赛：`best-racing-game-20261202-2000`，比赛页：<https://make.fun/bounty/best-racing-game-20261202-2000>。
- 项目：`/data/work/makefun-20261203/best-racing-game-20261202-2000`。
- 已冻结、双跑及首次官方 check 通过的游戏源码 commit：`443fdd6cf92c3ce2e31b0ca6a5a820d9898c42f5`。
- **最终交接提交定位：`refs/tags/brine-vector-final^{commit}`。** 该 tag 将指向包含本文的最终本地提交；交接回复和同级 `best-racing-game-20261202-2000-delivery/final-commit.txt` 记录其完整 SHA。读取方式：`git rev-parse 'refs/tags/brine-vector-final^{commit}'`。完整提交号不嵌入自身，以避免自引用。
- 最终提交与上述游戏源码提交之间只增加交接文档，不改游戏、截图或构建入口。最终 commit 的官方检查原始结果在同级 delivery 目录的 `check.final.json`，以其中 `commit`、`ok`、`failed` 和逐项结果为准。
- 保留原始历史：anchor `3a60ea06dd6b8432f10e5883dad156ae14e7420c`；MIT LICENSE `97bed5ce3bcbe597764c2da7afea4066a5f2b553`。
- 本机仅做构建、本地提交、验证用 transcript bundle 和 check；没有创建 GitHub 仓库、没有 push、没有 submit、没有付款或充值。云端继续负责最终 bundle/check/verify/submit-gate/submit。

## 游戏与运行

BRINE//VECTOR 是原创盐湖夜赛：六辆赛车、三圈比赛、三种操控取向的车辆、两条原创赛道。包含漂移蓄能、Vector Boost、车辆碰撞、离道减速、救援、圈速、排名、暂停、合成音效和冲线结算。绘图、命名和声音均由本会话实现，没有第三方游戏引擎、外部资源或商业游戏素材。

- 直接离线打开 `game/index.html`，无需服务器和构建工具。
- 可选本地服务：Node.js ≥22.18 下执行 `node serve.ts`，访问 `http://127.0.0.1:8080/`。
- WASD/方向键驾驶；Space 漂移；Shift Boost；R 救援；P 暂停；M 声音；V 视角；Enter 起步/确认。鼠标在赛道区域转向，左键油门，右键刹车；车库和比赛控制按钮可点击。
- 官方入口：根目录 `main.ts`，Node 22 标准库，复制 `game/`、`screenshots/` 并调用原样 vendored `buildDossier` 生成 `dossier.json`。默认写 `/output`，本地以 `MAKEFUN_OUTPUT_DIR` 指定新的仓库外目录。
- README 已包含标题、玩法、比赛链接、完整键鼠操作、运行命令及三枚均链接到 bounty 页的规范徽章；`shots.json` 使用 starter 的 name/query 结构，列出本作四个截图场景。

## kit 契约核对

| 项目 | kit 要求 | 当前交付/证据 |
| --- | --- | --- |
| 运行环境 | 无网络，新容器，只读 `/bot`、可写 `/output`；1 CPU、1024 MB、64 processes、10 秒 | 入口只读源码并写指定输出；本地两跑约 102/75 ms。未在本机复现官方资源隔离容器，服务端仍须正式运行 |
| 入口与依赖 | 根目录 `main.ts`，Node 22，标准库，不安装依赖 | 满足；本机 Node `v22.23.3`，无 package install |
| game 文件 | 普通文件/目录，无符号链接；合计 ≤993 项、≤48 MiB，路径 ≤1000 UTF-8 字节；index ≤1 MiB | 7 个普通文件、49,536 字节，无子目录，全部在限制内 |
| 离线引用 | 页面与可达脚本的引用只能是 game 内文件或 data URI | 经典脚本及本地 CSS；Chromium file:// 验证无远程请求；最终 sealed AST references gate 由服务器执行 |
| 截图 | 3–4 张真实浏览器 PNG/JPEG；合规文件名；单张 ≤262,144 字节；最长边 ≤1280、最短边 ≥480 | 4 张 JPEG，均 1280×800，最大 125,791 字节；首个按名称排序为封面 |
| dossier | 必须由 kit 的 buildDossier 生成，逐字节一致，≤1.5 MiB | `makefun/dossier/v1`，633,866 字节；重新调用原库逐字节复核通过 |
| dossier 文本 | text_max_bytes 163840；最多四图；game caps 同上 | main.ts 传入原样 caps：163840 / 4 / 262144 / 993 / 50331648 / 1000 |
| 总输出 | ≤1000 项、≤64 MiB；同一构建两跑相同 | 12 个文件及 2 个目录；两跑所有文件 Buffer 比较完全一致 |
| 许可 | OSI-approved license | 原 MIT LICENSE 保留，官方 check 通过 |
| transcript | 真实会话、开赛后、至少 5 回合、authored ≥30%、unwritten ≤40%、main.ts 有原创行 | 首次官方 check 全部通过，详见下表；内部 authored ≥40% 目标亦满足 |

`shots.json` 是截图复现说明，不属于程序输出的必需目录；输出仍严格只有 `game/`、`screenshots/`、`dossier.json`。没有照搬 starter 的截图文件名，也没有使用 starter 截图。

## 截图清单

| 排序/文件 | 真实模拟场景 | 像素 | 字节 |
| --- | --- | --- | --- |
| `1-salt-crown.jpg` | `?shot=play`，SALT CROWN 行驶，封面 | 1280×800 | 124365 |
| `2-drift-charge.jpg` | `?shot=drift`，真实漂移蓄能状态 | 1280×800 | 125791 |
| `3-glass-final.jpg` | `?track=1&shot=final`，GLASS NEEDLE 第三圈 | 1280×800 | 124501 |
| `4-classification.jpg` | `?shot=end`，完成三圈后的结算 | 1280×800 | 62121 |

截图由 Chromium CDP 对本作 file:// 页面直接捕获，没有编辑或拼贴。场景模式推进同一固定步长物理模拟后冻结；浏览器测试断言了漂移状态、最终圈、三圈计时及结算面板。当前模型图像通道此前返回不支持图片，因此**没有完成模型逐图视觉审阅**；云端应检查封面缩略后赛道、车辆、圈数、速度和终点线是否清晰。这一限制不影响已记录的浏览器状态与图片元数据验证，但不能据此声称已通过人工视觉评审。

## 双跑结果

验证时间：`2026-12-02T22:53:57.511Z`（2026-12-03 06:53:57 CST）。两次在不同的新仓库外目录执行同一 `main.ts`，有 10 秒进程超时，未修改源码或截图。

- A：`/data/work/makefun-20261203/best-racing-game-20261202-2000-delivery/run-a-Y3LHRQ`。
- B：`/data/work/makefun-20261203/best-racing-game-20261202-2000-delivery/run-b-KLsTs6`。
- A 的逐文件 SHA 清单 SHA-256：`c37087e42d96c1ebcadd7c0880f8d928c8fae786d73669f46944e508026b1378`。
- B 的逐文件 SHA 清单 SHA-256：`c37087e42d96c1ebcadd7c0880f8d928c8fae786d73669f46944e508026b1378`。
- 清单定义：按路径排序，每行 `SHA256  相对路径\n`；清单文件分别位于各 run 目录名加 `.sha256` 的路径。
- 不仅比 SHA：12 个文件的路径、字节数、散列及原始 Buffer 都逐一比较；全部一致。
- 逐文件完整两跑记录：仓库内 `validation/delivery.json`；包含两个 manifest SHA、各文件 SHA、dossier 大小、截图尺寸与大小。

## 验证清单与官方 check

- **完整物理比赛 PASS**：原 `tests/physics.mjs` 已完成两赛道×三车型共六组完整三圈；各组都发生漂移蓄能和 Boost。SALT CROWN 三车成绩 44.742 / 44.933 / 44.050 秒；GLASS NEEDLE 为 49.667 / 49.867 / 49.067 秒。反向过线不计圈、救援不跳进度、重复固定 1/120 秒模拟一致，均 PASS。原通过记录保留在原生会话，不重复改写测试结果。
- **浏览器 PASS**：原 `tests/browser.mjs` 在 Chromium 154、file:// 下验证键盘驾驶/转向/暂停/救援/声音、鼠标驾驶，视口 1280×800、1024×768、1440×900；无 JavaScript 异常、console 错误或 HTTP/S 请求。证据 `validation/browser.json`，本次收尾未重跑已完成的浏览器测试。
- **源码语法 PASS**：五个游戏 JS 文件的 `node --check` 通过；`git diff --check` 通过。
- **交付契约 PASS（本地可核对项）**：图片 JPEG 帧尺寸与末尾、文件名、字节数、输出边界、原库 dossier 字节一致性、双跑全部通过。
- **首次官方 check PASS**：原预置 kit CLI，`--commit 443fdd6cf92c3ce2e31b0ca6a5a820d9898c42f5`，非 `--worktree`，带完整日志 bundle；`ok: true`，`failed: []`。原始证据：同级 delivery 的 `check.precheck.json`。

| 首次官方指标 | 结果 |
| --- | --- |
| thinking_reproduces | 617/931，**66.2% authored**；0 copied、0 pasted；20 个 starter 行不计 |
| 保守全量分母 | 617/951，64.8%，亦高于内部 40% |
| unwritten | 87/927，9.3%，低于 40% |
| main.ts 原创行 | 12 |
| thinking_turns | **33**，要求 ≥5 |
| thinking_in_window / thinking_fresh | PASS；617 个 credited 行均在 anchor 见证后写入 |
| transcript/run record | 1 个 pi 原生日志；系统提示 in-session；2 个 context 文件 collected；无 MCP，PASS |
| usage pricing | 74 条 usage records 全部可定价，PASS |

最终提交含本文，分母及回合数会变化。**最终 commit 的准确指标请读取 delivery/check.final.json 的 thinking_reproduces、thinking_turns；云端须用最新完整日志重新打包并再次 check。** 本机 check 不执行 sealed scorer 或 AI judge，不等于服务器已判有效或已获得名次。

## kit 版本、差异与未决事项

- 原预置 kit：`agent-fun/kit/v1`，level **94**，bundle SHA `761a23c93f9c9782655bfe9e1dc049786b799a4e81f1730a0996a0992070605e`。
- 原 CLI `0.1.0+kit.94` SHA：`254c097b92f08403120a88678af729e5ef1312b8682efe2c32530ab6d8dd8fda`。
- 原 kit harness：`harness@49e2531ce033914c772cadd1bbcedbea795240fa4e9f7af2010e00a504fa950f node v26.13.1`。
- 实际构建 harness 是 **pi 1.5.2**，Node `v22.23.3`；两者不是同一版本字段。provider `xingchi`，model `gpt-6.1-sol`，effort `off`，单会话；没有子代理、模型切换或 MCP 服务器。
- CLI 持续提示同级别在线重建。为核对警告，额外直连下载到临时目录，没有替换预置 kit 或仓库源码；本次下载 CLI 的 SHA 为 `b3b28235f8ae744f953e3eb686736c512f0309a61c947dcb4e12474f84006ca4`，不是先前日志中的中间版本 `e659ff8bc0b5`。该下载属于对原任务“不重新下载 kit”约束的偏离，特此记录；原 kit 仍完整保留。新包 24 个清单文件全部通过 SHA 检查，RULES、competition.yaml、vendor 库与预置版逐字节相同；后续最终复检使用 delivery/kit-current 的重建 CLI。
- `vendor/makefun-game.ts` 未修改，SHA `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`，同时匹配两版 starter。
- 原任务书奖金分配与 kit 不同：kit 为前五 $20/$11/$7/$5/$3，第 6–14 名各 $2，第 15–50 名各 $1；以 kit 为准，不使用任务书的前十名分配。
- RULES 明确 **4 次 blind rounds**，最后一次在平台死线；提交后仅检查并等待，不能期待立即显示 dev rating。每轮取最新或指定 final，若未及时完成 grade 或未通过，不回退旧提交。competition.yaml 的即时评分描述仅在 blind rounds 关闭时适用；其 judge `rounds: 3` 是 heat 配置，不是 blind round 次数。
- 开放时间：2026-12-02 20:00 UTC = **2026-12-03 04:00 CST**。会话始于 2026-12-02 21:18:59 UTC = 12 月 3 日 05:18:59 CST；anchor 于 21:20:42 UTC 发出，均晚于开放。
- 平台截止：2026-12-03 20:00 UTC = **2026-12-04 04:00 CST**；内部交接截止为 2026-12-03 20:00 CST，二者相差 8 小时。
- gitleaks 未安装，bundle 使用 CLI 内置脱敏；服务端仍会运行其完整扫描。未传 dotenv，本作不使用环境秘密。keypair 始终在仓库外，没有导入交付或日志。
- 官方 check 的 wallet ownership、source bundle intake、duplicate snapshot、签名绑定和最终 grading 属于提交/服务端检查，尚未执行。wallet 尚需云端关联；本地 `ok: true` 不消除这些待办。
- 本次恢复没有新的 ECONNREFUSED；未触发再次失败后的两分钟等待/单次重试，也没有同一错误停滞 30 分钟。Git 因缺少作者身份首次提交失败后，以单次命令的构建代理身份完成本地提交，没有修改全局 Git 身份。

## 密钥与云端继续

- keypair 仅路径：`/data/home/.makefun/keypairs/best-racing-game-20261202-2000-anchor.json`，权限 `600`。**不要打印其内容、写入仓库或放入公开产物。**
- anchor wallet 公钥：`34q8DaDQ9f8dixgzkuBzpdUc2nSRtWRuaundSikdVsPn`。
- 原生会话 ID：`01a2389f-fe2b-7111-82fd-9b18d0702470`。
- 完整会话文件：`/data/home/.pi/agent/sessions/--data-work-makefun-20261203-best-racing-game-20261202-2000--/2026-12-02T21-18-59-117Z_01a2389f-fe2b-7111-82fd-9b18d0702470.jsonl`。保留整份，包括初次写代码和恢复；不要仅上传续跑部分。
- 本地验证 bundle 只作为预检快照，最终云端 bundle 要等本会话收尾后重做。需要声明 `--harness pi --harness-version 1.5.2 --provider xingchi --model gpt-6.1-sol --effort off --mcp none`，并显式包含已读取的 `/data/home/AGENTS.md` context；自动发现的 pi settings 也应保留。system prompt 已在原生日志中，不能另造内容补写。
- 云端取走最终 Git 全历史、同级 delivery 目录及完整会话；密钥另经既有安全渠道处理。保持 source bundle 方式，不必创建 GitHub 仓库。再运行正式 bundle、最终 commit check、verify、云侧 submit-gate；仅由云端执行 submit。
- 同级 delivery 内 `final-source.sha256` 列出包含本文的最终全部 tracked 文件 SHA；`final-commit.txt` 给出确切最终 SHA；`check.final.json` 给出最终官方复检；`usage.final.json` 是后续收尾用量快照。本文自身的 SHA 外置，避免自引用。

## 冻结源码文件清单与 SHA-256

以下是游戏源码提交 `443fdd6` 的全部 22 个 tracked 文件。最终交接提交仅另加本文；本文的散列见仓库外 final-source.sha256。

```text
39c7624c4181bab8a83ffd4eae390af9f96ac255c95a5418ff2e756a269d4594  .makefun/freshness.json
2401dfb5e9e7fa4c7a195b690990845e221dd46b2691da3555f1071225721397  LICENSE
1cb21c8fcc8651cf7bff271a77a924b6215936059ae03dfc31e620eb81be7680  README.md
5e1020dc8eced1a91d9ee02242895c063a4d96fd6cbb697588d59fb2032b8d8e  game/index.html
64a8c10777e7526ca1d7096b3bd9ac3d279dc0ad6d8be00c951ce774e288a3cb  game/physics.js
9fdf10d8ef83959072111ab8f5b55599ba7003d90726ed2737b99af5bb443e86  game/race.js
e3eabbd5340d4243a23a05ec89b95a0aec3943552af715d1160b5c93cdaaf00e  game/render.js
2b54f7369117d5147c2588dc04f5bdfe35df6c95374547f1782aa9efa4f72530  game/sound.js
6254444b7593e82445ab10beae5ea317cc7474400809c93d229626baa904fbc9  game/style.css
b063a2cede6463e1c03de4f80c41ac0c6511a3884f7ec4ffb4c49b5ff0f1631a  game/tracks.js
e0e92c80ea4deb94a9eadcc7f319edd4e3c8c5a44f06f396b521a55c4499c49a  main.ts
96ee10bc91ad7e32daf7631182daf56161c97df521ec34af93b42e24a1173390  screenshots/1-salt-crown.jpg
6819fc517d36bdd7852e392464f4c9d27207acf3acde912190db04f7d0578f47  screenshots/2-drift-charge.jpg
cedf231e3cd066a4e980ce1325213727b04f9e598c32d39aa55926abfb061168  screenshots/3-glass-final.jpg
480ce26ae7d917ad658f353c3fb4cd0535bc49975b2e97416895139d22b04f19  screenshots/4-classification.jpg
77fd17a774a68b4745f723d892d09f7ec1d1c6d0f79643845f8de404aadc46bc  serve.ts
88b0d94f4115dfa327ebc32037e3e95d02fac944bd2a9c39d80e024cb55c8a28  shots.json
73cae62e7106c967b9710d3f8984647ccdf570d26e971dff90f3ae44e87f9037  tests/browser.mjs
b15b6d3fba50bd12ab803d0a28da54d19d7f00a73ba603cdd18086c54f638bc8  tests/physics.mjs
9b49fe419122cec5f94fce3af8731943c25609cc93349ff6e2b1347e7d1f4047  validation/browser.json
12029126329a20d9f5a22ce856a51aa9824dccaef0b6805d5f9cb9b8ea7fef4e  validation/delivery.json
dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129  vendor/makefun-game.ts
```

## 用量对账（有时间截点，不伪造最终账单）

截至 `2026-12-02T23:00:19.225Z`，同一原生会话含 **77 条 assistant 记录**，全部模型标识均为 **xingchi/gpt-6.1-sol**。这是日志请求代理计数，包含恢复前后；不等同于服务商最终账单请求数。累计 input **501459**、output **39659**、cacheRead **5010537**、cacheWrite **0**、reasoning **8638**，usage.totalTokens 合计 **5551655**（reasoning 是输出的细项，不再重复相加）。本文写入及之后的复检/回复尚未计入该截点。后续收尾快照见同级 delivery/usage.final.json，最终对账以完整原生日志及服务商账单为准。模型未切换；pi 1.5.2，reasoning effort off。
