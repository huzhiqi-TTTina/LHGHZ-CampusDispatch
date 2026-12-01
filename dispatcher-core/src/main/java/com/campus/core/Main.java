package com.campus.core;
import com.campus.core.graph.Dijkstra;
import com.campus.core.graph.Graph;


public class Main {
    public static void main(String[] args) {
        System.out.println("dispatcher-core ready");
        Graph g = new Graph();
        g.addUndirectedEdge(0, 1, 100, 1);   // 直达很贵
        g.addUndirectedEdge(0, 2, 10, 1);
        g.addUndirectedEdge(2, 1, 10, 1);    // 绕一下只花 20

        int d = new Dijkstra(g).shortestDistance(0, 1);
        System.out.println("0 到 1 的距离: " + d);
    }
}
