# 河津地图数据核对

2026-12-13 核对 MW4 DMZ 河津。资料随应用发布，以游戏内战术地图的 4096 × 4096 像素为坐标系。左上角为原点，向右、向下为正。网格取自门卡或社区标记，建筑跨格时可能与门口所在格不同。名称为简中社区用名及项目译名，英文名称可在详情内核对。

## 点位和图层

目录共有 149 个独立标记，含 71 个钥匙门或柜子、12 个密码交互点、21 个取钥匙或门卡的位置、22 个出生候选点和 23 个撤离候选点。其中五家支行及空军基地军械库还需要门卡，开启任一对应图层均可查找。出生点中 16 个是一般候选，6 个与特定行动相关。局内开放的撤离点以该局地图为准。

- 门卡表的河津部分有 60 个条目。将多家支行、警局、消防局等分别定位后得到 72 个地点。索引项与实际可拾取的钥匙数量不一一对应。保留资料注明的区域精度及门卡存在疑问的个别条目。[DMZTracker 钥匙](https://dmztracker.com/zh/keys/) · [坐标与门卡](https://dmztracker.com/data/dmz-keys.json) · [底图坐标](https://dmztracker.com/data/dmz-map.json)
- 额外的多层建筑、两条取码路线及回声据点线索使用路线停靠点。学校和酒店有多个候选点，地图标记落在建筑物上。两座金库共用大厦坐标，选择重叠标记可分别查看。标注「约略位置」时，详情中的楼层与房间提示用于缩小范围。[路线记录](https://dmztracker.com/zh/tactics/) · [位置数据](https://dmztracker.com/data/dmz-tactics.json)
- 出生、撤离及补充的门使用 COD Central 河津图。已排除 X01 室内点。使用两份图的共用地标和房间配准，排除大偏差的匹配后以 57 个点分别对两轴拟合。百分数取 0–100，x ≈ 604.48 + 28.71 × 横向百分数，y ≈ 752.74 + 26.84 × 纵向百分数。结果按整数像素记录，归为社区位置，存在误差。[COD Central 河津地图](https://codcentral.net/blog/mw4-dmz-map/)
- 青云村郊外 E4 密码门只在社区标点中核对到，详情保留未确认提示。[社区地图原始条目](https://github.com/Odinn-DMZ/hajin-dmz-intel/blob/15dfd519eb76049eba7bfb48885b844fb3a10a17/data.json)
- 底图沿用原画幅，构建时独立输出并加入离线清单。图像版权归 Activision 等原权利人，许可状态见[地图署名](../../src/assets/third-party/maps/ATTRIBUTION.md)。

## 钥匙和密码

配对关系只登记一次，详情从两端都可跳转。记录触发条件、候选刷新位置及找密码的方式。每局变化的密码由玩家在游戏内读取。位置相同的点可能处在不同楼层。

- 未来综合医院的化学实验室，较早的社区记录提到楼梯顶端白门。后续实拍清楚区分了七楼办公室的实验室钥匙、地下室的实验室门及室内黄色柜子。采用后者的路线。相同办公室可有多个落点。[医院图文记录](https://codcentral.net/blog/mw4-dmz-hospital-chemical-lockers-key/)
- 分行门卡和三位线索在本行查找。总行大厦的两座金库分别由韩宇利和内信的办公室提供密码，警卫站另有独立的门。赌场主层的密码办公室也与点钞室分开。[银行支行](https://codcentral.net/blog/mw4-dmz-bank-branch-vault-access-key/) · [网格区路线](https://dmztracker.com/zh/tactics/) · [赌场办公室](https://codcentral.net/blog/mw4-dmz-heavenly-luck-casino-hidden-room/)
- 监狱和空军基地的准入流程使用门卡指南。坚守城池副控室的取钥匙楼翼在社区来源间有差异，定位只指向入口。军械库六位码采用地堡实拍记录。[监狱及钥匙资料](https://dmztracker.com/zh/keys/) · [空军基地军械库](https://codcentral.net/blog/mw4-dmz-air-base-armory-card/)
- 警局和消防局按各楼地点标注，候选刷新描述只给出可核对的桌面、洗手间等位置。公寓 B 栋钥匙可从 A 栋开始找。[警局](https://codcentral.net/blog/mw4-dmz-police-station-armory-key/) · [消防局](https://codcentral.net/blog/mw4-dmz-fire-station-storage-key/) · [江边公寓](https://codcentral.net/blog/mw4-dmz-gangbyeon-apartment-b-key/)
