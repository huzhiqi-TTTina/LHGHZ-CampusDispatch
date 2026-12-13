# 胡202611232155

- 路径：`D:\projects\LHGHZ-CampusDispatch`
- 包：`com.campus.core.tools` 地图工具生成代码

---

## 大类的主要目的

生成地图。

## 两个 import

- 首先我们运用了 `import java.io.PrintWriter;`
- `import java.nio.charset.StandardCharsets;`
- 两个 import 主要目的是为了让文中的
  `try (PrintWriter w = new PrintWriter("roadnet.json", StandardCharsets.UTF_8))` 更简洁
- 这句话的意思是在 `roadnet.json` 里（就是定义当前的名字）用 `StandardCharsets.UTF_8` 写

## 写死的常量

- 我们在这个版本里写死了列的个数为 10 个，行的个数为 5 个
- 然后距离均为 12（但是之后这个距离可能会改）
- 然后小车的速度为 1.2

## private static final

`private static final` 的意思就是静态的、只在这个文件里面使用的最终量（就是不会也不可以改变）。

## 整个类

整个类有一个函数，就是这个地图生成器。

## 类的入口

- 紧接着进入类，`public static void main(String[] args) throws Exception`
- 这是一个新的类的入口，需要 `public`，然后 `static` 这两个，因为类的入口只识别这
- 然后 `String[] args` 这个是从输入来传入参数，但是目前没有，不过需要保留
- `throws Exception` 是如果 `try` 出现问题要抓住错误甩给调用者

## 点的输出

- `\"` 是 `"` 的转义符
- 然后首先进入点的输出
- 首先从第一个点开始，定死这一行开始把第一行元素遍历，然后逐层遍历
- `id` 的设置就是行乘 10 再加上列，也就是说（1，2）的 `id` 就是 12
- 然后输出即可

## 最后一个元素的判断

- 最后需要判断这个元素是不是最后一个元素
- 判断 `id` 和 `COLS * ROWS - 1` 是否相等（本轮等于 49）
- 只有最后一个位置（也就是 `id = 4*10 + 9`）才会得到肯定的结果，不输出 `，`

## 边的输出

- 接着进入边的输出
- 开始需要定义一个 `first`，开始定义为真
- 然后同样开始遍历，每次计算 `id` 和时间（采用距离除以速度，目前距离一样）
- 然后每次输出当前节点和右边结点的路
- 然后输出当前结点和下面结点的路

## first 的作用

- 如果是 `first`，也就是说是第一边，那就不输出 `，`
- 如果不是第一边，也就打逗号
- （还没换行的时候先进行下一次操作，然后打逗号，也就是这一行的末尾，然后换行，`println` 是换行后输出）

## 收尾

然后换行后输出 `]` 和 `}` 即可（这里写死了充电站）
## 写上传了json格式统一的相关内容，大家查看后再开始

# 何202611241251

- 路径:.\frontend\

## 本次更新内容

### 创建前端组件
- （1）TypeScript：本程序主所用语言
- （2）Vue Router：后续网页切换的导航
- （3）Pinia：全局状态仓库的储存
- （4）ESLint：代码检查器
- （5）Prettier：代码格式优化工具
- （6）Three.js：建模渲染工具

# 胡202611292112
# 2026-11-29 · 

## 一、为什么建这三个文件

如果要直接拿 `roadnet.json` 去算，后来发现不行——那只是一串文字，程序没法"查 0 号点的邻居"。

所以要先翻译一层：

```
roadnet.json（文字）
   ↓ 读进来变成对象
Node / Edge（一个点、一条路）
   ↓ 装进一个能快速查的表
Graph（能问"这个点能去哪"）
   ↓ 交给
Dijkstra（算最短路）
```

**这三个文件就是"从文字到能算"的中间层。**

`Node` 和 `Edge` 很简单，只是装数据：点有 id、x、y；边有 from、to、dist、time。真正干活的是 `Graph`。

---

## 二、`Graph` 的第一行：建了一张什么表

```java
private final Map<Integer, List<Edge>> adj = new HashMap<>();
```

**这一行只做一件事：造一个空柜子。**

```
adj = { }        ← 空的，什么都没有
```

**`Map<Integer, List<Edge>>` 的意思是：**

- **标签**是整数（节点 id）
- **抽屉里**装的是 `List<Edge>`（一堆边）

