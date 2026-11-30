import type * as THREE from 'three'

/**
 * 场景中的一个“图层”：一个独立的 3D 内容单元（地面、路网、车辆……）
 * 容器组件统一管理它们的挂载、逐帧更新和释放
 */
export interface SceneLayer {
  // 挂到场景里的根对象
  object: THREE.Object3D;

  // 每帧更新，不需要就不实现
  update?(dt: number, elapsed: number): void;

  // 释放自己占用的 GPU 资源
  dispose(): void;
}