//注意，世界尺度规定：1 单位 = 1 米
export const WORLD = {
    //场地尺寸
    GROUND_W: 1600,
    GROUND_L: 1600,
    //路网尺寸
    NET_W: 108,
    NET_H: 48,
    NET_GAP: 12,
    //草图覆盖米数
    TILE: 20,
}as const;

//太阳位置：天空和光照共用，保证阴影方向一致
export const SUN = {
    //仰角（度）0=贴地平线（黄昏红），90=正头顶（正午白）
    ELEVATION: 18,
    //方位角（度）0°沿 +Z，逆时针转
    AZIMUTH: 135,
} as const;

export const DERIVED = {
    CAM_FOV: 45,
    //近裁剪
    CAM_NEAR: 1,
    //远裁剪
    CAM_FAR: WORLD.GROUND_W * 4,
    //控制器最大距离
    MAX_DIST: WORLD.GROUND_W * 2,
    //控制器最小距离
    MIN_DIST: 5,
    //天空大小
    SKY_SIZE: WORLD.GROUND_W * 0.1,
}as const;

export const ROAD = {
    Y: 0.5,
    JUNCTION_R: 4,
    WIDTH_SCALE: 1,
    COLOR: 0x4a4f55
}as const;