**`List<Edge>` 是什么**：一个清单，可以装好几条边。

```
[ 0→1, 0→2 ]      ← 这就是一个 List<Edge>，装了两条边
```

**为什么要用清单**：因为一个点可能连着好几条路，0 号点就有"往右"和"往下"两条。

所以整张表长这样：

```
        adj
        ┌──────────────────────────┐
        │ 0 │ [ 0→1,  0→2 ]        │
        │ 1 │ [ 1→0,  1→3 ]        │
        │ 2 │ [ 2→3,  2→0 ]        │
        │ 3 │ [ 3→2,  3→1 ]        │
        └──────────────────────────┘
          ↑         ↑
       节点 id   从这个点出发的边
```

**`final` 在这里不是"内容不能改"。** 它只锁住"`adj` 永远指向这个 Map"
，
---

## 三、加边：一条无向边，产出两条有向边

```java
public void addUndirectedEdge(int from, int to, int dist, int time) {
    adj.computeIfAbsent(from, k -> new ArrayList<>())
       .add(new Edge(from, to, dist, time));

    adj.computeIfAbsent(to, k -> new ArrayList<>())
       .add(new Edge(to, from, dist, time));
}
```

**这里的关键是：每次只调用一次 `addUndirectedEdge`，但 `adj` 里会多出两条边。**

调用：

```java
g.addUndirectedEdge(0, 1, 12, 10);
```

实际产出：

```
adj[0] 里加了一条  0→1
adj[1] 里加了一条  1→0
```

**JSON 里只存了一条 `{from:0, to:1}`，那叫"无向边"。但 `adj` 里必须存两条有向边，否则从 1 号点出发就永远走不到 0 号点。**

**所以"无向"不是 `Edge` 的属性，是 `Graph` 加边时加两次造出来的效果。**

看它一点点长起来：

| 调用 | 调用后 `adj` |
|---|---|
| `new Graph()` | `{ }` |
| `(0,1,12,10)` | `{0:[0→1], 1:[1→0]}` |
| `(2,3,12,10)` | `{0:[0→1], 1:[1→0], 2:[2→3], 3:[3→2]}` |
| `(0,2,12,10)` | `{0:[0→1, 0→2], 1:[1→0], 2:[2→3, 2→0], 3:[3→2]}` |
| `(1,3,12,10)` | `{0:[0→1, 0→2], 1:[1→0, 1→3], 2:[2→3, 2→0], 3:[3→2, 3→1]}` |

### `computeIfAbsent` 

```java
adj.computeIfAbsent(from, k -> new ArrayList<>())
```

**读作：如果柜子里没有 `from` 这个抽屉，就建一个空的；有的话就用现成的。然后把这个抽屉给我。**

**为什么要判断"有没有"**：0 号点第一次出现时要新建抽屉，第二次（加第二条边时）就不能再新建——**新建会把刚才那张纸冲掉**。

---

## 四、查邻居：`neighbors`

```java
public List<Edge> neighbors(int nodeId) {
    return adj.getOrDefault(nodeId, Collections.emptyList());
}
```

**作用：给它一个节点编号，它返回"从这个点出发的所有边"。**

```java
g.neighbors(0)    →  [ 0→1, 0→2 ]
g.neighbors(3)    →  [ 3→2, 3→1 ]
```

**`nodeId` 就是传一个整数编号**，`neighbors(0)` 里的 0 就是它。

**`getOrDefault` 的意思**：有就返回那个清单，没有就返回一个空清单。

**为什么不直接 `adj.get()`**：查一个不存在的点（比如 99）会返回 `null`，调用方一 `for` 就空指针崩了。返回空清单，`for` 跑 0 次，不崩。

```java
g.neighbors(99)   →  [ ]      ← 不报错，空清单
```

---

## 五、拿全部节点：`allNodes`

```java
public Set<Integer> allNodes() {
    return adj.keySet();
}
```

**`keySet()` 是 Map 的方法，返回所有"标签"。**

```
adj = {0: [...], 1: [...], 2: [...], 3: [...]}
        ↓ keySet()
      {0, 1, 2, 3}
```

**为什么需要它**：Dijkstra 一开始要把"所有点的距离"初始化成无穷大，得先知道有哪些点。

**返回的是 `Set` 不是 `List`**，因为标签不会重复。

---

## 六、检查用：`directedEdgeCount`

