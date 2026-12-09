package com.campus.core.model;

/** 一个停靠点的动作类型。 */
public enum Action {
    PICKUP,     // 取件
    DELIVERY,   // 送件
    CHARGE;     // 充电（预留）

    @Override
    public String toString() {
        return name().toLowerCase();
    }
}