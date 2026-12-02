package com.campus.core.model;

/** 一个充电桩。 */
public class Station {

    private final int id;
    private final int node;

    public Station(int id, int node) {
        this.id = id;
        this.node = node;
    }

    public int getId()   { return id; }
    public int getNode() { return node; }
}
