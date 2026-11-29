package com.campus.core.model;

/**
 * 一条【有向】的边。
 * 无向性由 Graph 负责：一条无向边会存成 from→to 和 to→from 两条 Edge。
 */
public class Edge {

    private final int from;
    private final int to;
    private final int dist;
    private final int time;

    public Edge(int from, int to, int dist, int time) {
        this.from = from;
        this.to = to;
        this.dist = dist;
        this.time = time;
    }

    public int getFrom() { return from; }
    public int getTo()   { return to; }
    public int getDist() { return dist; }
    public int getTime() { return time; }

    @Override
    public String toString() {
        return from + "→" + to + " (dist=" + dist + ", time=" + time + ")";
    }
}