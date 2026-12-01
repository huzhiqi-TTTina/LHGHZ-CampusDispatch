package com.campus.core.graph;

import com.campus.core.model.Edge;

import java.util.*;

public class Dijkstra {

    private final Graph graph;

    public Dijkstra(Graph graph) {
        this.graph = graph;
    }

    public Map<Integer, Integer> shortestDistances(int start) {

        Map<Integer, Integer> dist = new HashMap<>();
        Set<Integer> done = new HashSet<>();
        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[1] - b[1]);

        dist.put(start, 0);
        pq.add(new int[]{start, 0});

        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            int node = cur[0];
            int d = cur[1];

            if (done.contains(node)) continue;
            done.add(node);

            for (Edge e : graph.neighbors(node)) {
                int next = e.getTo();
                int nd = d + e.getDist();

                Integer old = dist.get(next);
                if (old == null || nd < old) {
                    dist.put(next, nd);
                    pq.add(new int[]{next, nd});
                }
            }
        }

        return dist;
    }

    public int shortestDistance(int start, int end) {
        Integer d = shortestDistances(start).get(end);
        return d == null ? -1 : d;
    }
}