```java
public int directedEdgeCount() {
    int n = 0;
    for (List<Edge> list : adj.values()) n += list.size();
    return n;
}
```

**自检，用来验证"加边逻辑有没有错"。**

它在数：**`adj` 里一共有多少条有向边。**

```
adj = {
  0 → [0→1, 0→2]          2 条
  1 → [1→0, 1→3]          2 条
  2 → [2→3, 2→0]          2 条
  3 → [3→2, 3→1]          2 条
}
                           合计 8
```

**判断标准**：

| 情况 | 说明 |
|---|---|
| 4 条无向边 → 8 | ✅ 对 |
| 4 条无向边 → 4 | ❌ 只加了单向 |
| 4 条无向边 → 12 | ❌ 加重复了 |

**`adj.values()` 返回的是所有抽屉（每个抽屉是一个 `List<Edge>`），`list.size()` 数这个抽屉里有几张纸。**

---

## 七、跑完的结果

2×2 的小地图：

```
0 ──── 1
│      │
2 ──── 3
```

```java
System.out.println(g.neighbors(0));
System.out.println(g.neighbors(99));
System.out.println(g.allNodes());
System.out.println(g.directedEdgeCount());
```

```
[0→1 (dist=12, time=10), 0→2 (dist=12, time=10)]
[]
[0, 1, 2, 3]
8
```

# 何202611302342

- 路径:.\frontend\

### 创建前端框架

- frontend/
- ├── index.html                     Vite 入口 HTML
- ├── vite.config.ts                 别名 @ → ./src
- ├── tsconfig.json                  项目引用
- ├── tsconfig.app.json              应用编译配置（noUncheckedIndexedAccess: true）
- ├── tsconfig.node.json             构建脚本配置
- ├── eslint.config.ts               ESLint（vue + typescript + oxlint）
- ├── .oxlintrc.json                 oxlint（比 ESLint 快的预检）
- ├── .editorconfig                  2 空格 / LF / 行宽 100
- ├── env.d.ts                       Vue SFC 类型声明
- │
- ├── public/                        静态资源，原样拷贝
- │   ├── favicon.ico
- │   └── models/grass_field/
- │       └── textures/
- │           └── grassland_texture.png
- │
- └── src/
-     ├── main.ts                    应用入口：createApp → Pinia → Router → mount
-     ├── App.vue                    根组件：全局 reset + <RouterView />
-     │
-     ├── router/
-     │   └── index.ts               路由表（目前只有 1 条：'/' → SceneView）
-     │
-     ├── views/
-     │   └── SceneView.vue          页面骨架：定位容器 + ready 状态
-     │
-     ├── components/
-     │   └── SceneCanvas.vue        唯一的 three.js 容器（场景/相机/渲染器/循环）
-     │
-     ├── three/                     纯 TypeScript，零 Vue 依赖
-     │   ├── types.ts               SceneLayer 契约
-     │   ├── palette.ts             尺度与参数的唯一真相源
-     │   ├── ground.ts              createGround() → SceneLayer
-     │   └── sky.ts                 createSky()    → SceneLayer
-     │
-     └── stores/
-         └── counter.ts             脚手架示例，可删

- 本次更新主要是创建了基本操作、天空、地面以及画面的视觉优化，同时将前端框架优化得更容易理解和操作
- 接下来的操作就是理解并尝试应用、优化路网、创建更多建筑等

# 胡202612052155
关于d算法的实现：此处代码讲解略，此部分数据结构等课程已经讲过，这里用java实现，第二个方法是从点找距离
另外main函数也做了测试补充
# 胡20261202147
# 2026-12-02 · 模型层 11 个类

## 输入侧

### `Settings` 全局参数

- `serviceTime`：每次停靠花几分钟（一个订单有两次停靠：取件、送件）
- `batteryRange`：满电能跑多少距离，用来算耗电

### `Station` 充电桩

- `id`：桩的编号
- `node`：桩在哪个节点上

### `Vehicle` 一台车

- `id`：车辆编号
- `startNode`：0:00 时停在哪，路线的起点
- `capacity`：最大载重
- `battery`：出发电量百分比

### `Task` 一个订单

- `id`：订单编号
- `pickup`：取件节点
- `delivery`：送件节点
- `weight`：重量，占用车的载重
- `due`：最晚送达时间（分钟）

### `Network` 路网

