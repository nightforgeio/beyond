import { lazy, Suspense, useMemo, useRef, useEffect } from "react";
import * as T from "three";
import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { useFBO, Sparkles } from "@react-three/drei";
import gsap from "gsap";
import Door, { travel } from "./Door";
import { Birds, Field, Sky } from "./Land";
const Worlds = lazy(() => import("./Worlds"));
const fog = ["#fff8ea", "#075171", "#fbb9cd", "#dbdcd7", "#28144a"];
function Environment({
  id,
  portal = null,
}: {
  id: number;
  portal?: T.Texture | null;
}) {
  return (
    <>
      <Sky id={id} />
      <fogExp2
        attach="fog"
        args={[fog[id], [0.007, 0.039, 0.062, 0.096, 0.016][id]]}
      />
      <hemisphereLight
        args={[
          ["#fffaff", "#afd9ff", "#ffdbf1", "#ffffff", "#ccacff"][id],
          "#857c81",
          1.6,
        ]}
      />
      <directionalLight
        position={[5, 5, 2]}
        castShadow
        intensity={2.3}
        color={id === 1 ? "#95e7ff" : "#ffedcf"}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.008}
      />
      {id === 0 ? (
        <>
          <Field />
          <Birds />
        </>
      ) : (
        <Worlds id={id} />
      )}
      <Door portal={portal} id={id} />
      <Sparkles
        count={id === 4 ? 950 : 235}
        scale={[17, 8, 13]}
        position={[0, 2, 0]}
        speed={id === 1 ? 0.65 : 0.22}
        opacity={0.87}
        size={id === 0 ? 2.7 : 4}
        color={["#fffdf2", "#aafaff", "#fffdf2", "#ffeedc", "#e9cdff"][id]}
      />
    </>
  );
}
const frag = `uniform sampler2D frame,depthMap;uniform vec2 pixel;uniform float time,focus,shade;varying vec2 v;
void main(){float z=texture2D(depthMap,v).r;float dist=.03/(1.-z*(1.-.03/160.));float blur=clamp(abs(1./dist-1./focus)*9.+.4,.55,2.7);vec3 col=texture2D(frame,v).rgb*2.;vec3 glow=vec3(0.);
for(int i=0;i<5;i++){float a=float(i)*2.4;vec2 p=vec2(cos(a),sin(a))*pixel;col+=texture2D(frame,v+p*blur).rgb;glow+=max(vec3(0.),texture2D(frame,v+p*(1.+float(i)*1.7)).rgb-.84);}
col=col/7.+glow*.032;col*=1.-.18*pow(length(v-.5),2.);col*=1.-shade*(1.-smoothstep(-.055,.38,v.y));gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy+mod(time,100.),vec2(.06711,.00583))))-.5)*.032;}`;
function Start({ done }: { done: () => void }) {
  useEffect(() => {
    const tl = gsap.timeline({ onComplete: done });
    tl.to(travel, { move: 1, duration: 3.4, ease: "power2.inOut" })
      .to(travel, { turn: 1, duration: 0.38 }, 0.55)
      .to(travel, { open: 1, duration: 1.23, ease: "power2.inOut" }, 0.84);
    return () => {
      tl.kill();
    };
  }, [done]);
  return null;
}
export default function Engine({
  id,
  next,
  done,
  ready,
}: {
  id: number;
  next: number | null;
  done: () => void;
  ready: () => void;
}) {
  const { size, setDpr } = useThree();
  const dst = useMemo(() => new T.Scene(), []),
    destCam = useMemo(() => new T.PerspectiveCamera(45, 1, 0.03, 160), []);
  const glContext = useThree((s) => s.gl).getContext(),
    ext = glContext.getExtension("WEBGL_debug_renderer_info");
  const low =
    ext &&
    /swiftshader|llvmpipe/i.test(
      glContext.getParameter(ext.UNMASKED_RENDERER_WEBGL),
    );
  const type = low ? T.UnsignedByteType : T.HalfFloatType;
  const output = useFBO({ type, depthBuffer: true, samples: 0 }),
    portal = useFBO({ type });
  const post = useMemo(() => {
    let scene = new T.Scene(),
      cam = new T.Camera(),
      mat = new T.ShaderMaterial({
        uniforms: {
          shade: { value: 0 },
          frame: { value: output.texture },
          depthMap: { value: output.depthTexture },
          time: { value: 0 },
          focus: { value: 10 },
          pixel: { value: new T.Vector2() },
        },
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: low
          ? frag
              .replace("i<5", "i<4")
              .replace("col/7.", "col/6.")
              .replace("2.4;vec2", "1.571;vec2")
              .replace("p*blur", "p*min(blur,1.45)")
          : frag,
        depthTest: false,
        depthWrite: false,
      });
    scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
    return { scene, cam, u: mat.uniforms };
  }, [output]);
  const motion = useRef({ x: 0, y: 0, n: 0, d: 0 });
  useFrame(({ gl, scene, camera, clock }, dt) => {
    const m = motion.current,
      t = clock.elapsedTime;
    m.n++;
    if (m.n === 1) ready();
    if (m.n > 7) m.d += dt;
    if (m.n === 43 && m.d > 1.45 && gl.getPixelRatio() > 0.8)
      setDpr(Math.max(0.8, gl.getPixelRatio() * 0.76));
    m.x = T.MathUtils.damp(m.x, travel.dragX + travel.x * 0.26, 4, dt);
    m.y = T.MathUtils.damp(m.y, travel.dragY + travel.y * 0.13, 4, dt);
    const f = next === null ? 0 : travel.move,
      k = 1 - f,
      aspect = size.width / size.height;
    const wide = Math.max(0, 1 - aspect) * 7,
      base = id ? 10 + wide : 10;
    camera.position.set(
      (m.x + 0.055 * Math.sin(t * 0.3)) * k,
      1.35 + (0.34 + m.y + 0.02 * Math.sin(t * 0.47)) * k,
      base * k + 0.125 * f,
    );
    camera.lookAt(0, 1.35 + 0.68 * k, 0);
    if (next !== null && travel.open > 0) {
      destCam.aspect = aspect;
      destCam.updateProjectionMatrix();
      destCam.position.set(0, 1.69, 10 + (next ? wide : 0) + 2 * k);
      destCam.lookAt(0, 2.03, 0);
      gl.setRenderTarget(portal);
      gl.render(dst, destCam);
    }
    gl.setRenderTarget(output);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    post.u.pixel.value.set(1 / output.width, 1 / output.height);
    post.u.shade.value =
      (id === 0 ? 0.71 : id === 2 || id === 3 ? 0.53 : 0.04) * k;
    post.u.time.value = t;
    post.u.focus.value = Math.max(1, 10 * k + 10 * f ** 5);
    gl.render(post.scene, post.cam);
  }, 1);
  return (
    <>
      <Environment id={id} portal={next === null ? null : portal.texture} />
      {next !== null &&
        createPortal(
          <Suspense fallback={null}>
            <Environment id={next} />
            <Start done={done} />
          </Suspense>,
          dst,
        )}
    </>
  );
}
