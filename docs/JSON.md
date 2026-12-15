# JSON 格式统一

> `problem.json` / `solution.json` 的字段约定。
> 全队按这一份来，不要自己另起名字。

---

## 一、problem.json（输入：这道题问什么）

单位约定：时间 = 秒（0:00 起），距离 = 米
方向约定：`edges` 是无向边，`0→1` 和 `1→0` 都通、距离相同

```jsonc
{
  // 全局设置：一次算例里所有车共用的参数
  "settings": {
    "serviceTime": 120,    // 每停一站（取件或送件）花几秒（120 秒 = 2 分钟），不计入行驶时间
    "batteryRange": 800    // 满电能跑多少米。电量 100% = 800 米
                           // 判断"电够不够"：剩余电量% × 800 ≥ 还要跑的距离
  },

  // 路网：车能在哪里跑
  "network": {
    "nodes": [
      // id = 节点编号；x/y = 平面坐标，x 向右、y 向上（单位：米）
      // 节点类型这一版不分（路口/楼门/充电站都一样），充电桩在 stations 里单独标
      { "id": 0, "x": 0,  "y": 0 },
      { "id": 1, "x": 12, "y": 0 }
    ],
    "edges": [
      // from/to = 两端节点；dist = 距离（米）；time = 开车要几秒
      // 无向：只写一条，两个方向都能走
      { "from": 0, "to": 1, "dist": 12, "time": 10 }
    ]
  },

  // 车辆：谁能干活
  "vehicles": [
    {
      "id": 1,           // 车辆编号
      "startNode": 0,    // 0:00 时停在哪（出发点）
      "capacity": 20,    // 最多能装多重（和 task.weight 单位一致）
      "battery": 100     // 出发时电量百分比，100 = 满电
    }
  ],

  // 订单：要干什么活
  "tasks": [
    {
      "id": 1,           // 订单编号
      "pickup": 12,      // 取件节点 id
      "delivery": 30,    // 送件节点 id
      "weight": 3,       // 重量，占用车的 capacity
      "due": 43200       // 最晚送达时间（秒）。43200 = 12:00
                         // 注意：due 太小会导致大量订单不可行
    }
  ],

  // 充电桩：位置。这一版算法先忽略，但前端要画
  "stations": [
    { "id": 1, "node": 12 }
  ]
}
```

---

## 二、solution.json（输出：这道题的答案）

```jsonc
{
  "feasible": true,        // 有没有解。false 时 routes 为空，metrics 里说明原因
  "routes": [
    {
      "vehicleId": 1,      // 这条路线属于哪台车
      "stops": [
        {
          "seq": 1,           // 第几站，从 1 开始，必须连续
          "node": 12,         // 停在哪个节点
          "action": "pickup", // pickup=取件 / delivery=送件 / charge=充电（预留）
          "taskId": 1,        // 对应哪个订单（charge 时为 null）
          "arrive": 30720     // 计划到达时间（秒）。30720 = 8:32
                              // 这里填的是"到达时刻"，不是"停了多久"
        },
        {
          "seq": 2,
          "node": 30,
          "action": "delivery",
          "taskId": 1,
          "arrive": 33600
        }
      ],
      "totalDistance": 84   // 这台车总共跑了多少（米）
    }
  ],
  "metrics": {
    "totalDistance": 420,   // 所有车加起来（米）
    "lateCount": 2,         // 超过 due 才送达的订单数
    "solveTimeMs": 180      // 算这一题花了多少毫秒
  }
}
```

---

## 三、roadnet.json（前端校园路网）

> 这是前端手绘校园道路生成的展示用路网。
> 它和 `problem.json` 里的 `network` **不是同一张图**，算法不要混用。

```json
{
  "network": {
    "nodes": [ { "id": 0, "x": 0, "y": -647 } ],
    "edges": [
      { "id": "path1#1", "from": 0, "to": 1,
        "dist": 58, "time": 48, "width": 8,
        "geometry": [[0, -647], [0, -589]] }
    ]
  },
  "stations": []
}
```

| 字段 | 说明 |
|---|---|
| `network.nodes[].id/x/y` | 节点编号、平面坐标（单位：米，坐标可为负） |
| `network.edges[].id` | 边的稳定编号（如 `path1#1`），回放要用 |
| `network.edges[].from/to` | 两端节点 |
| `network.edges[].dist` | 距离（米） |
| `network.edges[].time` | 行驶时间（秒） |
| `network.edges[].width` | 道路宽度（画图用） |
| `network.edges[].geometry` | 道路中心线折线点，`[[x,y], ...]`（画图用） |
| `stations` | 充电桩，目前为空 |

**无向边：只存一条，两个方向都通。**

**和 problem.json 的 network 的区别：**
- `problem.json` 里是 50 个点的**网格**，单位是"米 / 秒"
- 这里 72 个点的**校园图**，单位也是"米 / 秒"（按 1.2 m/s 算的）
- 两张图节点数不同，**算法现在只用 `problem.json` 里的网格**

---

## 四、两套图并存

| 文件 | 谁用 | 内容 |
|---|---|---|
| `problem.json` 里的 `network` | 算法 | 50 点网格，米/秒 |
| 根目录 `roadnet.json` | 前端渲染 | 72 点校园，米/秒 |
| `frontend/public/roadnet.json` | 前端 `fetch` | 同上（同一份） |

**`RoadNetGenerator` 的输出已改名为 `roadnet_grid.json`，不要再覆盖 `roadnet.json`,请大家查看后在开发**