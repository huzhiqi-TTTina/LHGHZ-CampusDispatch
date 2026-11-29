package com.campus.core.model;

/**
 * 路网里的一个节点（路口 / 楼门口 / 充电桩位置）。
 * 不可变：建好之后坐标不再改。
 */
public class Node {

    private final int id;
    private final int x;
    private final int y;

    public Node(int id, int x, int y) {
        this.id = id;
        this.x = x;
        this.y = y;
    }

    public int getId() { return id; }
    public int getX()  { return x; }
    public int getY()  { return y; }

    @Override
    public String toString() {
        return "Node#" + id + "(" + x + "," + y + ")";
    }
}