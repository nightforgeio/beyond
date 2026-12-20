import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import Engine from "./Engine";
import { travel } from "./Door";
import gsap from "gsap";
const names = [
  "The Origin",
  "The Aquarium",
  "The Inversion",
  "The Silence",
  "The Cosmos",
];
function Logo() {
  return (
    <svg
      viewBox="0 0 38 44"
      width="38"
      height="44"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
    >
      <path d="M4 39V5h29v34M10 39V10h17v29M16 39V15h5v24" />
    </svg>
  );
}
function useSound(id: number) {
  const [on, toggle] = useState(false),
    ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!on || !ctx.current) return;
    const a = ctx.current,
      now = a.currentTime,
      g = a.createGain();
    g.connect(a.destination);
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.065, now + 1.5);
    let sources: AudioScheduledSourceNode[] = [];
    [1, 1.501, 2.004, 2.5, 3.002].forEach((r, i) => {
      const o = a.createOscillator(),
        l = a.createOscillator(),
        gain = a.createGain(),
        mod = a.createGain();
      o.frequency.value = [110, 73.4, 130.81, 65.41, 98][id] * r;
      l.frequency.value = 0.045 + i * 0.026 + id * 0.008;
      gain.gain.value = 0.29;
      mod.gain.value = 0.26;
      l.connect(mod).connect(gain.gain);
      o.connect(gain).connect(g);
      o.start();
      l.start();
      sources.push(o, l);
    });
    const buf = a.createBuffer(1, a.sampleRate * 4, a.sampleRate),
      data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = a.createBufferSource(),
      filter = a.createBiquadFilter();
    noise.buffer = buf;
    noise.loop = true;
    filter.frequency.value = [650, 270, 470, 940, 180][id];
    noise.connect(filter).connect(g);
    noise.start();
    sources.push(noise);
    return () => {
      g.gain.cancelScheduledValues(a.currentTime);
      g.gain.setTargetAtTime(0, a.currentTime, 0.15);
      sources.forEach((s) => s.stop(a.currentTime + 1));
    };
  }, [on, id]);
  return [
    on,
    () => {
      ctx.current ??= new AudioContext();
      void ctx.current.resume();
      toggle(!on);
    },
  ] as const;
}
export default function App() {
  const [id, setId] = useState(0),
    [next, setNext] = useState<number | null>(null),
    [menu, setMenu] = useState(false),
    [loaded, setLoaded] = useState(false),
    [full, setFull] = useState(false),
    [sound, toggle] = useSound(id);
  const cursor = useRef<HTMLDivElement>(null!),
    start = useRef<number[] | null>(null);
  const done = useCallback(() => {
    if (next === null) return;
    setId(next);
    setNext(null);
    Object.assign(travel, { turn: 0, move: 0, open: 0, dragX: 0, dragY: 0 });
  }, [next]);
  const enter = (to = (id + 1) % 5) => {
    setMenu(false);
    if (next === null && to !== id && loaded) setNext(to);
  };
  useEffect(() => {
    function sync() {
      setFull(!!document.fullscreenElement);
    }
    function keys(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenu(false);
        if (!document.fullscreenElement) setFull(false);
      }
      if (e.key === "Enter" && e.target === document.body && !menu) enter();
    }
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("keydown", keys);
      document.removeEventListener("fullscreenchange", sync);
    };
  });
  async function fullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (full) setFull(false);
    else
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        setFull(true);
      }
  }
  return (
    <main
      className={`${loaded ? "ready" : ""} ${next !== null ? "travel" : ""} ${menu ? "menu" : ""} ${id === 1 || id === 4 ? "night" : ""} ${full ? "full" : ""}`}
      onPointerMove={(e) => {
        let x = e.clientX,
          y = e.clientY;
        const button = (e.target as Element).closest("button");
        if (button) {
          let b = button.getBoundingClientRect();
          x += (b.x + b.width / 2 - x) * 0.28;
          y += (b.y + b.height / 2 - y) * 0.28;
        }
        gsap.to(cursor.current, {
          x,
          y,
          opacity: 1,
          scale: button ? 1.6 : 1,
          duration: 0.17,
          overwrite: true,
        });
        if (!menu && next === null) {
          travel.x = (e.clientX / innerWidth) * 2 - 1;
          travel.y = 1 - (e.clientY / innerHeight) * 2;
        }
      }}
      onPointerLeave={() => gsap.set(cursor.current, { opacity: 0 })}
    >
      <div
        className="scene"
        onPointerDown={(e) => {
          start.current = [e.clientX, e.clientY, travel.dragX, travel.dragY];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!start.current || next !== null) return;
          const [x, y, a, b] = start.current;
          travel.dragX = Math.max(
            -5,
            Math.min(5, a + ((x - e.clientX) * 10) / innerWidth),
          );
          travel.dragY = Math.max(
            -0.65,
            Math.min(2, b + ((e.clientY - y) * 5) / innerHeight),
          );
        }}
        onPointerUp={(e) => {
          const p = start.current;
          start.current = null;
          if (p && Math.hypot(p[0] - e.clientX, p[1] - e.clientY) < 7) enter();
        }}
        onPointerCancel={() => (start.current = null)}
      >
        <Canvas
          flat
          shadows="basic"
          onCreated={({ gl, setDpr, size }) => {
            const ctx = gl.getContext(),
              ext = ctx.getExtension("WEBGL_debug_renderer_info");
            if (
              ext &&
              /swiftshader|llvmpipe/i.test(
                ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL),
              )
            )
              setDpr(
                Math.min(1, Math.sqrt(550000 / (size.width * size.height))),
              );
          }}
          camera={{ position: [0, 1.69, 10], fov: 45, near: 0.03, far: 160 }}
          dpr={[1, 1.6]}
          gl={{ antialias: false, powerPreference: "high-performance" }}
        >
          <Engine
            id={id}
            next={next}
            done={done}
            ready={() => setLoaded(true)}
          />
        </Canvas>
      </div>
      <div className="hud">
        <header>
          <button aria-label="Select a world" onClick={() => setMenu(true)}>
            <Logo />
          </button>
          <div className="tools">
            <button className="sound" onClick={toggle} aria-pressed={sound}>
              <span className="waves">
                {[5, 10, 16, 8, 13, 6, 10].map((v, i) => (
                  <i
                    key={i}
                    style={{ height: v, animationDelay: `-${i * 0.21}s` }}
                  />
                ))}
              </span>
              Sound {sound ? "on" : "off"}
            </button>
            <button
              aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
              onClick={fullscreen}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="none"
              >
                <path
                  d={
                    full
                      ? "M2 8h6V2m8 0v6h6M2 16h6v6m8 0v-6h6"
                      : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"
                  }
                />
              </svg>
            </button>
          </div>
        </header>
        <section key={id}>
          <h1>{id === 0 ? "BEYOND" : names[id]}</h1>
          {id === 0 && <p>Every door is an exit from somewhere.</p>}
        </section>
        <button className="enter" onClick={() => enter()}>
          <span>
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <path d="M4 12h16m-7-7 7 7-7 7" />
            </svg>
          </span>
          Click to enter
        </button>
        <footer>
          <button className="index" onClick={() => setMenu(true)}>
            <b>0{id + 1}</b>
            <em>/</em>05 <i />
            {names[id]}
          </button>
          <button onClick={() => setMenu(true)}>
            Worlds{" "}
            <svg
              width="21"
              height="21"
              viewBox="0 0 22 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.35"
            >
              <path d="M1 1h7v7H1zM14 1h7v7h-7zM1 14h7v7H1zM14 14h7v7h-7z" />
            </svg>
          </button>
        </footer>
      </div>
      {menu && (
        <nav>
          <button className="close" onClick={() => setMenu(false)}>
            Close <span>×</span>
          </button>
          {names.map((name, i) => (
            <button
              className={i === id ? "active" : ""}
              key={name}
              onClick={() => enter(i)}
            >
              <small>0{i + 1}</small>
              {name}
            </button>
          ))}
        </nav>
      )}
      <div className="loader">
        <Logo />
        <div>Beyond</div>
        <i />
      </div>
      <div ref={cursor} className="cursor" />
    </main>
  );
}
