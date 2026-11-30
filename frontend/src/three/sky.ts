import * as THREE from 'three'
//导入three自带的天空盒
import { Sky } from 'three/examples/jsm/objects/Sky.js'
import type { SceneLayer } from './types'

export interface SkyOptions {
    // 天空盒边长
    size?: number;
    // 太阳仰角（度）
    elevation?: number;
    // 太阳方位角（度）
    azimuth?: number;
    //太阳速度
    sunSpeed?: number;
    // 浑浊度：越小越清晰
    turbidity?: number;
    // 瑞利散射强度：越大天空越蓝
    rayleigh?: number;
    // 米氏散射强度：太阳周围的白色光晕，越小越干净
    mieCoefficient?: number;
    // 云量：0~1，0则无云
    cloudCoverage?: number;
    // 云飘动速度
    cloudSpeed?: number;
    // 是否显示太阳圆盘
    showSunDisc?: boolean;
}

// Sky的uniform清单：写成固定字段的类型
type SkyUniforms = {
  turbidity: THREE.IUniform<number>;
  rayleigh: THREE.IUniform<number>;
  mieCoefficient: THREE.IUniform<number>;
  mieDirectionalG: THREE.IUniform<number>;
  cloudCoverage: THREE.IUniform<number>;
  cloudSpeed: THREE.IUniform<number>;
  cloudDensity: THREE.IUniform<number>;
  cloudElevation: THREE.IUniform<number>;
  showSunDisc: THREE.IUniform<number>;
  time: THREE.IUniform<number>;
  sunPosition: THREE.IUniform<THREE.Vector3>;
}

export function createSky(camera : THREE.Camera, options: SkyOptions = {}): SceneLayer{
    const {
        size = 4000,
        elevation = 18,
        azimuth = 135,
        sunSpeed = 0,
        turbidity = 5,
        rayleigh = 1,
        mieCoefficient = 0.008,
        cloudCoverage = 0.3,
        cloudSpeed = 0.00004,
        showSunDisc = true,
    } = options;

    const sky = new Sky();
    sky.name = 'sky';
    sky.scale.setScalar(size);
    sky.frustumCulled = false;
    sky.renderOrder = -1;

    const material = sky.material as THREE.ShaderMaterial;
    material.depthTest = false;
    material.depthWrite = false;

    const u = material.uniforms as unknown as SkyUniforms;
    u.turbidity.value = turbidity;
    u.rayleigh.value = rayleigh;
    u.mieCoefficient.value = mieCoefficient;
    u.mieDirectionalG.value = 0.4;
    u.cloudCoverage.value = cloudCoverage;
    u.cloudSpeed.value = cloudSpeed;
    u.showSunDisc.value = showSunDisc ? 1 : 0;
    
    //太阳半径
    const SUN_RADIUS = 450000;
    // 由仰角/方位角算出太阳方向（半径取 450000，仅为对齐shader里的vSunfade计算）
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const baseTheta = THREE.MathUtils.degToRad(azimuth);
    u.sunPosition.value.setFromSphericalCoords(SUN_RADIUS, phi, baseTheta);

    return {
        object: sky,
        update(_dt, elapsed){
            u.time.value = elapsed;
            sky.position.copy(camera.position);

            if (sunSpeed !== 0) {
            // 方位角匀速转，仰角保持不变
                const theta = baseTheta + THREE.MathUtils.degToRad(sunSpeed * elapsed);
                u.sunPosition.value.setFromSphericalCoords(SUN_RADIUS, phi, theta);
            }
        },
        dispose(){
            sky.geometry.dispose();
            material.dispose();
        }
    }
}