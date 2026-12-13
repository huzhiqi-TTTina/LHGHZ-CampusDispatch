import * as THREE from 'three'
import type { SceneLayer } from './types'
import { ROAD } from './palette'
import type { RoadNet } from '../types/roadnet'

export function createRoad(net: RoadNet):SceneLayer{
    const {nodes, edges} = net.network;
    const positions: number[] = [];
    const indices: number[] = [];
    
    for(const edge of edges){
        const g = edge.geometry;
        const hw = edge.width / 2 * ROAD.WIDTH_SCALE;// 半宽，不是全宽

        for(let i = 1;i < g.length; i++){
            const a = g[i-1];
            const b = g[i];
            if(!a || !b) continue;

            //负号原因：数据里y向上；three里z朝屏幕外 → z = -y
            const ax = a[0];
            const az = -a[1];
            const bx = b[0];
            const bz = -b[1];

            const dx = bx - ax;
            const dz = bz - az;
            const len = Math.hypot(dx, dz);
            if(len < 1e-6) continue; //重合点，跳过避免除零

            //单位方向
            const ux = dx / len;
            const uz = dz / len;
            //左法线（把方向逆时针转90度）
            const nx = -uz;
            const nz = ux;

            //两端各延长hw：相邻段落自然重叠
            const ax2 = ax - ux * hw;
            const az2 = az - uz * hw;
            const bx2 = bx + ux * hw;
            const bz2 = bz + uz * hw;

            const base = positions.length / 3;

            // 起点左 / 起点右 / 终点左 / 终点右
            positions.push(
                ax2 + nx * hw, ROAD.Y,az2 + nz * hw,
                ax2 - nx * hw, ROAD.Y, az2 - nz * hw,
                bx2 + nx * hw, ROAD.Y, bz2 + nz * hw,
                bx2 - nx * hw, ROAD.Y, bz2 - nz * hw
            )
            indices.push(
                base, base + 2, base +1,
                base + 1, base + 2,base +3
            )

        }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeo.setIndex(indices);

    // MeshBasicMaterial 不吃光照，所以不需要 computeVertexNormals()
    // DoubleSide：三角形绕序错了也照样显示
    const roadMat = new THREE.MeshStandardMaterial({
        color: ROAD.COLOR,
        side: THREE.DoubleSide,
    });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(roadGeo, roadMat));

    // ---------- 路口圆盘 ----------
    // 半径取连着该节点最宽的那条路的半宽：断头节点(只连支路)半径 2
    const maxHalfWidth = new Map<number, number>();
    for(const e of edges){
        const hw = e.width / 2 * ROAD.WIDTH_SCALE;
        maxHalfWidth.set(e.from, Math.max(maxHalfWidth.get(e.from) ?? 0, hw));
        maxHalfWidth.set(e.to, Math.max(maxHalfWidth.get(e.to) ?? 0, hw));
    }
    const discGeo = new THREE.CircleGeometry(1, 12);// 设圆盘半径1，分段数为12
    discGeo.rotateX(-Math.PI/2);// 使圆片躺平朝上
    const discMat = new THREE.MeshStandardMaterial({ color: ROAD.COLOR});

    for(const n of nodes){
        const disc = new THREE.Mesh(discGeo, discMat)
        disc.scale.setScalar(maxHalfWidth.get(n.id) ?? ROAD.JUNCTION_R)
        disc.position.set(n.x, ROAD.Y, -n.y)
        group.add(disc)
    }

    if (import.meta.env.DEV) {
        console.info(
        `[road] ${edges.length} 条边 → 顶点 ${positions.length / 3} / 三角形 ${indices.length / 3}；` +
            `路口 ${nodes.length}`,
        )
    }

    return {
        object: group,
        dispose() {
            //圆盘共用同一个geometry / material，只需释放一次
            roadGeo.dispose();
            roadMat.dispose();
            discGeo.dispose();
            discMat.dispose();
        }
    }
}