- `nodes`：所有点
- `edges`：所有边

### `Problem` 一整道题

- `settings`：全局参数
- `network`：路网
- `vehicles`：所有车
- `tasks`：所有订单
- `stations`：所有充电桩

---

## 输出侧

### `Action` 停站动作（枚举）

- `PICKUP`：取件
- `DELIVERY`：送件
- `CHARGE`：充电（预留，这版不用）

### `Stop` 一个停靠点

- `seq`：第几站，从 1 开始，必须连续
- `node`：停在哪个节点
- `action`：取件 / 送件 / 充电
- `taskId`：对应哪个订单；充电时为 null
- `arrive`：计划到达时刻（分钟）

### `Route` 一台车的路线

- `vehicleId`：属于哪台车
- `stops`：要停的每一站，按顺序
- `totalDistance`：这台车总共跑多远

### `Metrics` 统计指标

- `totalDistance`：所有车加起来的总里程
- `lateCount`：超时订单数
- `solveTimeMs`：求解耗时（毫秒）

### `Solution` 整份答案

- `feasible`：有没有解；false 时 routes 为空
- `routes`：每台车一条路线
- `metrics`：统计指标

# 胡202612061700
## 三、RouteResult：五个字段

| 字段 | 意义 |
|---|---|
| `arrivals` | 每站的到达时刻，下标 i 对应 stops.get(i) |
| `totalDistance` | 这条路线总距离 |
| `lateCount` | 超时的订单数 |
| `remainingBattery` | 跑完剩余电量（%） |
| `feasible` | 有没有超载 / 电量够不够 |

## 四、RouteEvaluator：输入输出（作用是每次对比挑选的时候可以模拟走加入表格来比较）

**构造时传三样：**

| 参数 | 用途 |
|---|---|
| `DistanceMatrix` | 查任意两点距离（O(1)） |
| `Settings` | `serviceTime`（停站耗时）、`batteryRange`（续航） |
| `List<Task>` | 订单列表，**内部转成 `Map<Integer,Task>` 做索引** |

**`evaluate` 时传三样：**

| 参数 | 用途 |
|---|---|
| `List<Stop>` | 路线上要停的每一站（`arrive` 字段这里忽略） |
| `startTime` | 出发时刻（分钟） |
| `Vehicle` | 起点、载重上限、初始电量 |

# 胡202612081950
## 本部分的主要作用是一套试卷的生成器，算法的部分是一个独立的jar，为了确保这个部分的完整和可执行性，包括在前几个阶段没有真实数据的时候，这个部分都尤为重要

# 胡202612081034
## 因为算法部分的jar依赖json，需要修改子部分的pom

# 胡202610082127
## 本部分的目的是和前端打通，作为独立的jar包，此部分即为需要依赖json的，此处是json转java，

# 胡202612091153
## 上传java转json的，即把算法部分的结果包装成接送（此处也需要json的pom依赖）

# 何202612131447
## 路网更新
LHGHZ-CampusDispatch/
├─ roadnet.json                     路网数据（72 节点 / 83 边）
│
└─ frontend/
   ├─ data/
   │  └─ campus.svg                 道路描图源文件
   │
   ├─ tools/
   │  └─ connect-roadnet.mjs        SVG转roadnet.json生成器
   │
   ├─ public/
   │  ├─ roadnet.json               给浏览器fetch的路网数据
   │
   │
   └─ src/
      ├─ types/
      │  └─ roadnet.ts              路网数据类型定义
      │
      ├─ api/
      │  └─ load.ts                 加载并校验路网数据
      │
      ├─ three/
      │  ├─ road.ts                 路网图层，把数据画成路面
      │  └─ palette.ts              新增路网参数（高度/宽度/颜色）
      │
      ├─ components/
      │  └─ SceneCanvas.vue         接收路网数据，挂上路网图层
      │
      └─ views/
         └─ SceneView.vue           添加了加载中 / 失败 / 成功三种状态

# 胡202612131800
## 和后端的接口+检查，共三部分代码

### 第一部分和第二部分主要是接口的实现部分，运用了空接口和具体实现的方法，有两个作用：
第一个就是对于后面增加的算法方法变多之后有一个是整体的和后端接上的算法，其余的具体实现的方法均可写在下面
### 第三部分是算法准备工作的最后一部分，设置一些检查代码，检查最终的结果是否有一些虚假等错误