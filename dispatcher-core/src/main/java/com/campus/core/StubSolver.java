package com.campus.core;

import com.campus.core.model.Problem;
import com.campus.core.model.Solution;

/**
 * 占位实现：算法还没定，先返回"无解"。
 * 目的是让整条链路（读 → 算 → 写）能跑通。
 * 真正的算法做好后，替换掉这个类即可，接口不变。
 */
public class StubSolver implements Solver {

    @Override
    public Solution solve(Problem problem) {
        return Solution.infeasible();
    }
}