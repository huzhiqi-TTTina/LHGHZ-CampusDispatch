package com.campus.core.model;

import java.util.ArrayList;
import java.util.List;

/** 路网：一张图里的所有点和边。 */
public class Network {

    private final List<Node> nodes;
    private final List<Edge> edges;

    public Network(List<Node> nodes, List<Edge> edges) {
        this.nodes = new ArrayList<>(nodes);
        this.edges = new ArrayList<>(edges);
    }

    public List<Node> getNodes() { return nodes; }
    public List<Edge> getEdges() { return edges; }
}