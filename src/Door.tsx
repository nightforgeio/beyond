import * as T from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
export const travel = {
  move: 0,
  turn: 0,
  open: 0,
  x: 0,
  y: 0,
  dragX: 0,
  dragY: 0,
};
function wood() {
  let c = document.createElement("canvas");
  c.width = 384;
  c.height = 768;
  let ctx = c.getContext("2d")!;
  ctx.fillStyle = "#181817";
  ctx.fillRect(0, 0, 384, 768);
  for (let i = 0; i < 5000; i++) {
    let x = Math.random() * 384,
      y = Math.random() * 768;
    ctx.strokeStyle = Math.random() < 0.5 ? "#ffffff0a" : "#00000032";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y + 72, x, y + Math.random() * 260);
    ctx.stroke();
  }
  let m = new T.CanvasTexture(c);
  m.colorSpace = T.SRGBColorSpace;
  return m;
}
export default function Door({
  portal,
  id,
}: {
  portal: T.Texture | null;
  id: number;
}) {
  const hinge = useRef<T.Group>(null!),
    lever = useRef<T.Group>(null!);
  const texture = useMemo(wood, []),
    vending = id === 4;
  useFrame(() => {
    hinge.current.rotation.y = portal ? travel.open * -1.53 : 0;
    lever.current.rotation.z = portal ? travel.turn * 0.68 : 0;
  });
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color = "",
    light = false,
  ) {
    return (
      <mesh position={[x, y, z]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        {light ? (
          <meshBasicMaterial color={color} />
        ) : (
          <meshStandardMaterial
            fog={false}
            color={color || "white"}
            map={color ? null : texture}
            roughness={0.52}
          />
        )}
      </mesh>
    );
  }
  return (
    <group>
      {portal && (
        <mesh position={[0, 1.3, -0.08]}>
          <planeGeometry args={[1.28, 2.7]} />
          <shaderMaterial
            uniforms={{ image: { value: portal } }}
            vertexShader={`varying vec4 screen;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);screen=gl_Position;}`}
            fragmentShader={`varying vec4 screen;uniform sampler2D image;void main(){gl_FragColor=texture2D(image,.5+.5*screen.xy/screen.w);}`}
          />
        </mesh>
      )}
      {[-1, 1].map((s) => (
        <group key={s}>
          {block(s * 0.65, 1.3, 0, 0.098, 2.7, 0.21, vending ? "#be195c" : "")}
          {block(
            s * 0.692,
            1.3,
            0.105,
            0.035,
            2.7,
            0.055,
            vending ? "#ff97db" : "#262522",
            vending,
          )}
          {block(s * 0.618, 1.3, 0.11, 0.022, 2.7, 0.035, "#0c0c0c")}
        </group>
      ))}
      {block(0, 2.64, 0, 1.42, 0.107, 0.23)}
      {block(0, 2.7, 0, 1.46, 0.045, 0.26, "#242320")}
      <group ref={hinge} position={[-0.603, 0, 0]}>
        <group position-x={0.603}>
          {block(0, 1.28, 0, 1.204, 2.61, 0.112, vending ? "#be1b63" : "")}
          {vending ? (
            <>
              {block(-0.1, 1.58, 0.07, 0.87, 1.63, 0.06, "#8b4398")}
              {block(0, 2.42, 0.1, 1.04, 0.16, 0.04, "#fff6dd", true)}
              {Array.from({ length: 4 }, (_, i) => (
                <group key={i}>
                  {block(
                    -0.1,
                    0.82 + i * 0.37,
                    0.13,
                    0.87,
                    0.04,
                    0.072,
                    "#fff2fc",
                    true,
                  )}
                  {Array.from({ length: 6 }, (_, j) => (
                    <mesh
                      key={j}
                      position={[-0.45 + j * 0.14, 0.98 + i * 0.37, 0.13]}
                    >
                      <cylinderGeometry args={[0.048, 0.05, 0.216, 14]} />
                      <meshBasicMaterial
                        color={["#ff7fac", "#65f8ff", "#ffe283"][(i + j) % 3]}
                      />
                    </mesh>
                  ))}
                </group>
              ))}
              {block(0, 0.39, 0.08, 0.75, 0.28, 0.05, "#230f2b")}
            </>
          ) : (
            <>
              {[-1, 1].map((s) =>
                [
                  [0.65, 0.83],
                  [1.83, 1.21],
                ].map(([y, h]) => (
                  <group key={s * y} position={[s * 0.26, y, 0.06]}>
                    {block(0, 0, 0, 0.431, h + 0.03, 0.014, "#090909")}
                    {block(0, 0, 0.013, 0.39, h, 0.019, "#33322f")}
                    {block(0, 0, 0.024, 0.355, h - 0.038, 0.018, "#111110")}
                    {block(0, 0, 0.038, 0.302, h - 0.096, 0.023)}
                    {block(0, 0, 0.049, 0.265, h - 0.136, 0.009, "#1c1c1b")}
                  </group>
                )),
              )}
            </>
          )}
          {block(0.484, 1.18, 0.093, 0.074, 0.255, 0.034, "#795936")}
          <group ref={lever} position={[0.485, 1.24, 0.15]}>
            <mesh>
              <sphereGeometry args={[0.043]} />
              <meshStandardMaterial fog={false} color="#f8c673" />
            </mesh>
            {block(-0.081, 0, 0.016, 0.179, 0.032, 0.038, "#e2ad5b")}
          </group>
        </group>
      </group>
    </group>
  );
}
