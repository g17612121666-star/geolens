# GeoLens · 续作记录

基线 7c6bf93，工作分支 labs/rebuild-remaining。保留前五批 25 项。先完成本轮 11 项精修，然后继续剩余 26 项重建，再逐项检查全部 62 个实验的专业教学图与控件联动。

运行 node scripts/rebuild-status.mjs 查看下一项。每项在下方标记 [x] 前记录新场景、关键参数截图路径、科学验证及遗留问题。旧版可用 git show 7c6bf93:public/labs/thumbs/实验名.webp 恢复。保留双语、比例、移动端和无障碍操作。教学图需来源、授权、署名和内容匹配，禁用自绘图代替。逐站实测参数、时间、复位、切换、移动端及图片加载。

## 精修

对照基线 9f73684，保持每个实验的科学联动。实际检查同视角前后图、多个状态及手机交互后记录证据。全部精修完成前暂停新建。

- [x] enso — 三相位同视角复核。体积云、云影、风箭头与海面反光，西语 390 px 切换和播放通过。/workspace/polish/newenso.png、nina.png、nino.png。
- [x] thermohaline — 极地峡谷、碎冰、波面反光与流线。西语 390 px 切换下沉、回流、等温线和播放通过。/workspace/polish/newthermohaline.png、sinking.png、deep.png。
- [x] continental-drift — 分离古地貌与现代影像材质，视角缓动和双球占位。故意延迟古地图两秒后两球均完整入镜。西语 390 px 切换年代、物种与参考球通过。/workspace/polish/newcontinental-drift.png、pangaea.png、opening.png、gloss.png、today.png。
- [x] ocean-currents — 沿实际路径的相对流速驱动亮纹，减小箭头并突出选中浮标。五洋盆、风带、浮标实渲及西语 390 px 切换通过。/workspace/polish/newocean-currents.png、buoy.png、winds.png。
- [x] water-cycle — 云体随雨量变化，河流随径流加速，地形和可选分水岭共用弯曲山脊。800 个断面侧点、河床和水库水量验证通过，西语 390 px 实测取水、切换和播放。/workspace/polish/newwater-cycle.png、full.png、dry.png、aquifer.png、melt.png。
- [x] groundwater — 地层边界连续，新增 1 m 井距局部放大、井筛及等水头环。25 m 示踪半径与环面积测试通过。西语 390 px 切换井距、承压、曲面和播放复位通过。/workspace/polish2/{newgroundwater,drawdown,pressure,cone,near}.png、mobile.log。
- [x] volcanoes — 体积灰柱、弹道熔滴、冷却边缘与火口照明。西语 390 px 灰柱与流动熔岩切换、播放复位通过。/workspace/polish2/{newvolcanoes,lava,ash,dome,crack}.png、mobile.log。
- [x] earthquakes — S 波虚线、断层标志层错断、测站到时灯和倒计时。西语 390 px 切换测站、三种波到时、播放和复位通过。/workspace/polish2/{newearthquakes,deep,shallow}.png、retry.log、mobile.log。

本轮三项以 9d23bc2 为基准。/workspace/GeoLens-polish-02.html 含 12 组对照与 1 张新增近井图，390 和 1280 px 复核通过。地震浅源截图超时后独立重跑通过。软件渲染仅采样绘制开销，未测真机帧率。463 项测试及构建、65 路由通过，日志见 /workspace/polish2/。

- [x] plate-boundaries — 依岸线与海床封合水体，沿中脊轴上涌，走滑错开后河道沿断层连通。岸线与下坡河床 129 组采样通过。西语 390 px 切换海沟、水体、播放与复位通过。/workspace/polish3/{newplate-boundaries,ridge,trench,slide,ancient}.png。
- [x] folds-faults — 以地层坐标绘制砾石、交错层理和节理，断层两侧公路跟随位移，隧道选项接入复位。西语 390 px 侵蚀、隧道、播放与复位通过。/workspace/polish3/{newfolds-faults,arch,inverted,normal,reversefault,strike}.png。
- [x] wilson-cycle — 解除裂谷地形跳变，双岸水位拟合、海沟俯冲轨迹、阶段倍速和窄屏网格。6 阶段 1806 个测点、970 个岸线采样通过。390 px 西语切换、播放、复位及 4 倍速停在碰撞阶段通过。/workspace/polish3/{rift,young,newwilson-cycle,subduct,close,suture}.png。初次截图超时后末两项单独重跑。窄屏软件渲染同操作从 12.97 秒减为 3.84 秒，未测真机帧率。

