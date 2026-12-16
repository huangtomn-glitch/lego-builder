# 乐高搭建工坊 (Lego Builder)

纯浏览器 3D 乐高积木游戏，零依赖、零构建：双击 `index.html` 即可玩。

在线玩：https://huangtomn-glitch.github.io/lego-builder/ （GitHub Pages，首次需在仓库 Settings → Pages 里把 Source 设为 GitHub Actions）

四种玩法：**自由搭建**沙盒（含会滚动的小球/小车/弹珠机关）、**搭建模型**（按说明书一步步把动物 / 建筑 / 游乐场搭出来）、**弹珠闯关**（5 个关卡：用有限零件把弹珠送进终点靶，拿三星）、**宝宝模式**（3-5 岁填色）。


## English

**LEGO Builder Workshop** — a zero-dependency 3D brick game that runs in the browser (double-click `index.html`, or play online at https://huangtomn-glitch.github.io/lego-builder/).

Four modes (中文 / EN toggle at the bottom-right, or inside the mobile drawer):

| Mode | What it is |
|---|---|
| **Free Build** | Sandbox with 31 part types (bricks, plates, slopes, slides, tracks, arches, round bricks, wheels, jumper plates, cones, fences, flags…) and 24 colors. Drop a **ball** or **car** and watch it roll down whatever you build. |
| **Build a Model** | Step-by-step instructions for 24 models (rubber duck, shiba dog, T-rex, tree & garden, car, rocket, sailboat, airplane, steam train, villa, castle, lighthouse, slide playground, carousel, train station, helicopter, fire truck, pyramid, robot, windmill, Eiffel Tower, Oriental Pearl Tower, Sydney Opera House, Big Ben). Pick the part listed for the step, click the glowing slot. Stars for zero mistakes, best time saved. |
| **Marble Quest** | Five hand-made levels. Only a few parts are available per level (bricks, slopes, dominoes, bumpers); connect the pre-built ball feeder to the target plate. Locked pieces can't be moved. ≤ par pieces = ★★★, a hint caps you at ★★; best stars are saved. |
| **Toddler Mode** (ages 3-5) | Color-by-color pixel pictures (heart, star, duck, car…). Tap a big color button, tap the matching squares; sounds, spoken color names, confetti when done. |

Controls: move = preview · left click = place · left drag = orbit · right click = delete · wheel = zoom · Shift+drag = pan · R = rotate / turn direction · Ctrl/Cmd+Z = undo.

**Phone / tablet (touch):** one-finger drag = orbit · pinch = zoom · two-finger drag = pan · tap = place. The parts palette lives in a bottom drawer (tap **零件 ▲**); **删除** turns on erase mode (tap a brick to remove it), **撤销** = undo.

Developers: `models.js` (model library), `main.js` (engine), `i18n.js` (translations), `tools/check-models.js` (no floating / overlapping pieces check).

---
## 零件

| 零件 | 说明 |
|---|---|
| 砖 / 板 | 标准砖、薄板，20 种基础尺寸（1x1 … 8x8） |
| 斜面 | 一边高一边低的楔形砖，4 个朝向，做屋顶、车头、鸟嘴 |
| 滑梯 | 长条带护栏的斜坡，小球/小车会顺着往下滑 |
| 轨道 | 两条钢轨 + 枕木 |
| 拱门 | 中间有拱形洞的砖 |
| 圆砖 / 圆板 | 圆柱、薄片圆柱 |
| 车轮 | **立着的**车轮：黑色轮胎 + 灰色轮毂，2x1 占地、约 2 块砖高；按 R 转向让轮子对准要滚的方向 |
| 跳板 | 1x2 薄板，正中间只有 1 个凸点（不在格子角上），可以把零件接在半格位置；按 R 旋转 |
| 圆锥 | 固定 1x1，1 块砖高：圆柱底 + 尖顶 |
| 栅栏 | 1x4 的矮栅栏（1 块砖高）：两根立柱 + 两条横杆 + 中间竖条；按 R 转向 |
| 百叶板 | 1x2 光面板，表面有几条平行的凸条；按 R 旋转 |
| 旗子 | 固定 1x1，4 块砖高：灰色旗杆 + 红色旗面（颜色固定）；按 R 让旗面转向 |
| 灌木 | 固定 1x1 的绿色圆球 |
| 交通锥 | 固定 1x1：橙色锥体 + 白色条（颜色固定） |
| 屋顶瓦 | 1x2 薄板，表面是弧形（半圆柱）；按 R 旋转 |
| 圆光面板 | 固定 1x1 的圆形光面板，中间有一个孔 |
| 把手板 | 1x2 光面板，顶上带一个把手；按 R 旋转 |
| 光面板 | 表面没有凸点的薄板，做地板、桌面、屋顶 |
| 圆弧斜面 | 顶面圆滑的斜面，做流线型的车头、屋顶 |
| 台阶 | 2x2 的两级台阶 |
| 窗户 / 门 | 白色框 + 浅蓝色玻璃（门带棕色门板）；固定 1 格宽，分别 2 块 / 3 块砖高 |
| 梯子 | 4 块砖高 |
| 小树 / 小花 / 小人 | 成品装饰零件；颜色是固定的，不跟随所选颜色 |
| 球 / 小车 | **会动**：有重力，会沿斜面/滑梯滚动，撞墙反弹，掉出底板消失 |
| 出球口 | 2x2，箭头指向吐球方向：选中「球」后点它（或按「放球」），朝箭头方向射出一颗球 |
| 弹跳板 | 1x1：球撞上会被用力弹开 |
| 多米诺 | 1x1、2 块砖高的薄片：被球撞倒会连锁推倒下一张；放球时会自动立起来 |
| 终点靶 | 2x2：球滚到靶心就命中，放彩带并计数 |

砖 / 板 / 光面板有 20 种基础尺寸（1x1 … 8x8，1x2 和 2x1 是同一种，横竖用"旋转"切换）；有方向的零件（斜面、圆弧斜面、滑梯等）另外可以选横竖两种摆法。

24 种颜色。

## 自由搭建

| 操作 | 功能 |
|---|---|
| 鼠标移动 | 预览位置（绿=可放，红=放不下） |
| 左键点击 | 放零件（选了球/小车就是放出来） |
| 左键拖动 | 旋转视角 |
| 右键点击 | 删除零件 / 球 / 小车 |
| 滚轮 / Shift+拖动 | 缩放（围着鼠标指着的位置缩放）/ 平移 |
| R | 斜面/滑梯/轨道/拱门 换朝向（↘↙↖↗），普通砖旋转 90° |
| 1-9, 0 | 切换尺寸 |
| H | 砖 / 板 切换 |
| Ctrl/Cmd + Z | 撤销 |

小球/小车只是简单物理：没有零件间碰撞以外的效果，球滚到平地会慢慢停住。
想试：加载「滑梯乐园」模型后点"退出"回到自由模式，选"球"点在滑梯顶上。

弹珠机关：把「出球口」放在高处（箭头朝下坡方向），下面接斜坡、弹跳板，平地上摆一排「多米诺」（牌面正对球来的方向），最后放一块「终点靶」。选中「球」点一下出球口（手机点右下角的 ▶），弹珠就出发了；每按一次都会先把倒下的骨牌立起来。

## 弹珠闯关

左上角第三个标签「弹珠闯关」：5 个手工设计的关卡，每关只给一小面板零件（砖 / 斜坡 / 多米诺 / 弹跳板），把预先摆好的出球口和终点靶连成一条路。

- 带锁的零件（关卡预先摆好的）不能拆、不能挪；面板上没列出的零件不能用
- 摆好后点面板里的「▶ 放球」（桌面端左侧栏里也有），球命中终点靶就过关
- 星级：用掉的零件 ≤ 三星标准 = ★★★；多 2 块以内 = ★★；再多 = ★；用过「提示」最多 ★★
- 「提示」会帮你按参考答案放一块；「重来」重置本关；成绩存在浏览器里，关卡片上显示已得的星星
- 关卡数据在 `levels.js`（`fixed` 预摆件、`palette` 可用零件、`solution` 参考答案、`par` 三星标准），结构检查：`node tools/check-levels.js`
- 弹跳板会沿来路把球弹回去，所以「弹回来」「终局」两关要把弹跳板放在球的正前方

自由搭建的作品会自动保存在浏览器里，下次打开时自动恢复（「保存」/「读取」是手动存档位）。

## 手机 / 平板上玩

屏幕宽度 ≤ 860px 或是触屏设备时自动切换成手机布局：左侧面板收进底部抽屉，不再挡住画面。

| 操作 | 功能 |
|---|---|
| 底部「零件 ▲」 | 打开 / 收起抽屉（模式切换、颜色、尺寸、零件、保存读取都在里面）；点一下画面也会收起 |
| 单指拖动 | 旋转视角 |
| 双指捏合 | 缩放 |
| 双指拖动 | 平移 |
| 点一下画面 | 放零件（在闪烁位置上点 = 放到该步的位置） |
| 底部「删除」 | 打开删除模式：点亮后，点一下积木就把它拿掉（代替鼠标右键） |
| 底部「旋转」「撤销」 | 同桌面端的旋转 (R) 和撤销 (Ctrl+Z) |
| 底部「回到积木」 | 镜头拉回底板中央（画面被平移/缩放到空白处时用）；电脑上在左侧面板的按钮行里 |
| 按住一块积木约半秒 | 把它拿起来：拖着走，松手放到新位置（放不下会回到原处）；可以撤销。只在自由搭建里可用；「删除」模式打开时改为点一下删除 |

电脑上也可以用同样的方式移动：在积木上按住左键约半秒再拖动。

## 宝宝模式（3-5 岁）

点「宝宝模式」选一张画（爱心、小星星、小黄鸭、小汽车、蝴蝶、小花、小鱼、小房子、笑脸、小树、西瓜、彩虹），
画面上淡淡地显示目标颜色；小朋友先点一个大颜色按钮（会读出颜色名），再点同颜色的格子：
- 点对了："叮"一声，格子变成实心的
- 点错了：轻轻"噗"一声，提示再找找
- 全部填完：彩带 + 音乐 + 语音"太棒了！"，可以下一张

## 搭建模型（分步）

1. 点左上角"搭建模型"，选模型（25 个）：小黄鸭、柴犬、霸王龙、大树花园、小轿车、小火箭、帆船、飞机、蒸汽小火车、小别墅、城堡、灯塔、滑梯乐园、旋转木马、火车站、弹珠机关、埃菲尔铁塔、东方明珠、悉尼歌剧院、大本钟、直升机、消防车、金字塔、机器人、风车
2. 每一步顶部面板列出**本步需要的零件**，场景里闪烁的半透明块是**要放的位置**
3. 点零件把它选中，再点高亮位置放下（斜面等有朝向的零件会自动转好）
4. 选错零件算一次失误：0 次 ★★★，≤3 次 ★★，否则 ★；有计时，最佳成绩保存在浏览器里

辅助按钮：`预览成品`、`帮我放这一步`（最多 ★）、`重新开始`、`退出`（保留已搭的零件，回自由模式继续改、放球玩）。

## 文件

- `index.html` — 页面与 UI
- `main.js` — 场景、零件几何、吸附/碰撞、小球物理、分步搭建、存档
- `models.js` — 模型库（每个模型一个函数返回积木列表；按高度自动切分成步骤）
- `levels.js` — 弹珠闯关的 5 个关卡（预摆件、可用零件、参考答案、三星标准）
- `lib/three.min.js` — Three.js r160（本地副本，离线可用）

加新模型：在 `models.js` 里写一个返回积木数组的函数，加进 `list`，步骤会自动生成。
加新关卡：在 `levels.js` 的数组里加一项（`node tools/check-levels.js` 会检查重叠 / 越界 / 参考答案是否只用面板零件）。
加新零件：在 `main.js` 的 `SHAPES` 里登记，并在 `pieceGeometry` 里画出来。
检查模型有没有悬空/重叠：`node tools/check-models.js`。
每次改完 `models.js` / `i18n.js` / `main.js`，提交前运行 `node tools/bump-version.js` 给页面里的脚本换版本号，避免浏览器（尤其是 Safari）继续用缓存的旧文件。
