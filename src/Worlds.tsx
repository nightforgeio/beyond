import * as T from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type V = [number, number, number];
export function Box({
  p,
  s,
  c,
  lit = false,
}: {
  p: V;
  s: V;
  c: string;
  lit?: boolean;
}) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      {lit ? (
        <meshBasicMaterial color={c} />
      ) : (
        <meshStandardMaterial color={c} />
      )}
    </mesh>
  );
}
function Jelly({ p, s }: { p: V; s: number }) {
  const body = useRef<T.Group>(null!),
    tails = useRef<T.Mesh>(null!);
  const tubes = useMemo(
    () =>
      mergeGeometries(
        Array.from(
          { length: 25 },
          (_, j) =>
            new T.TubeGeometry(
              new T.CatmullRomCurve3(
                Array.from(
                  { length: 28 },
                  (_, k) =>
                    new T.Vector3(
                      0.69 * Math.cos(j * 42) +
                        0.094 * Math.sin(k + j) +
                        0.32 * Math.sin(0.2 * k),
                      -k * (0.061 + 0.05 * (1 + Math.cos(j * 133))),
                      0.69 * Math.sin(j * 42) + 0.12 * Math.cos(k + j),
                    ),
                ),
              ),
              52,
              j % 4 ? 0.009 : 0.038,
              5,
            ),
        ),
      ),
    [],
  );
  useFrame(({ clock }) => {
    let t = clock.elapsedTime * 0.8 + p[0];
    body.current.position.y = p[1] + 0.37 * Math.sin(t);
    body.current.scale.set(
      s * (1 + 0.08 * Math.sin(t * 2)),
      s * (1 - 0.08 * Math.sin(t * 2)),
      s,
    );
    tails.current.rotation.z = 0.14 * Math.sin(t);
    body.current.rotation.z = 0.25 * Math.cos(t * 0.4);
  });
  return (
    <group position={p} ref={body}>
      <mesh>
        <sphereGeometry args={[1, 64, 32, 0, Math.PI * 2, 0, 1.75]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={`varying vec3 N;varying vec2 u;void main(){u=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec3 N;varying vec2 u;void main(){float a=pow(1.-abs(normalize(N).z),2.)+pow(1.-u.y,10.)+.12*pow(abs(sin(u.x*62.83)),12.);gl_FragColor=vec4(mix(vec3(.37,.29,.96),vec3(1.8,1.1,1.6),a),.43+a);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
      <mesh ref={tails} geometry={tubes}>
        <meshBasicMaterial color="#ffa1f7" transparent opacity={0.65} />
      </mesh>
      <mesh scale={[0.57, 0.37, 0.54]}>
        <sphereGeometry />
        <meshBasicMaterial color="#fdbdff" transparent opacity={0.64} />
      </mesh>
    </group>
  );
}
function Aquarium() {
  return (
    <>
      <Jelly p={[-5, 3, -2]} s={1.65} />
      <Jelly p={[4, 3.65, 0]} s={1.4} />
      <Jelly p={[1.7, 2, -6]} s={0.72} />
      <Jelly p={[-2, 5, -9]} s={0.88} />
      <Box p={[0, -0.14, 0]} s={[6, 0.24, 4.2]} c="#393352" />
      <group position={[-1.65, 0.3, 0.22]} rotation-y={0.21}>
        <Box p={[0, 0, 0]} s={[1.91, 0.33, 3.17]} c="#503462" />
        <Box p={[0, 0.42, -1.55]} s={[1.9, 1, 0.12]} c="#584266" />
        <RoundedBox args={[1.86, 0.34, 3.1]} radius={0.13} position-y={0.28}>
          <meshStandardMaterial color="#ffdfeb" />
        </RoundedBox>
        {[-0.46, 0.46].map((x) => (
          <RoundedBox
            key={x}
            args={[0.87, 0.22, 0.61]}
            radius={0.1}
            position={[x, 0.52, -1.04]}
          >
            <meshStandardMaterial color="#ffeaff" />
          </RoundedBox>
        ))}
        <RoundedBox
          args={[1.94, 0.27, 2.15]}
          radius={0.12}
          position={[0, 0.43, 0.53]}
        >
          <meshStandardMaterial color="#9975b9" />
        </RoundedBox>
      </group>
      <Box p={[1.7, 0.31, 0.24]} s={[1, 0.65, 0.82]} c="#613756" />
      <Box p={[1.7, 0.91, 0.24]} s={[0.05, 0.6, 0.05]} c="#dca158" />
      <mesh position={[1.7, 1.26, 0.24]}>
        <cylinderGeometry args={[0.21, 0.35, 0.42]} />
        <meshBasicMaterial color="#fff4ae" />
      </mesh>
      <pointLight position={[1.7, 1.18, 0.54]} intensity={5} color="#ff9375" />
    </>
  );
}
function City() {
  const [geo, windows] = useMemo(() => {
    let blocks = [],
      windows = [];
    for (let i = 0; i < 350; i++) {
      let x = Math.sin(i * 62) * 24,
        z = 3 - ((i * 17.334) % 40),
        w = 0.45 + Math.random() * 1.55,
        y = Math.random() * 8 - 2 + Math.max(0, 5 - Math.abs(x));
      if (z > -17) {
        for (let j = 0; j < 22; j++) {
          if (Math.random() < 0.32) continue;
          windows.push(
            new T.PlaneGeometry(w * 0.69, 0.024).translate(
              x,
              y + 0.14 + j * 0.21,
              z + w * 0.5 + 0.005,
            ),
          );
        }
      }
      blocks.push(
        new T.BoxGeometry(w, 16, w).translate(x, y + 8, z),
        new T.BoxGeometry(w * 0.65, 0.39, w * 0.65).translate(x, y - 0.19, z),
        new T.BoxGeometry(0.05, 1.8, 0.05).translate(x, y - 0.9, z),
      );
    }
    return [mergeGeometries(blocks), mergeGeometries(windows)];
  }, []);
  return (
    <>
      <mesh geometry={windows}>
        <meshBasicMaterial color="#ffd09f" />
      </mesh>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#654662" />
      </mesh>
      <Box p={[0, -0.12, 0]} s={[3, 0.23, 4]} c="#cb9ba4" />
      <mesh rotation-x={-Math.PI / 2} position-y={-2}>
        <planeGeometry args={[160, 160]} />
        <shaderMaterial
          vertexShader={`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 p;void main(){vec2 q=p*.52;float a=.0;float w=.48;for(int i=1;i<7;i++){q=mat2(1.84,-1.15,1.15,1.84)*q+sin(q.yx);a+=w*sin(q.x)*sin(q.y);w*=.6;}gl_FragColor=vec4(mix(vec3(.89,.45,.65),vec3(1.,.87,.84),.56+.95*a),1.);}`}
        />
      </mesh>
    </>
  );
}
function Silence() {
  const stairs = useMemo(() => {
    let g = [];
    for (let i = 0; i < 25; i++) {
      let x = i ? Math.sin(i * 31) * 13 : 0,
        z = i ? -(i % 8) * 3 : 3;
      for (let k = 0; k < 50; k++) {
        const theta = i ? i * 17 : 0,
          px = x - k * 0.35 * Math.sin(theta),
          pz = z - k * 0.35 * Math.cos(theta);
        if (i && pz > -1.3 && Math.abs(px) < 2.35) continue;
        if (pz > 5) continue;
        g.push(
          new T.BoxGeometry(2, 1, 0.36)
            .rotateY(theta)
            .translate(px, (i ? (i % 6) - 4 : -1.5) - 0.51 + k * 0.175, pz),
        );
      }
    }
    return mergeGeometries(g);
  }, []);
  return (
    <>
      <mesh geometry={stairs} castShadow receiveShadow>
        <meshStandardMaterial color="#98958f" />
      </mesh>
      <Box p={[0, -0.26, 1]} s={[3, 0.5, 4]} c="#ada89f" />
    </>
  );
}
function Space() {
  return (
    <>
      <mesh position-y={-1.5} scale={[4, 1.8, 3]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial flatShading color="#352140" />
      </mesh>
      <mesh position={[-6, 3, -6]}>
        <sphereGeometry args={[2.3, 48, 32]} />
        <meshStandardMaterial color="#ee817b" />
      </mesh>
      <mesh position={[-6, 3, -6]} rotation={[1.34, 0.32, 0]}>
        <ringGeometry args={[2.7, 3.64, 96]} />
        <meshBasicMaterial
          side={T.DoubleSide}
          color="#ffc699"
          transparent
          opacity={0.5}
        />
      </mesh>
      <pointLight color="#ff1488" position={[0, 1, 1]} intensity={10} />
    </>
  );
}
export default function Worlds({ id }: { id: number }) {
  return id === 1 ? (
    <Aquarium />
  ) : id === 2 ? (
    <City />
  ) : id === 3 ? (
    <Silence />
  ) : (
    <Space />
  );
}
