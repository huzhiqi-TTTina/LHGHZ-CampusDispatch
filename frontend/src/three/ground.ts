import * as THREE from 'three'
import type { SceneLayer } from './types'

export interface GroundOptions {
  // 贴图路径，默认草地
  textureUrl?: string;
  // 平面长和宽（单位）
  length?: number;
  width?: number;
  // 一张贴图覆盖多少世界单位
  tileSize?: number;
}

export function createGround(renderer: THREE.WebGLRenderer, options: GroundOptions = {}): SceneLayer {
  const {
    textureUrl = '/models/grass_field/textures/grassland_texture.png',
    width = 800,
    length = width,
    tileSize = 20,
  } = options;

  // 纹理
  const texture = new THREE.TextureLoader().load(textureUrl);
  texture.colorSpace = THREE.SRGBColorSpace;  //设置为SRGB的颜色空间
  //允许草地材质平铺
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  //设置平铺次数
  texture.repeat.set(width / tileSize, length / tileSize);
  // 各向异性过滤处理，斜面更清晰
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // 创建几何体和材质
  const geometry = new THREE.PlaneGeometry(width, length);
  const material = new THREE.MeshBasicMaterial({ map: texture });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.name = 'ground';

  return {
    object: mesh,
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  }
}