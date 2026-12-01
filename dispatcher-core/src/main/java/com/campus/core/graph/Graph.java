package com.campus.core.graph;

import com.campus.core.model.Edge;

import java.util.*;

/**
 * 邻接表结构。节点用 int id 表示，不存 Node 对象——
 * Dijkstra 只关心 id 和边上的权重，不关心坐标。
 */
public class Graph {

    /** 节点 id → 从这个点【出发】的所有边 */
    private final Map<Integer, List<Edge>> adj = new HashMap<>();

    /** 加一条无向边：存成 from→to 和 to→from 两条 */
    public void addUndirectedEdge(int from, int to, int dist, int time) {
        adj.computeIfAbsent(from, k -> new ArrayList<>())
                .add(new Edge(from, to, dist, time));
        adj.computeIfAbsent(to, k -> new ArrayList<>())
                .add(new Edge(to, from, dist, time));
    }

    /** 加一条有向边（以后单行道用得上） */
    public void addDirectedEdge(int from, int to, int dist, int time) {
        adj.computeIfAbsent(from, k -> new ArrayList<>())
                .add(new Edge(from, to, dist, time));
    }

    /** 查某个点的邻居边；没有这个点就返回空列表（不是 null） */
    public List<Edge> neighbors(int nodeId) {
        return adj.getOrDefault(nodeId, Collections.emptyList());
    }

    /** 所有出现过的节点 id */
    public Set<Integer> allNodes() {
        return adj.keySet();
    }

    /** 有向边总数（3 条无向边 = 6），用来自检 */
    public int directedEdgeCount() {
        int n = 0;
        for (List<Edge> list : adj.values()) n += list.size();
        return n;
    }
}
