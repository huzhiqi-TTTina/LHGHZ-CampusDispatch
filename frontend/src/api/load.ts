import type { RoadNet } from '@/types/roadnet'

//public/roadnet.json的访问地址
const ROADNET_URL = `${import.meta.env.BASE_URL}roadnet.json`

//加载路网数据
export async function loadRoadNet(url: string = ROADNET_URL): Promise<RoadNet> {
    const res = await fetch(url)

    if(!res.ok){
        throw new Error(`路网请求失败: ${res.status} ${res.statusText} (${url})`)
    }

    let data: unknown
    try{
        data = await res.json()
    } catch {
        throw new Error(`路网不是合法的JSON (${url}),请检查文件是否在public/下`)
    }

    const net = assertRoadNet(data, url)
    
    if(import.meta.env.DEV){
        console.info(`[roadnet] ${net.network.nodes.length} 节点 / ${net.network.edges.length} 边`)
    }

    return net
}

function assertRoadNet(data: unknown, url: string): RoadNet {
    if(typeof data !== 'object' || data === null){
        throw new Error(`路网结构不对: 顶层不是对象(${url})`)
    }

    const network = (data as Record<string, unknown>).network
    if(typeof network !== 'object' || network === null){
        throw new Error(`路网结构不对: 缺少 network 对象 —— nodes/edges 必须装在 network 里面，不能平铺在顶层(${url})`)
    }

    const { nodes, edges } = network as { nodes?:unknown; edges?: unknown }

    if(!Array.isArray(nodes) || nodes.length < 2){
        throw new Error(`路网结构不对: network.nodes 不是数组，或少于 2 个节点(${url})`)
    }

    if (!Array.isArray(edges) || edges.length < 1) {
        throw new Error(`路网结构不对: network.edges 不是数组，或没有任何边（${url}）`)
    }

    return data as RoadNet
}