package com.campus.core;

import com.campus.core.graph.DistanceMatrix;
import com.campus.core.graph.Graph;

public class Main {
    public static void main(String[] args) {

        Graph g = new Graph();
        g.addUndirectedEdge(0, 1, 12, 10);
        g.addUndirectedEdge(2, 3, 12, 10);
        g.addUndirectedEdge(0, 2, 12, 10);
        g.addUndirectedEdge(1, 3, 12, 10);

        DistanceMatrix dm = new DistanceMatrix(g, 3);

        System.out.println("0→0 = " + dm.distance(0, 0));
        System.out.println("0→1 = " + dm.distance(0, 1));
        System.out.println("0→3 = " + dm.distance(0, 3));
        System.out.println("2→1 = " + dm.distance(2, 1));
        System.out.println("3→0 = " + dm.distance(3, 0));
    }
}