package com.campus.core;

import com.campus.core.eval.RouteEvaluator;
import com.campus.core.eval.RouteResult;
import com.campus.core.graph.DistanceMatrix;
import com.campus.core.graph.Graph;
import com.campus.core.model.Action;
import com.campus.core.model.Settings;
import com.campus.core.model.Stop;
import com.campus.core.model.Task;
import com.campus.core.model.Vehicle;

import java.util.List;

public class Main {
    public static void main(String[] args) {

        // ① 建图：2×2 网格
        Graph g = new Graph();
        g.addUndirectedEdge(0, 1, 12, 10);
        g.addUndirectedEdge(2, 3, 12, 10);
        g.addUndirectedEdge(0, 2, 12, 10);
        g.addUndirectedEdge(1, 3, 12, 10);

        DistanceMatrix dm = new DistanceMatrix(g, 3);

        // ② 设置和一个订单
        Settings settings = new Settings(2, 800);
        Task task = new Task(1, 1, 3, 3, 510);
        List<Task> tasks = List.of(task);

        // ③ 评估器
        RouteEvaluator evaluator = new RouteEvaluator(dm, settings, tasks);

        // ④ 路线：从 0 出发 → 1 号点取件 → 3 号点送件
        List<Stop> stops = List.of(
                new Stop(1, 1, Action.PICKUP,   1, 0),
                new Stop(2, 3, Action.DELIVERY, 1, 0)
        );

        // ⑤ 车：1 号车，停在 0 号点，载重 20，满电
        Vehicle vehicle = new Vehicle(1, 0, 20, 100);

        // ⑥ 算
        RouteResult r = evaluator.evaluate(stops, 480, vehicle);

        // ⑦ 打印
        System.out.println(r);
        System.out.println("arrivals         = " + r.getArrivals());
        System.out.println("totalDistance    = " + r.getTotalDistance());
        System.out.println("lateCount        = " + r.getLateCount());
        System.out.println("remainingBattery = " + r.getRemainingBattery());
        System.out.println("feasible         = " + r.isFeasible());
    }
}