//声明一个节点：路口/尽头
export interface RoadNode{
  id: number;
  x: number;
  y: number;
}

//声明一条路段：连接两个节点的道路
export type Point = [number, number];
export interface RoadEdge{
    id:string; from: number; to: number;
    dist: number; time: number; width: number;
    geometry: Point[]; //路段几何点集
}

//充电桩(暂时为空)
export interface Station{ id:number; node:number }

//路网数据结构
export interface RoadNet{
    network: { nodes: RoadNode[]; edges: RoadEdge[] };
    stations: Station[];
}