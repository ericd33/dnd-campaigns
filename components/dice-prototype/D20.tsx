import { useRef, useMemo, useCallback, useEffect } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";

interface D20Props {
  onResult: (value: number) => void;
  onSettled: () => void;
}

export default function D20({ onResult, onSettled }: D20Props) {
  const { scene } = useGLTF("/3d-assets/d20.glb");
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const settleFrames = useRef(0);
  const hasSettled = useRef(false);
  const hasAppliedImpulse = useRef(false);
  const faceNormals = useRef<THREE.Vector3[]>([]);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  // Stable random rotation (computed once per mount, not per render)
  const initialRotation = useMemo<[number, number, number]>(() => [
    Math.random() * Math.PI * 2,
    Math.random() * Math.PI * 2,
    Math.random() * Math.PI * 2,
  ], []);

  // Compute face normals from the mesh geometry on mount
  useEffect(() => {
    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      if (faceNormals.current.length > 0) return;

      const geometry = child.geometry;
      const positionAttr = geometry.getAttribute("position");
      const indexAttr = geometry.getIndex();
      if (!positionAttr) return;

      const normals: THREE.Vector3[] = [];
      const v0 = new THREE.Vector3();
      const v1 = new THREE.Vector3();
      const v2 = new THREE.Vector3();

      const triCount = indexAttr
        ? indexAttr.count / 3
        : positionAttr.count / 3;

      for (let i = 0; i < triCount; i++) {
        const i0 = indexAttr ? indexAttr.getX(i * 3) : i * 3;
        const i1 = indexAttr ? indexAttr.getX(i * 3 + 1) : i * 3 + 1;
        const i2 = indexAttr ? indexAttr.getX(i * 3 + 2) : i * 3 + 2;

        v0.fromBufferAttribute(positionAttr, i0);
        v1.fromBufferAttribute(positionAttr, i1);
        v2.fromBufferAttribute(positionAttr, i2);

        const edge1 = new THREE.Vector3().subVectors(v1, v0);
        const edge2 = new THREE.Vector3().subVectors(v2, v0);
        normals.push(new THREE.Vector3().crossVectors(edge1, edge2).normalize());
      }

      // Group triangles by similar normals (handles subdivided meshes)
      const groups: THREE.Vector3[] = [];
      for (const normal of normals) {
        const existing = groups.find((g) => g.dot(normal) > 0.95);
        if (!existing) {
          groups.push(normal.clone());
        }
      }

      faceNormals.current = groups;
    });
  }, [clonedScene]);

  const applyRollImpulse = useCallback(() => {
    const rb = rigidBodyRef.current;
    if (!rb || hasAppliedImpulse.current) return;
    hasAppliedImpulse.current = true;

    rb.applyImpulse(
      {
        x: (Math.random() - 0.5) * 8,
        y: 4 + Math.random() * 3,
        z: (Math.random() - 0.5) * 8,
      },
      true,
    );
    rb.applyTorqueImpulse(
      {
        x: (Math.random() - 0.5) * 6,
        y: (Math.random() - 0.5) * 6,
        z: (Math.random() - 0.5) * 6,
      },
      true,
    );
  }, []);

  useFrame(() => {
    const rb = rigidBodyRef.current;
    if (!rb || hasSettled.current) return;

    if (!hasAppliedImpulse.current) {
      applyRollImpulse();
      return;
    }

    const linVel = rb.linvel();
    const angVel = rb.angvel();
    const linSpeed = Math.sqrt(linVel.x ** 2 + linVel.y ** 2 + linVel.z ** 2);
    const angSpeed = Math.sqrt(angVel.x ** 2 + angVel.y ** 2 + angVel.z ** 2);

    if (linSpeed < 0.05 && angSpeed < 0.05) {
      settleFrames.current++;
    } else {
      settleFrames.current = 0;
    }

    if (settleFrames.current >= 30) {
      hasSettled.current = true;

      const normals = faceNormals.current;
      if (normals.length === 0) {
        onResult(Math.floor(Math.random() * 20) + 1);
      } else {
        const rotation = rb.rotation();
        const quat = new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
        const up = new THREE.Vector3(0, 1, 0);

        let bestDot = -Infinity;
        let bestIndex = 0;
        for (let i = 0; i < normals.length; i++) {
          const worldNormal = normals[i].clone().applyQuaternion(quat);
          const dot = worldNormal.dot(up);
          if (dot > bestDot) {
            bestDot = dot;
            bestIndex = i;
          }
        }
        onResult((bestIndex % 20) + 1);
      }

      onSettled();
    }
  });

  return (
    <RigidBody
      ref={rigidBodyRef}
      position={[0, 6, 0]}
      rotation={initialRotation}
      colliders={false}
      restitution={0.3}
      friction={0.6}
      ccd
      linearDamping={0.3}
      angularDamping={0.2}
    >
      <CuboidCollider args={[0.55, 0.55, 0.55]} />
      <primitive object={clonedScene} scale={0.6} />
    </RigidBody>
  );
}

useGLTF.preload("/3d-assets/d20.glb");
