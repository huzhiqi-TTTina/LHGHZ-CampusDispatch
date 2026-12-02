package com.campus.core.model;

/** 一次求解的统计指标。 */
public class Metrics {

    private final int totalDistance;
    private final int lateCount;
    private final long solveTimeMs;

    public Metrics(int totalDistance, int lateCount, long solveTimeMs) {
        this.totalDistance = totalDistance;
        this.lateCount = lateCount;
        this.solveTimeMs = solveTimeMs;
    }

    public int getTotalDistance() { return totalDistance; }
    public int getLateCount()     { return lateCount; }
    public long getSolveTimeMs()  { return solveTimeMs; }

    @Override
    public String toString() {
        return "dist=" + totalDistance + ", late=" + lateCount + ", " + solveTimeMs + "ms";
    }
}