package com.campus.core;

import com.campus.core.eval.FeasibilityChecker;
import com.campus.core.eval.RouteEvaluator;
import com.campus.core.eval.RouteResult;
import com.campus.core.graph.Dijkstra;
import com.campus.core.graph.DistanceMatrix;
import com.campus.core.graph.Graph;
import com.campus.core.io.ProblemReader;
import com.campus.core.io.SolutionWriter;
import com.campus.core.model.Action;
import com.campus.core.model.Edge;
import com.campus.core.model.Metrics;
import com.campus.core.model.Node;
import com.campus.core.model.Problem;
import com.campus.core.model.Settings;
import com.campus.core.model.Solution;
import com.campus.core.model.Stop;
import com.campus.core.model.Task;
import com.campus.core.model.Vehicle;

import java.util.List;

public class Main {

    public static void main(String[] args) throws Exception {
        testDijkstra();
        testDistanceMatrix();
        testRouteEvaluator();
        testEndToEnd();
        testFeasibilityChecker();
    }

    /** 测试 1：Dijkstra —— 绕路比直达更短 */
    private static void testDijkstra() {
        System.out.println("=== 测试 1: Dijkstra ===");

        Graph g = new Graph();
        g.addUndirectedEdge(0, 1, 100, 1);
        g.addUndirectedEdge(0, 2, 10, 1);
        g.addUndirectedEdge(2, 1, 10, 1);

        int d = new Dijkstra(g).shortestDistance(0, 1);
        System.out.println("0→1 = " + d + "（期望 20）");
    }

    /** 测试 2：DistanceMatrix —— 2x2 网格的距离表 */
    private static void testDistanceMatrix() {
        System.out.println("=== 测试 2: DistanceMatrix ===");

        Graph g = new Graph();
        g.addUndirectedEdge(0, 1, 12, 10);
        g.addUndirectedEdge(2, 3, 12, 10);
        g.addUndirectedEdge(0, 2, 12, 10);
        g.addUndirectedEdge(1, 3, 12, 10);

        DistanceMatrix dm = new DistanceMatrix(g, 3);
        System.out.println("0→0 = " + dm.distance(0, 0) + "（期望 0）");
        System.out.println("0→1 = " + dm.distance(0, 1) + "（期望 12）");
        System.out.println("0→3 = " + dm.distance(0, 3) + "（期望 24）");
        System.out.println("2→1 = " + dm.distance(2, 1) + "（期望 24）");
    }

    /** 测试 3：RouteEvaluator —— 两站路线的评估 */
    private static void testRouteEvaluator() {
        System.out.println("=== 测试 3: RouteEvaluator ===");

        Graph g = new Graph();
        g.addUndirectedEdge(0, 1, 12, 10);
        g.addUndirectedEdge(2, 3, 12, 10);
        g.addUndirectedEdge(0, 2, 12, 10);
        g.addUndirectedEdge(1, 3, 12, 10);
        DistanceMatrix dm = new DistanceMatrix(g, 3);

        Settings settings = new Settings(120, 800);
        Task task = new Task(1, 1, 3, 3, 30600);

        RouteEvaluator evaluator = new RouteEvaluator(dm, settings, List.of(task));

        List<Stop> stops = List.of(
                new Stop(1, 1, Action.PICKUP,   1, 0),
                new Stop(2, 3, Action.DELIVERY, 1, 0));

        Vehicle vehicle = new Vehicle(1, 0, 20, 100);
        RouteResult r = evaluator.evaluate(stops, 28800, vehicle);

        System.out.println(r);
        System.out.println("arrivals = " + r.getArrivals() + "（期望 [28810, 28940]）");
    }

    /** 测试 4：端到端 —— 读 problem.json → 求解 → 写 solution.json */
    private static void testEndToEnd() throws Exception {
        System.out.println("=== 测试 4: 端到端 ===");

        Problem problem = new ProblemReader().read("problem.json");
        System.out.println("读到: " + problem);

        Solver solver = new StubSolver();
        Solution solution = solver.solve(problem);
        System.out.println("求解: " + solution);

        new SolutionWriter().write(solution, "solution.json");
        System.out.println("已写入 solution.json");
    }

    /** 测试 5：FeasibilityChecker —— 空解应该报出所有漏单 */
    private static void testFeasibilityChecker() throws Exception {
        System.out.println("=== 测试 5: FeasibilityChecker ===");

        Problem problem = new ProblemReader().read("problem.json");

        Graph g = new Graph();
        for (Edge e : problem.getNetwork().getEdges()) {
            g.addUndirectedEdge(e.getFrom(), e.getTo(), e.getDist(), e.getTime());
        }

        int maxId = 0;
        for (Node n : problem.getNetwork().getNodes()) {
            maxId = Math.max(maxId, n.getId());
        }
        DistanceMatrix dm = new DistanceMatrix(g, maxId);

        FeasibilityChecker checker = new FeasibilityChecker(
                dm, problem.getSettings(), problem.getTasks(),
                problem.getVehicles(), 28800);

        // 空解：一条路线都没有
        Solution empty = new Solution(true, List.of(), new Metrics(0, 0, 0));
        List<String> errs = checker.check(empty);

        System.out.println("违规数: " + errs.size() + "（期望 40 = 20 单 × 取送各 1 条）");
        for (int i = 0; i < Math.min(4, errs.size()); i++) {
            System.out.println("  " + errs.get(i));
        }
    }
}