package com.campus.core;

import com.campus.core.model.Problem;
import com.campus.core.model.Solution;

/**
 * 算法模块对外的唯一入口。
 * 不依赖 Spring、不依赖数据库、不读写文件。
 */
public interface Solver {

    /**
     * 求解一道题。
     *
     * @param problem 输入算例
     * @return 解；无解时返回 Solution.infeasible()
     */
    Solution solve(Problem problem);
}