本轮精修 11/11 完成，恢复下方重建队列。末三项与 9f73684 对照见 /workspace/GeoLens-polish-03.html，16 对截图、390 和 1280 px 验证。466 项测试、增量 lint、类型、生产构建及 65 本地路由通过。证据 /workspace/GeoLens-polish-03-validation.zip。未部署。

## 全新建模

岩石循环附加资源已接入，仍待完整重建。保留 CollectionView 在两种视图中的标本联动，参考 /workspace/GeoLens-rocks.html。Epic 旗下 Sketchfab 托管第三方花岗岩、砂岩和片麻岩，使用官方 oEmbed 预览与独立查看器。未引入 Quixel 文件。390 px 西语及 1000 px 英文窗口验证见 /workspace/epic/final-{es,en}.log。470 项测试、生产构建与 65 路由通过。

- [x] volcanoes — 火山岛，熔岩与裂隙流道、喷泉、穹丘、火山灰及按需剖切。保留真实火山参考模式。对照 /workspace/rebuild/volcanoes/comparison.webp，5 个渲染状态，9 项相关测试通过，类型和 lint 通过。
- [x] earthquakes — 河谷震源、穿过断层的波前、三个可切换测站与模拟记录。对照 /workspace/rebuild/earthquakes/comparison.webp，默认、40 km 和 5 km 三种震源深度。9 组到时验证，首次加载无报错。两站合计 16 项相关测试及 390 px 下 8 次控制切换通过，记录在 /workspace/rebuild/mobile.log 与 joint.log。
- [x] plate-boundaries — 真实位置与地形联看，三种板块运动、海沟水体和 120 Ma 重建，5 个状态对照 /workspace/rebuild/plate-boundaries/comparison.webp。实测西语 390 px 切换、显隐和动画。海底与速率为示意。
- [x] folds-faults — 分层露头、侵蚀反转、追踪标志层、比较隧道覆盖厚度及公路错断。6 个状态对照 /workspace/rebuild/folds-faults/comparison.webp。西语 390 px 实测切换侵蚀阶段。两项共 18 项测试通过，记录在 /workspace/rebuild/geo-tests.log、touch6.log。
- [x] wilson-cycle — 六阶段剖面与地形联动，测距、比较高差、播放序列和海水显隐。/workspace/rebuild/wilson-cycle/comparison.webp。实测 390 px 西语阶段切换，8 项测试通过，逐公里核验 1806 个采样点。地质演变为分阶段示意。
- [x] water-cycle — 雪山流域、河网、雨强与地下水、双路径和抛物面水库。5 个状态对照 /workspace/rebuild/water-cycle/comparison.webp。21 档取水水量与岸线、河床和地下水梯度验证通过。西语 390 px 实测取水和路线切换。
- [x] groundwater — 山地井场剖面、可移动观测井、径向孔隙流与测压水头面。/workspace/rebuild/groundwater/comparison.webp。核验两类含水层、三种边界水头、21 档抽水量，390 px 西语实测井距、测压面和承压模式。示踪速度为示意。
- [x] ocean-currents — 五洋盆曲面、按航程积分的流速动画、东西岸浮标释放、风带和全球路线对照。/workspace/rebuild/ocean-currents/comparison.webp。六个状态及西语 390 px 风带、地球切换实测。曲面采用投影，局部尺度和流速为示意。
- [x] thermohaline — 弧形海盆、海冰、等温线、随流测温和双筒密度实验。/workspace/rebuild/thermohaline/comparison.webp。10001 点航迹与三种浮力方向通过，390 px 西语实测下沉、回流、双筒和中性样本。双筒播放及复位通过，运动为示意。
- [x] enso — 太平洋温度场、沃克环流、云雨与上升流、移动浮标。/workspace/rebuild/enso/comparison.webp。41 相位 × 101 个位置核验，西语 390 px 实测冷暖相切换。双筒及 ENSO 各采样 12 帧，播放和复位通过。459 项测试及构建、65 个本地路由通过。
- [x] continental-drift — 并列重建与参考球、26 个年代快照播放、四类化石及球面测距。/workspace/rebuild/continental-drift/comparison.webp。390 px 西语五次切换无溢出，播放从 120 Ma 到 110 Ma 后复位，12 次采样有 11 次绘制，末帧 21 次调用约 7.4 万三角形。未测真机帧率。类型、增量 lint、全库 461 项测试、生产构建、65 个本地 SSR 路由通过。
- [x] earth-interior — 原版 bd0a756。新建可开合球壳、分层材质、温度剖面和深度探针。两种 P 波入射路径按球层速度折射，直达 S 波止于液态外核，速度与温度为教学近似。修正云层透明通道、经度拉伸和温度色差。/workspace/GeoLens-earth.html 四组同视角新旧实渲与四张附图。/workspace/deep/ 下 last.log 英语 7 状态，tap.log 实点 3467/1910 km，m3.log 西语 390 px 十次操作与播放复位，控件需上下滚动，软件 WebGL 末帧 21 次绘制、73426 三角形，未测真机帧率。两比例逐公里逆算和折射守恒通过，三档缩略图更新，lint、类型和 473 项测试通过。 生产构建与 65 条本地路由检查通过。
- [x] rock-cycle — 原版 9aaf5fe。重建火山至海盆地形、河道与森林、岩浆储集区、沉积层和褶皱基底，10 条物质路径，温压参考线可选。近景改为单样品连续转化与 1600 个松散颗粒，保留原 Sketchfab 馆藏和署名。/workspace/GeoLens-rock.html 三组同参数实渲，镜头从 [0.5,3.1,7.4] 抬至 [0.5,4.35,7.4] 显露河谷。/workspace/ridge/last.log 最终 10 个桌面状态、390 px 熔体与侵蚀复测，mobile.log 西语 10 次点击与播放复位，调线宽和取景前软件 WebGL 末帧 19 次绘制 76414 个三角形，未测真机帧率。颗粒与相变为示意，不模拟反应速率。10 路径各 401 点、河道 601 点与温压关系核查，三档缩略图更新，lint、类型和 476 项测试通过。 生产构建与 65 条本地路由验收通过。
- [x] weathering — 原版 c277252。重建配对岩壁、随结冰量移动的冰水分界、可移开一侧岩壁的观察模式、主根与 12 条侧根、溶蚀坑体积校正和按 1:2 释放的离子符号，沿用专业教材图。裂隙镜头转向正面，取景保留树冠，采用本地 Poly Haven 岩壁、林地与树皮素材。/workspace/GeoLens-weathering.html 七组同参数实渲和两个内部视角。/workspace/frost/ 下 done.log 为全场景，切换溶解槽的贴图加载空帧修复后以 last.log 和 last*.png 复测。mobile.log 西语 390 px 11 次操作与播放复位，软件 WebGL 末帧 6 次绘制、108518 三角形，未测真机帧率。网格闭合、101 个冻结状态、21 个溶解状态质量与根系位置核验，更新三档缩略图。生长和溶解进度均为示意，不预测破裂时间。 476 项测试、生产构建与 65 条本地路由通过。
- [x] geologic-time — 等弧长年代盘、三档时间窗口、事件定位、双标记年代差。1001 个位置 × 三条半径偏移反查，检验等时长等弧长。对照地球历史、66 Ma 和 0.3 Ma。原版 1463a6e。实渲 /workspace/GeoLens-batch4.html，390 px 西语交互与复位通过。末个采样帧 23 次绘制、40840 个三角形（软件渲染）。
- [x] atmosphere-layers — 曲面温度剖面、按层分离、地球尺度和可选高度探针。教学图三处定位同步 12、35、85 km。121 个高度 × 三档降温率 × 三档分离量校验。原版 1463a6e。实渲 /workspace/GeoLens-batch4.html，390 px 西语交互与复位通过。末个采样帧 30 次绘制、60340 个三角形（软件渲染）。
- [x] energy-budget — 七路能流、冰盖反照示意与单层大气平衡。17 档反照率 × 两种温室状态核对地表、大气和空间收支。对照默认、75% 反照率与无温室层。原版 1463a6e。实渲 /workspace/GeoLens-batch4.html，390 px 西语交互与复位通过。末个采样帧 60 次绘制、57428 个三角形（软件渲染）。
- [x] three-cell — 季节性辐合带、近地面风迹与环流圈、可选北纬 45° 降水剖面。核验十二个月、两半球、单圈及三圈模式风向。对照默认、单圈和北半球夏季。原版 1463a6e。实渲 /workspace/GeoLens-batch4.html，390 px 西语交互与复位通过。末个采样帧 6 次绘制、89696 个三角形（软件渲染）。
- [ ] climate-types
- [ ] carbon-cycle
- [ ] seasons
- [ ] rotation
- [ ] solar-altitude
- [ ] sun-earth
- [ ] tides
- [ ] moon-phases
- [ ] eclipses
- [ ] solar-system
- [ ] universe-scale
- [ ] contours
- [ ] graticule
- [ ] map-projections
- [ ] grid-references
- [ ] drainage-basin
- [ ] rivers
- [ ] river-erosion
- [x] soil-texture — 为实用公开模型提前完成。以 0e094f6 为对照，重建 NVIDIA SimReady 样品罐（CC BY 4.0，转 GLB，151316 B，12452 三角面，署名见 public/models/scientific/soil-jar.txt）、沉降颗粒、分层和可点选 USDA 三角图。质量比映射层厚，示意时间与放大颗粒，不能用作定量沉降预测。5151 组配比双向校验、390 px 西语配比、四阶段切换、重播复位及英文点图通过。/workspace/GeoLens-jar.html、/workspace/assets4/{finish,replay}.log、mobile.png。469 项测试、类型检查、增量 lint、生产构建与 65 个 SSR 路由通过。软件渲染，未测真机帧率。专业图全站验收仍待执行。

