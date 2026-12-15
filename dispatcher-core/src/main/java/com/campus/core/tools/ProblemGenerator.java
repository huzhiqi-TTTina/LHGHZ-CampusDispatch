package com.campus.core.tools;

import com.campus.core.graph.Dijkstra;
import com.campus.core.graph.Graph;
import com.campus.core.model.Edge;

import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * 生成一份完整算例 problem.json。
 * 路网规则与 RoadNetGenerator 一致（10×5 网格，间距 12 米）。
 * 时间单位：秒；距离单位：米；速度 1.2 米/秒。
 * 随机种子固定，同样参数每次产出同样的文件，方便复现。
 */
public class ProblemGenerator {

    // 路网参数（与 RoadNetGenerator 一致）
    private static final int COLS = 10;
    private static final int ROWS = 5;
    private static final int GAP = 12;           // 米
    private static final double SPEED = 1.2;     // 米/秒

    // 算例参数
    private static final int VEHICLE_COUNT = 5;
    private static final int TASK_COUNT = 20;
    private static final int SERVICE_TIME = 120;     // 秒（= 2 分钟）
    private static final int BATTERY_RANGE = 800;    // 米

    private static final int DAY_START = 28800;      // 8:00（秒）
    private static final int DUE_SLACK = 7200;       // 至少留 2 小时余量
    private static final int DUE_RANDOM = 10800;     // 再加 0~3 小时

    private static final long SEED = 42L;

    public static void main(String[] args) throws Exception {

        Random rnd = new Random(SEED);

        int nodeCount = COLS * ROWS;

        // ① 先建图：后面要用它算"取件点到送件点的行驶时间"
        Graph graph = buildGridGraph();
        Dijkstra dijkstra = new Dijkstra(graph);

        // ② 车辆：起点分散在网格四角和一个中点
        List<String> vehicleLines = new ArrayList<>();
        int[] startNodes = {0, 9, 40, 49, 24};
        for (int v = 1; v <= VEHICLE_COUNT; v++) {
            int start = startNodes[(v - 1) % startNodes.length];
            vehicleLines.add(String.format(
                    "    { \"id\": %d, \"startNode\": %d, \"capacity\": 20, \"battery\": 100 }",
                    v, start));
        }

        // ③ 订单
        List<String> taskLines = new ArrayList<>();
        for (int t = 1; t <= TASK_COUNT; t++) {
            int pickup = rnd.nextInt(nodeCount);
            int delivery = rnd.nextInt(nodeCount);
            while (delivery == pickup) {
                delivery = rnd.nextInt(nodeCount);
            }
            int weight = 1 + rnd.nextInt(5);

            // due 不能太小：至少等于"出发时刻 + 取件点到送件点的行驶时间 + 余量"
            Map<Integer, Integer> dist = dijkstra.shortestDistances(pickup);
            Integer d = dist.get(delivery);
            int travel = d == null ? 0 : (int) Math.round(d / SPEED);
            int due = DAY_START + travel + DUE_SLACK + rnd.nextInt(DUE_RANDOM);

            taskLines.add(String.format(
                    "    { \"id\": %d, \"pickup\": %d, \"delivery\": %d, \"weight\": %d, \"due\": %d }",
                    t, pickup, delivery, weight, due));
        }

        // ④ 输出
        try (PrintWriter w = new PrintWriter("problem.json", StandardCharsets.UTF_8)) {
            w.println("{");

            w.printf("  \"settings\": { \"serviceTime\": %d, \"batteryRange\": %d },%n",
                    SERVICE_TIME, BATTERY_RANGE);

            w.println("  \"network\": {");
            w.println("    \"nodes\": [");
            w.println(String.join(",\n", nodeLines()));
            w.println("    ],");
            w.println("    \"edges\": [");
            w.println(String.join(",\n", edgeLines(graph)));
            w.println("    ]");
            w.println("  },");

            w.println("  \"vehicles\": [");
            w.println(String.join(",\n", vehicleLines));
            w.println("  ],");

            w.println("  \"tasks\": [");
            w.println(String.join(",\n", taskLines));
            w.println("  ],");

            w.println("  \"stations\": [");
            w.println("    { \"id\": 1, \"node\": 7 },");
            w.println("    { \"id\": 2, \"node\": 42 }");
            w.println("  ]");

            w.println("}");
        }

        System.out.println("problem.json 生成完成");
        System.out.println("节点 " + nodeCount + "，车辆 " + VEHICLE_COUNT + "，订单 " + TASK_COUNT);
    }

    /** 建网格图：规则和 RoadNetGenerator 完全一样 */
    private static Graph buildGridGraph() {
        Graph graph = new Graph();
        int time = (int) Math.round(GAP / SPEED);
        for (int j = 0; j < ROWS; j++) {
            for (int i = 0; i < COLS; i++) {
                int id = j * COLS + i;
                if (i < COLS - 1) {
                    graph.addUndirectedEdge(id, id + 1, GAP, time);
                }
                if (j < ROWS - 1) {
                    graph.addUndirectedEdge(id, id + COLS, GAP, time);
                }
            }
        }
        return graph;
    }

    /** 生成 nodes 数组的每一行 JSON */
    private static List<String> nodeLines() {
        List<String> lines = new ArrayList<>();
        for (int id = 0; id < COLS * ROWS; id++) {
            int row = id / COLS;
            int col = id % COLS;
            lines.add(String.format(
                    "      { \"id\": %d, \"x\": %d, \"y\": %d }",
                    id, col * GAP, row * GAP));
        }
        return lines;
    }

    /**
     * 生成 edges 数组的每一行 JSON。
     * 直接从图上读边，只输出 from < to 的那一半，避免重复。
     */
    private static List<String> edgeLines(Graph graph) {
        List<Integer> ids = new ArrayList<>(graph.allNodes());
        Collections.sort(ids);

        List<String> lines = new ArrayList<>();
        for (int id : ids) {
            for (Edge e : graph.neighbors(id)) {
                if (e.getFrom() < e.getTo()) {
                    lines.add(String.format(
                            "      { \"from\": %d, \"to\": %d, \"dist\": %d, \"time\": %d }",
                            e.getFrom(), e.getTo(), e.getDist(), e.getTime()));
                }
            }
        }
        return lines;
    }
}