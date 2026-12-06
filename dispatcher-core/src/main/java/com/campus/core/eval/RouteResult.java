package com.campus.core.eval;

import java.util.ArrayList;
import java.util.List;

/** 一条路线的评估结果。纯数据，不含逻辑。 */
public class RouteResult {

    private final List<Integer> arrivals;   // 每站的到达时刻
    private final int totalDistance;        // 总距离
    private final int lateCount;            // 超时订单数
    private final int remainingBattery;     // 剩余电量（%）
    private final boolean feasible;         // 是否可行

    public RouteResult(List<Integer> arrivals,
                       int totalDistance,
                       int lateCount,
                       int remainingBattery,
                       boolean feasible) {
        this.arrivals = new ArrayList<>(arrivals);
        this.totalDistance = totalDistance;
        this.lateCount = lateCount;
        this.remainingBattery = remainingBattery;
        this.feasible = feasible;
    }

    public List<Integer> getArrivals() { return arrivals; }
    public int getTotalDistance()      { return totalDistance; }
    public int getLateCount()          { return lateCount; }
    public int getRemainingBattery()   { return remainingBattery; }
    public boolean isFeasible()        { return feasible; }

    @Override
    public String toString() {
        return "RouteResult{dist=" + totalDistance
                + ", late=" + lateCount
                + ", battery=" + remainingBattery
                + "%, feasible=" + feasible + "}";
    }
}