## 教学图与联动验收

- [ ] seasons
- [ ] rotation
- [ ] moon-phases
- [ ] earth-interior
- [ ] plate-boundaries
- [ ] contours
- [ ] rivers
- [ ] water-cycle
- [ ] solar-system
- [ ] sun-earth
- [ ] universe-scale
- [ ] geologic-time
- [ ] eclipses
- [ ] tides
- [ ] solar-altitude
- [ ] continental-drift
- [ ] hotspots
- [ ] seafloor-spreading
- [ ] atmosphere-layers
- [ ] energy-budget
- [ ] thermal-circulation
- [ ] wind
- [ ] three-cell
- [ ] fronts
- [ ] cyclone-anticyclone
- [ ] climate-types
- [ ] drainage-basin
- [ ] hydrograph
- [ ] river-hydrology
- [ ] ocean-currents
- [ ] thermohaline
- [ ] carbon-cycle
- [ ] enso
- [ ] landform-types
- [ ] river-erosion
- [ ] river-deposition
- [ ] river-capture
- [ ] coasts
- [ ] glaciers
- [ ] karst
- [ ] folds-faults
- [ ] aeolian
- [ ] rock-cycle
- [ ] soil-profile
- [ ] soil-texture
- [ ] weathering
- [ ] soil-erosion
- [ ] earthquakes
- [ ] volcanoes
- [ ] tsunami
- [ ] tropical-cyclone
- [ ] graticule
- [ ] map-projections
- [ ] grid-references
- [ ] mass-movement
- [ ] rain-shadow
- [ ] groundwater
- [ ] isostasy
- [ ] wilson-cycle
- [ ] soil-catena
- [ ] periglacial
- [ ] storm-surge


