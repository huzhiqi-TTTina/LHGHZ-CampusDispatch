package com.campus.core.model;

/** 路线上的一个停靠点。 */
public class Stop {

    private final int seq;        // 第几站，从 1 开始
    private final int node;       // 停在哪个节点
    private final Action action;  // 取件 / 送件 / 充电
    private final Integer taskId; // 对应哪个订单；charge 时为 null
    private final int arrive;     // 计划到达时刻（分钟）

    public Stop(int seq, int node, Action action, Integer taskId, int arrive) {
        this.seq = seq;
        this.node = node;
        this.action = action;
        this.taskId = taskId;
        this.arrive = arrive;
    }

    public int getSeq()        { return seq; }
    public int getNode()       { return node; }
    public Action getAction()  { return action; }
    public Integer getTaskId() { return taskId; }
    public int getArrive()     { return arrive; }

    @Override
    public String toString() {
        return seq + ". " + action + " @node" + node + " (" + arrive + "min)";
    }
}