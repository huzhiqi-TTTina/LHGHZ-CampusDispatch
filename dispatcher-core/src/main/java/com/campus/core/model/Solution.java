package com.campus.core.model;

import java.util.ArrayList;
import java.util.List;

/** 一道题的答案。 */
public class Solution {

    private final boolean feasible;
    private final List<Route> routes;
    private final Metrics metrics;

    public Solution(boolean feasible, List<Route> routes, Metrics metrics) {
        this.feasible = feasible;
        this.routes = new ArrayList<>(routes);
        this.metrics = metrics;
    }

    /** 快捷构造：无解 */
    public static Solution infeasible() {
        return new Solution(false, List.of(), new Metrics(0, 0, 0));
    }

    public boolean isFeasible()    { return feasible; }
    public List<Route> getRoutes() { return routes; }
    public Metrics getMetrics()    { return metrics; }

    @Override
    public String toString() {
        return "Solution{feasible=" + feasible
                + ", routes=" + routes.size()
                + ", " + metrics + "}";
    }
}