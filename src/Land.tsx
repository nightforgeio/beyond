import * as T from "three";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";

const noise = `float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
uniform sampler2D clouds;float fb(vec2 p){return texture2D(clouds,p/8.).r;}`;
function makeNoise() {
  const data = new Uint8Array(512 * 512);
  for (let size = 8; size <= 256; size *= 2) {
    const vals = Float32Array.from({ length: size * size }, () =>
      Math.random(),
    );
    for (let i = 0; i < data.length; i++) {
      let x = ((i % 512) * size) / 512,
        y = (Math.floor(i / 512) * size) / 512,
        a = Math.floor(x),
        b = Math.floor(y);
      x -= a;
      y -= b;
      x = x * x * (3 - 2 * x);
      y = y * y * (3 - 2 * y);
      const row = (r: number) =>
        vals[r * size + a] * (1 - x) + vals[r * size + ((a + 1) % size)] * x;
      data[i] += ((row(b) * (1 - y) + row((b + 1) % size) * y) * 1024) / size;
    }
  }
  const tex = new T.DataTexture(data, 512, 512, T.RedFormat);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
const clouds = makeNoise();
export function Sky({ id }: { id: number }) {
  const mat = useRef<T.ShaderMaterial>(null!);
  useFrame(({ clock }) => (mat.current.uniforms.t.value = clock.elapsedTime));
  return (
    <mesh scale={90}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={mat}
        side={T.BackSide}
        depthWrite={false}
        uniforms={{
          t: { value: 0 },
          clouds: { value: clouds },
          id: { value: id },
        }}
        vertexShader={`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec3 v;uniform float t,id;${noise}
 void main(){vec3 d=normalize(v);vec2 p=d.xy;float h=p.y;float a=fb(p*vec2(4.,9.)+vec2(t*.006,6.));float b=fb(p*vec2(7.,18.)+a*1.5);float cloud=smoothstep(.33,.75,b*.65+a*.35);
 vec3 c=mix(vec3(1.,.98,.932),vec3(.59,.69,.775),smoothstep(-.07,.48,h));c=mix(c,vec3(1.,.993,.966),cloud*.85);float sun=length(p-vec2(.39,.145));c=mix(c,vec3(1.,.968,.878),.94*exp(-sun*3.));c+=.10*exp(-sun*9.);
 if(id<.5){for(int i=0;i<3;i++){float f=float(i);float ridge=fb(vec2(p.x*5.+15.*f,f*7.))*.146-.081-.024*f+.08*abs(p.x);c=mix(c,mix(vec3(.83,.827,.798),vec3(.985,.966,.925),.25+.63*smoothstep(-.1,.46,p.x)),smoothstep(ridge+.001,ridge-.002,h)*.44);}}
 else if(id<1.5)c=mix(vec3(.012,.046,.14),vec3(.14,.79,.89),smoothstep(-.32,.83,h)*(.55+.6*a+.06*sin(p.x*51.+a*6.+t*.23)));
 else if(id<2.5)c=mix(vec3(1.,.8,.78),vec3(.38,.24,.51),smoothstep(-.15,.53,h))+cloud*.19;
 else if(id<3.5)c=vec3(.79,.80,.78)+a*.13;
 else {float star=hash(floor(p*770.));c=vec3(.024,.016,.078)+vec3(.46,.17,.61)*pow(b,3.)+step(.998,star)*(.68+.3*sin(t+star*5000.));}
 gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
function ground(x: number, z: number) {
  return (
    -0.13 +
    0.12 * Math.sin(x * 1.3 + z * 0.65) +
    0.14 * Math.sin(z * 1.4 - x * 0.5) +
    0.32 * Math.sin(0.46 * x + 0.32 * z) * Math.sin(0.64 * x - 0.21 * z)
  );
}
export function Field() {
  const mat = useRef<T.ShaderMaterial>(null!);
  const gl = useThree((s) => s.gl).getContext(),
    ext = gl.getExtension("WEBGL_debug_renderer_info");
  const low =
    ext &&
    /swiftshader|llvmpipe/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  const [grass, land] = useMemo(() => {
    const g = new T.InstancedBufferGeometry(),
      pos = [],
      idx = [],
      offset = [];
    for (let i = 0; i < 4; i++) {
      pos.push(-1, i / 3, 0, 1, i / 3, 0);
      let j = i * 2;
      if (i) idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    for (
      let i = 0;
      i < (low ? 31000 : innerWidth < 700 ? 72000 : 155000);
      i++
    ) {
      const z = 7.8 - 29 * Math.pow(Math.random(), 2.15),
        x = (Math.random() - 0.5) * (3 + (10 - z) * 1.78);
      offset.push(x, ground(x, z), z, Math.random());
    }
    g.setAttribute(
      "root",
      new T.InstancedBufferAttribute(new Float32Array(offset), 4),
    );
    g.instanceCount = offset.length / 4;
    const l = new T.PlaneGeometry(100, 55, 96, 70)
      .rotateX(-Math.PI / 2)
      .translate(0, 0, -17);
    let p = l.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)));
    if (low) {
      const flat = new T.BufferGeometry(),
        roots = [],
        points = [],
        indices = [];
      for (let i = 0; i < offset.length; i += 4) {
        for (let j = 0; j < 8; j++)
          roots.push(offset[i], offset[i + 1], offset[i + 2], offset[i + 3]);
        points.push(...pos);
        for (const v of idx) indices.push(v + 2 * i);
      }
      flat.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      flat.setAttribute("root", new T.Float32BufferAttribute(roots, 4));
      flat.setIndex(indices);
      return [flat, l];
    }
    return [g, l];
  }, []);
  useFrame(({ clock }) => (mat.current.uniforms.t.value = clock.elapsedTime));
  return (
    <>
      <mesh geometry={land}>
        <meshBasicMaterial color="#dbd9cf" />
      </mesh>
      <mesh geometry={grass} frustumCulled={false}>
        <shaderMaterial
          ref={mat}
          side={T.DoubleSide}
          uniforms={{ t: { value: 0 } }}
          vertexShader={`attribute vec4 root;uniform float t;varying vec3 col;
 void main(){vec3 p=root.xyz;float r=root.w;float f=position.y;float wave=sin(p.x*2.+p.z*3.-t*1.6)+.5*sin(p.z*6.-p.x*4.-t);float wind=-.58+.24*wave+.14*sin(p.x*5.+t)+.5*(r-.5);float size=(.31+.41*r+.08*wave)*smoothstep(.1,1.75,length(p.xz)+.46);
 p.x+=wind*f*f*size*1.35+position.x*(.002+.008*r)*${low ? 1.32 : "1.0"}*(1.-pow(f,2.))*(1.+step(.58,f)*.45);p.z+=sin(173.*r)*f*.14;p.y+=size*f*(1.-.24*abs(wind)*f);
 float shadow=(1.-smoothstep(.45,.89,abs(root.x+root.z*.91)))*smoothstep(-.21,.3,root.z)*(1.-smoothstep(3.65,5.25,root.z));
 float light=clamp(.04+.62*f+.19*r+.12*wave+.32*root.y+.17*sin(1300.*r),0.,1.);col=mix(vec3(.081,.099,.104),vec3(1.14,1.09,.965),light*light*.72+light*.28);col*=1.-.81*shadow;col=mix(col,vec3(.944,.914,.842),smoothstep(9.,21.,10.-p.z)*.95);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`}
          fragmentShader={`varying vec3 col;void main(){gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
    </>
  );
}
export function Birds() {
  const group = useRef<T.Group>(null!);
  useFrame(({ clock }) => {
    let t = clock.elapsedTime;
    group.current.children.forEach((b, i) => {
      b.position.y =
        4.1 +
        Math.sin(i * 12.54 + i * 0.8) * 0.68 +
        Math.sin(t * 0.4 + i) * 0.12 +
        i * 0.08;
      b.position.x =
        4.4 + i * 0.54 + Math.sin(i * 4) * 0.42 + Math.sin(t * 0.12) * 1.3;
      b.children.forEach(
        (w, j) =>
          (w.rotation.z =
            (j ? 1 : -1) * (0.26 + 0.39 * Math.sin(t * 3 + i * 43))),
      );
    });
  });
  return (
    <group ref={group} position-z={-14}>
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i} scale={0.93 + 0.64 * Math.sin(i * 32) ** 2}>
          {[-1, 1].map((s) => (
            <mesh key={s}>
              <bufferGeometry>
                <bufferAttribute
                  attach="attributes-position"
                  args={[
                    new Float32Array([
                      0,
                      0,
                      0,
                      s * 0.12,
                      0.073,
                      0,
                      s * 0.24,
                      0.033,
                      0,
                      0,
                      0,
                      0,
                      s * 0.12,
                      0.073,
                      0,
                      s * 0.085,
                      -0.005,
                      0,
                    ]),
                    3,
                  ]}
                />
              </bufferGeometry>
              <meshBasicMaterial
                color="#48453f"
                side={T.DoubleSide}
                fog={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
