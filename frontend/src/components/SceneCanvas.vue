<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
//导入three.js库
import * as THREE from 'three'
//导入OrbitControls.js库，用于实现鼠标控制相机的功能，即轨道控制器
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
//导入调色板
import { DERIVED, WORLD, SUN } from '@/three/palette'
//导入地面
import { createGround } from '@/three/ground';
//导入路网
import { createRoad } from '@/three/road';
//导入天空
import { createSky } from '@/three/sky';
//导入场景加载器
import type { SceneLayer } from '@/three/types';
//导入路网结构
import type { RoadNet } from '@/types/roadnet';


const props = withDefaults(
    defineProps<{
        groundWidth?: number;
        groundLength?: number;
        textureUrl?: string;
        tileSize?: number;
        roadnet: RoadNet;
    }>(),
    {
        groundWidth: WORLD.GROUND_W,
        groundLength: WORLD.GROUND_L,
        textureUrl: '/models/grass_field/textures/grassland_texture.png',
        tileSize: WORLD.TILE,
    },
)
//用于场景首帧渲染时发送成功渲染的信号，可以作为后续“加载过程结束”的提示
const emit = defineEmits<{ ready: [] }>()

const stage = ref<HTMLDivElement | null>(null);

let cleanup: (() => void) | null = null;

let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
    const elem = stage.value;
    if(!elem) return;
    const width = elem.clientWidth;
    const height = elem.clientHeight;

    //------------创建场景------------
    const scene = new THREE.Scene();
    
    //------------创建相机------------
    const camera = new THREE.PerspectiveCamera(
    DERIVED.CAM_FOV,   //视角
    width / height,   //宽高比
    DERIVED.CAM_NEAR,   //近裁剪面/近平面（最近能看到什么）
    DERIVED.CAM_FAR   //远裁剪面/远平面（最远能看到什么）
    );
    //设置相机位置
    const halfDiag = Math.hypot(props.groundWidth, props.groundLength) / 2
    const fitDist = halfDiag / Math.sin(((DERIVED.CAM_FOV * Math.PI) / 180) / 2)
    camera.position.set(fitDist * 0.1, fitDist * 0.1, fitDist * 0.1)
    camera.lookAt(0,0,0);

    //------------创建渲染器------------
    const renderer = new THREE.WebGLRenderer({antialias: true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    // 开启电影级色调映射，让过亮的部分滚落成颜色，而不是截成死白
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.7;
    renderer.setSize(width, height);//设置渲染器大小
    elem.appendChild(renderer.domElement);   //将渲染器添加到页面中

    //------------添加世界坐标系辅助器------------
    scene.add(new THREE.AxesHelper(100));
    //x轴为红色，y轴为绿色，z轴为蓝色

    //------------添加轨道控制器------------
    const controls = new OrbitControls(camera, renderer.domElement);
    //设置轨道控制器的阻尼，让控制器更有真实感
    controls.enableDamping = true;
    //设置阻尼系数
    controls.dampingFactor = 0.1;
    //水平移动
    controls.screenSpacePanning = false;
    //控制器移动距离范围
    controls.minDistance = DERIVED.MIN_DIST
    controls.maxDistance = DERIVED.MAX_DIST
    //设置鼠标操作
    controls.mouseButtons = {
    LEFT: THREE.MOUSE.PAN,   //左键移动
    MIDDLE: THREE.MOUSE.DOLLY,   //中键缩放
    RIGHT: THREE.MOUSE.ROTATE, //右键旋转
    };
    //防止视角进入草地下方
    controls.maxPolarAngle = THREE.MathUtils.degToRad(88)

    //------------图层添加------------
    const layers: SceneLayer[] = [
        createGround(renderer, {
            width: props.groundWidth,
            length: props.groundLength,
            textureUrl: props.textureUrl,
            tileSize: props.tileSize,
        }),
        createRoad(props.roadnet),
        createSky(camera, {
            size: DERIVED.SKY_SIZE,
            elevation: SUN.ELEVATION,
            azimuth: SUN.AZIMUTH,
        }),
    ]
    layers.forEach((layer)=>{
        scene.add(layer.object)
    })
    
    //------------渲染循环------------
    //通过时间来调用渲染，而不是帧数
    let prevTime = performance.now();
    let firstFrame = true;

    renderer.setAnimationLoop((time) => {
        const dt = (time - prevTime) / 1000;
        prevTime = time;

        controls.update();
        layers.forEach((layer)=>layer.update?.(dt, time/1000));
        renderer.render(scene, camera);

        if (firstFrame) {
            firstFrame = false
            emit('ready')
        }
    })

    // ---------- 8. 尺寸自适应 ----------
    const resize = () => {
        const w = elem.clientWidth
        const h = elem.clientHeight
        if (!w || !h) return // 容器被隐藏（display:none）时跳过
        camera.aspect = w / h
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(w, h)
    }
    resize();
    //窗口尺寸变化则重新计算
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(elem);

    //------------清除释放------------
    cleanup = () => {
        resizeObserver?.disconnect()  //断开窗口自适应连接
        renderer.setAnimationLoop(null); //停止循环
        controls.dispose(); //释放鼠标事件
        layers.forEach((layer)=>{
            scene.remove(layer.object);
            layer.dispose();
        });
        renderer.dispose(); // 释放WebGL上下文
        renderer.domElement.remove(); // 从DOM去掉canvas
    }
})
onBeforeUnmount(() => {
    cleanup?.();
    cleanup = null;
})
</script>

<template>
    <div ref="stage" class="stage"></div>
</template>

<style scoped>
.stage {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>