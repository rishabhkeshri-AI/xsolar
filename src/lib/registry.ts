import * as THREE from 'three';

/** World objects of selectable bodies, used by the camera rig to follow/focus. */
export const bodyRegistry = new Map<string, THREE.Object3D>();

export function registerBody(id: string, obj: THREE.Object3D | null, radius: number) {
  if (!obj) { bodyRegistry.delete(id); return; }
  obj.userData.radius = radius;
  bodyRegistry.set(id, obj);
}
