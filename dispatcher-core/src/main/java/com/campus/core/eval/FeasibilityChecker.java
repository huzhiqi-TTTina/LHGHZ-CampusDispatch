package com.campus.core.eval;

import com.campus.core.graph.DistanceMatrix;
import com.campus.core.model.Action;
import com.campus.core.model.Route;
import com.campus.core.model.Settings;
import com.campus.core.model.Solution;
import com.campus.core.model.Stop;
import com.campus.core.model.Task;
import com.campus.core.model.Vehicle;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 解合法性检查器。
 * 不信任 Solution 自报的数据，物理部分全部重算。
 */
public class FeasibilityChecker {

    private final RouteEvaluator evaluator;
    private final Map<Integer, Task> taskById;
    private final Map<Integer, Vehicle> vehicleById;
    private final int startTime;

    public FeasibilityChecker(DistanceMatrix matrix,
                              Settings settings,
                              List<Task> tasks,
                              List<Vehicle> vehicles,
                              int startTime) {
        this.evaluator = new RouteEvaluator(matrix, settings, tasks);
        this.startTime = startTime;

        this.taskById = new HashMap<>();
        for (Task t : tasks) {
            taskById.put(t.getId(), t);
        }

        this.vehicleById = new HashMap<>();
        for (Vehicle v : vehicles) {
            vehicleById.put(v.getId(), v);
        }
    }

    /**
     * 返回违规清单。空列表 = 完全合法。
     */
    public List<String> check(Solution solution) {

        List<String> errors = new ArrayList<>();

        // ① 无解：routes 必须为空
        if (!solution.isFeasible()) {
            if (!solution.getRoutes().isEmpty()) {
                errors.add("feasible=false，但 routes 不为空");
            }
            return errors;
        }

        // 全局账本
        Map<Integer, Integer> pickupCount   = new HashMap<>();  // 订单 → 被取几次
        Map<Integer, Integer> deliveryCount = new HashMap<>();  // 订单 → 被送几次
        Map<Integer, Integer> pickupVehicle = new HashMap<>();  // 订单 → 由哪台车取

        int totalDistance = 0;
        int totalLate = 0;

        for (Route route : solution.getRoutes()) {

            Vehicle vehicle = vehicleById.get(route.getVehicleId());
            if (vehicle == null) {
                errors.add("路线引用了不存在的车: " + route.getVehicleId());
                continue;
            }

            List<Stop> stops = route.getStops();

            // 本条路线自己的账本：这台车取过哪些单
            Set<Integer> pickedOnThisRoute = new HashSet<>();

            for (int i = 0; i < stops.size(); i++) {

                Stop s = stops.get(i);

                // ② seq 必须从 1 连续
                int expected = i + 1;
                if (s.getSeq() != expected) {
                    errors.add("车" + route.getVehicleId() + " 第 " + expected
                            + " 站 seq=" + s.getSeq() + "，应为 " + expected);
                }

                Integer taskId = s.getTaskId();
                if (taskId == null) {
                    continue;                       // 充电站，没有订单
                }

                if (s.getAction() == Action.PICKUP) {
                    pickupCount.merge(taskId, 1, Integer::sum);
                    pickedOnThisRoute.add(taskId);
                    pickupVehicle.putIfAbsent(taskId, route.getVehicleId());

                } else if (s.getAction() == Action.DELIVERY) {
                    deliveryCount.merge(taskId, 1, Integer::sum);

                    // (a) 这台车之前取过这个单吗？
                    if (!pickedOnThisRoute.contains(taskId)) {
                        errors.add("订单" + taskId + " 在车" + route.getVehicleId()
                                + " 上没有先取件就送件");
                    }

                    // (b) 取这个单的是不是同一台车？
                    Integer pv = pickupVehicle.get(taskId);
                    if (pv == null) {
                        errors.add("订单" + taskId + " 只送件，没有任何车取过件");
                    } else if (pv != route.getVehicleId()) {
                        errors.add("订单" + taskId + " 由车" + pv + "取件，却由车"
                                + route.getVehicleId() + "送件");
                    }
                }
            }

            // ③ 物理可行性：交给 RouteEvaluator 重算
            RouteResult r = evaluator.evaluate(stops, startTime, vehicle);

            if (!r.isFeasible()) {
                errors.add("车" + route.getVehicleId() + " 不可行（超载或电量不足）");
            }
            if (r.getTotalDistance() != route.getTotalDistance()) {
                errors.add("车" + route.getVehicleId() + " 距离不一致：声明 "
                        + route.getTotalDistance() + "，实际 " + r.getTotalDistance());
            }

            totalDistance += r.getTotalDistance();
            totalLate += r.getLateCount();
        }

        // ④ 覆盖：每个订单恰好取一次、送一次
        for (Task t : taskById.values()) {
            int pc = pickupCount.getOrDefault(t.getId(), 0);
            int dc = deliveryCount.getOrDefault(t.getId(), 0);
            if (pc != 1) {
                errors.add("订单" + t.getId() + " 取件次数 " + pc + "（应为 1）");
            }
            if (dc != 1) {
                errors.add("订单" + t.getId() + " 送件次数 " + dc + "（应为 1）");
            }
        }

        // ⑤ metrics 一致性
        if (solution.getMetrics().getTotalDistance() != totalDistance) {
            errors.add("metrics.totalDistance=" + solution.getMetrics().getTotalDistance()
                    + "，实际 " + totalDistance);
        }
        if (solution.getMetrics().getLateCount() != totalLate) {
            errors.add("metrics.lateCount=" + solution.getMetrics().getLateCount()
                    + "，实际 " + totalLate);
        }

        return errors;
    }

    public boolean isValid(Solution solution) {
        return check(solution).isEmpty();
    }
}