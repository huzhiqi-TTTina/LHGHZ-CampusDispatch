package com.campus.core.model;

/** 一个订单。 */
public class Task {

    private final int id;
    private final int pickup;
    private final int delivery;
    private final int weight;
    private final int due;

    // 将来可能加：release（订单生成时刻）、wcet（执行时间）

    public Task(int id, int pickup, int delivery, int weight, int due) {
        this.id = id;
        this.pickup = pickup;
        this.delivery = delivery;
        this.weight = weight;
        this.due = due;
    }

    public int getId()       { return id; }
    public int getPickup()   { return pickup; }
    public int getDelivery() { return delivery; }
    public int getWeight()   { return weight; }
    public int getDue()      { return due; }
}