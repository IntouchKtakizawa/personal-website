import { useThemeSpec } from "../../context";

/** Placeholder: replaced by the full scene. */
export default function EducationScene() {
  const spec = useThemeSpec();
  return (
    <mesh position={[0, 1, 0]}>
      <icosahedronGeometry args={[0.8, 1]} />
      <meshStandardMaterial color={spec.frame} roughness={0.5} />
    </mesh>
  );
}
