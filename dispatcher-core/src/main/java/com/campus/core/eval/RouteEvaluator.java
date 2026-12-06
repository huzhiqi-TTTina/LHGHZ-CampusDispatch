package com.campus.core.eval;

import com.campus.core.graph.DistanceMatrix;
import com.campus.core.model.Action;
import com.campus.core.model.Settings;
import com.campus.core.model.Stop;
import com.campus.core.model.Task;
import com.campus.core.model.Vehicle;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 路线评估器：给一条路线，模拟车跑一遍，报出结果。
 * 只做计算，不做决策。
 */
public class RouteEvaluator {

    /** 车速：每单位时间跑多少距离 */
    private static final double SPEED = 1.2;

    private final DistanceMatrix matrix;
    private final Settings settings;
    private final Map<Integer, Task> taskById;

    public RouteEvaluator(DistanceMatrix matrix, Settings settings, List<Task> tasks) {
        this.matrix = matrix;
        this.settings = settings;

        this.taskById = new HashMap<>();
        for (Task t : tasks) {
            taskById.put(t.getId(), t);
        }
    }

    /**
     * @param stops      路线上要停的每一站（arrive 字段这里忽略）
     * @param startTime  出发时刻（分钟）
     * @param vehicle    哪台车
     */
    public RouteResult evaluate(List<Stop> stops, int startTime, Vehicle vehicle) {

        List<Integer> arrivals = new ArrayList<>();

        int currentTime = startTime;
        int currentLoad = 0;
        int totalDistance = 0;
        int lateCount = 0;
        double batteryUsed = 0.0;
        boolean feasible = true;

        int prevNode = vehicle.getStartNode();

        for (Stop stop : stops) {

            int dist = matrix.distance(prevNode, stop.getNode());

            // 走不到，直接判不可行
            if (dist >= DistanceMatrix.INF) {
                return new RouteResult(arrivals, totalDistance, lateCount, 0, false);
            }

            int travel = (int) Math.round(dist / SPEED);
            int arrival = currentTime + travel;
            arrivals.add(arrival);

            batteryUsed += dist * 100.0 / settings.getBatteryRange();
            totalDistance += dist;

            Integer taskId = stop.getTaskId();
            if (taskId != null) {
                Task task = taskById.get(taskId);
                if (task != null) {
                    if (stop.getAction() == Action.PICKUP) {
                        currentLoad += task.getWeight();
                        if (currentLoad > vehicle.getCapacity()) {
                            feasible = false;
                        }
                    } else if (stop.getAction() == Action.DELIVERY) {
                        currentLoad -= task.getWeight();
                        if (arrival > task.getDue()) {
                            lateCount++;
                        }
                    }
                }
            }

            currentTime = arrival + settings.getServiceTime();
            prevNode = stop.getNode();
        }

        int remainingBattery = (int) Math.round(vehicle.getBattery() - batteryUsed);
        if (remainingBattery < 0) {
            remainingBattery = 0;
            feasible = false;
        }

        return new RouteResult(arrivals, totalDistance, lateCount, remainingBattery, feasible);
    }
}