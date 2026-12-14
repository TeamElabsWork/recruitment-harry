"use client";

import { useCallback } from "react";
import * as THREE from "three";

interface Props {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * An InstancedMesh whose matrices are applied in a ref callback, so they are
 * re-applied every time R3F constructs a new mesh (for example when the
 * quality tier changes and the geometry is rebuilt). A layout effect keyed on
 * the matrices alone would leave a rebuilt mesh with identity transforms.
 */
export function StaticInstances({ geometry, material, matrices, castShadow, receiveShadow }: Props) {
  const apply = useCallback(
    (im: THREE.InstancedMesh | null) => {
      if (!im) return;
      matrices.forEach((m, i) => im.setMatrixAt(i, m));
      im.count = matrices.length;
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.computeBoundingBox();
    },
    [matrices],
  );
  return (
    <instancedMesh
      key={`${geometry.uuid}-${material.uuid}-${matrices.length}`}
      ref={apply}
      args={[geometry, material, Math.max(1, matrices.length)]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}
