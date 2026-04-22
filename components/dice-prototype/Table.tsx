import { RigidBody, CuboidCollider } from "@react-three/rapier";

const TABLE_SIZE = 8;
const WALL_HEIGHT = 4;
const WALL_THICKNESS = 0.5;

export default function Table() {
  return (
    <group>
      {/* Table surface - fixed rigid body */}
      <RigidBody type="fixed" friction={0.8} restitution={0.2}>
        <CuboidCollider args={[TABLE_SIZE, 0.5, TABLE_SIZE]} position={[0, -0.5, 0]} />
        <mesh receiveShadow position={[0, -0.5, 0]}>
          <boxGeometry args={[TABLE_SIZE * 2, 1, TABLE_SIZE * 2]} />
          <meshStandardMaterial color="#3a2518" roughness={0.85} metalness={0.05} />
        </mesh>
      </RigidBody>

      {/* Invisible containment walls */}
      {/* Front wall (+Z) */}
      <RigidBody type="fixed" restitution={0.3}>
        <CuboidCollider
          args={[TABLE_SIZE, WALL_HEIGHT, WALL_THICKNESS]}
          position={[0, WALL_HEIGHT / 2, TABLE_SIZE + WALL_THICKNESS]}
        />
      </RigidBody>

      {/* Back wall (-Z) */}
      <RigidBody type="fixed" restitution={0.3}>
        <CuboidCollider
          args={[TABLE_SIZE, WALL_HEIGHT, WALL_THICKNESS]}
          position={[0, WALL_HEIGHT / 2, -(TABLE_SIZE + WALL_THICKNESS)]}
        />
      </RigidBody>

      {/* Right wall (+X) */}
      <RigidBody type="fixed" restitution={0.3}>
        <CuboidCollider
          args={[WALL_THICKNESS, WALL_HEIGHT, TABLE_SIZE]}
          position={[TABLE_SIZE + WALL_THICKNESS, WALL_HEIGHT / 2, 0]}
        />
      </RigidBody>

      {/* Left wall (-X) */}
      <RigidBody type="fixed" restitution={0.3}>
        <CuboidCollider
          args={[WALL_THICKNESS, WALL_HEIGHT, TABLE_SIZE]}
          position={[-(TABLE_SIZE + WALL_THICKNESS), WALL_HEIGHT / 2, 0]}
        />
      </RigidBody>
    </group>
  );
}