### 板块边界至水循环的复核

对照页 /workspace/GeoLens-field-review.html。全库 449 项测试通过。390 px 软件 WebGL 播放各采样 12 次回调，四项均有 11 次绘制且时间推进，无横向溢出。按清单顺序，末帧绘制调用为 36、17、18、30，三角形约 36.9、18.2、32.0、29.9 万。板块双视图负担最大，低端真机帧率待实测。

### 地下水与洋流复核

/workspace/GeoLens-survey-review.html 为两组对照。390 px 软件 WebGL 实测抽水与浮标播放、复位，12 次采样均有绘制，末帧分别为 24 和 4 次绘制调用。此后调整洋盆投影和箭头对比度，重新渲染全部五个洋盆及风带。未测真机帧率。类型、增量 lint、全库 456 项测试、生产构建及 65 个本地 SSR 路由通过。

### 首轮 5 项精修复查

交互对照页 /workspace/GeoLens-polish-01.html 含 22 组同角度状态，每一组左侧取自 /workspace/rebuild，右侧为 /workspace/polish。已在 390 和 1280 px 宽度核对所有切换和图片解码。每个模型以 Chromium 软件 WebGL 采样 12 次播放回调，均有 11 次绘制且时间推进，日志见 /workspace/polish/mobile.log、mobile2.log、water-mobile.log。未实测真机帧率，云体采样需要关注低端机。全站教学图与联动验收仍另列。

待精修项的观察重点包括地下水近井读数与岩土连续性、火山熔岩明暗与流动、地震波和测站遮挡、板块边界的地形与两视图比例、褶皱处层理质感、威尔逊旋回阶段间地势变化。依据实渲决定改法，未通过前不跳到地球内部结构。
