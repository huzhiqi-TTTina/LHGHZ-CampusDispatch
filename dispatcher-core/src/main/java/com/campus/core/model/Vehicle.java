package com.campus.core.model;

/** 一台车。 */
public class Vehicle {

    private final int id;
    private final int startNode;
    private final int capacity;
    private final int battery;

    public Vehicle(int id, int startNode, int capacity, int battery) {
        this.id = id;
        this.startNode = startNode;
        this.capacity = capacity;
        this.battery = battery;
    }

    public int getId()        { return id; }
    public int getStartNode() { return startNode; }
    public int getCapacity()  { return capacity; }
    public int getBattery()   { return battery; }
}