package com.campus.core.model;

/** 全局设置：一次算例里所有车共用。 */
public class Settings {

    private final int serviceTime;
    private final int batteryRange;

    public Settings(int serviceTime, int batteryRange) {
        this.serviceTime = serviceTime;
        this.batteryRange = batteryRange;
    }

    public int getServiceTime()  { return serviceTime; }
    public int getBatteryRange() { return batteryRange; }
}