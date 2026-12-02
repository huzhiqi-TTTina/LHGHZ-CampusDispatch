package com.campus.core.graph;

import java.util.Map;

/**
 * 任意两点之间的最短距离表。
 * 建的时候跑 N 次 Dijkstra，之后查询是 O(1)。
 */
public class DistanceMatrix {

    /** 不可达标记 */
    public static final int INF = Integer.MAX_VALUE / 2;

    private final int[][] dist;

    public DistanceMatrix(Graph graph, int maxNodeId) {
        int n = maxNodeId + 1;
        this.dist = new int[n][n];

        Dijkstra dijkstra = new Dijkstra(graph);

        for (int from = 0; from < n; from++) {
            Map<Integer, Integer> d = dijkstra.shortestDistances(from);
            for (int to = 0; to < n; to++) {
                dist[from][to] = d.getOrDefault(to, INF);
            }
        }
    }

    public int distance(int from, int to) {
        return dist[from][to];
    }

    public boolean reachable(int from, int to) {
        return dist[from][to] < INF;
    }

    public int size() {
        return dist.length;
    }
}