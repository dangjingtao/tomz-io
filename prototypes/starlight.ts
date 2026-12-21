import {
  BufferGeometry, Color, Float32BufferAttribute, MathUtils, PerspectiveCamera,
  Points, QuadraticBezierCurve3, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from "three";
import type { Growth } from "./growth";
import { ink, scatterInk } from "./dust";

type Position = { x: number; y: number };
const plane = ({x, y}: Position) => new Vector3(x - 400, 236 - y, 0);
const focal = 900;

// A grain has an ink, diameter, opacity and an arrival time along a filament.
// The same shader draws focused pinpoints and the diffuse light around them.
function particles(fill: (add: (v: Vector3, tone: number, size: number, alpha: number, arrival?: number) => void) => void) {
  const positions: number[] = [], marks: number[] = [];
  fill((v, tone, size, alpha, arrival = -1) => {
    positions.push(v.x, v.y, v.z);
    marks.push(tone, size, alpha, arrival);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("mark", new Float32BufferAttribute(marks, 4));
  return geometry;
}

function filaments(star: Position, neighbors: Position[]) {
  return particles(add => {
    const from = plane(star);
    add(from, 2, 106, .38, 0);
    add(from, 2, 47, .41, 0);
    neighbors.forEach((other, i) => {
      const to = plane(other);
      const delta = to.clone().sub(from);
      const bend = new Vector3(-delta.y, delta.x, 0).multiplyScalar(.26 + i * .065);
      const control = from.clone().lerp(to, .5).add(bend);
      control.z = 18 - 14 * i;
      const arc = new QuadraticBezierCurve3(from, control, to);
      const count = Math.ceil(arc.getLength() * 2);
      for (let j = 0; j <= count; j++) {
        const t = j / count;
        const p = arc.getPoint(t);
        const arrival = .1 * i + t * .59;
        add(p, i === 1 ? 1 : 0, 1.65, .21, arrival);
        if (j % 12 === 0) add(p, 2, 9, .2, arrival);
      }
      add(to, 2, 45, .41, .1 * i + .59);
    });
  });
}

export function lightField(field: HTMLElement, growth?: Growth) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, powerPreference: "low-power" });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  const camera = new PerspectiveCamera(2 * Math.atan(236 / focal) * 180 / Math.PI, 800/472, 1, 1500);
  camera.position.z = focal;
  const scene = new Scene();
  const colors = ink.map(() => new Color());
  const pixel = { value: 1 };
  const focus = { value: new Vector2() };
  const pressure = { value: 0 };
  const material = () => new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { pixel, palette: { value: colors }, focus, pressure, age: { value: 0 }, fade: { value: 1 } },
    vertexShader: `
      attribute vec4 mark;
      uniform vec3 palette[4];
      uniform vec2 focus;
      uniform float age, fade, pixel, pressure;
      varying vec4 tint;
      varying float softness;
      void main() {
        vec3 p = position;
        float diameter = mark.y;
        float alpha = mark.z;
        vec3 color = palette[int(mark.x)];
        if (mark.w < 0.) {
          vec2 d = p.xy * (900. / (900. - p.z)) - focus;
          float pull = pressure * exp(-dot(d, d) / 18000.);
          p.xy += (vec2(-d.y, d.x) * .16 + d * .105) * pull;
          alpha *= 1. - .55 * pull;
        } else {
          float elapsed = age - mark.w;
          float tip = smoothstep(-.04, .03, elapsed) * (1. - smoothstep(.03, .24, elapsed));
          float light = smoothstep(-.05, .14, elapsed);
          alpha *= fade * light;
          if (diameter < 4.) {
            color = mix(color, palette[2], tip);
            diameter += 2.6 * tip;
          } else {
            alpha *= .68 + .7 * tip;
          }
        }
        float size = diameter * pixel;
        gl_PointSize = max(2., size * 1.32);
        // A minimum two-pixel sprite needs area compensation on small screens.
        if (mark.w < 0.) {
          float coverage = size / gl_PointSize;
          alpha *= 1.52 * coverage * coverage;
        }
        softness = diameter > 5. ? 1. : 0.;
        tint = vec4(color, alpha);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }
    `,
    fragmentShader: `
      varying vec4 tint;
      varying float softness;
      void main() {
        vec2 uv = gl_PointCoord * 2. - 1.;
        float r = dot(uv, uv);
        float falloff = mix(1. - smoothstep(.05, .92, r), exp(-5. * r), softness);
        gl_FragColor = vec4(tint.rgb, tint.a * falloff);
        #include <colorspace_fragment>
      }
    `,
  });

  // Put each grain at a different depth while preserving the SVG's rest positions.
  const cloud = new Points(particles(add => {
    scatterInk((x, y, layer) => {
      const z = 124 * Math.sin(x * 19.7 + y * 3.7);
      const p = plane({x, y}).multiplyScalar(1 - z / focal);
      p.z = z;
      add(p, layer, ink[layer].size, ink[layer].alpha);
    });
  }), material());
  // Keep the simulated stars in one buffer. Scrubbing only changes how many
  // vertices are drawn, without constructing article nodes or recomputing arcs.
  let future: Points | undefined;
  if (growth) {
    future = new Points(particles(add => {
      for (const dot of growth.dots) {
        const z = 142 * Math.sin(dot.x * 4.3 + dot.y * 2.1);
        const p = plane(dot).multiplyScalar(1 - z / focal);
        p.z = z;
        add(p, dot.layer, dot.size, dot.alpha);
      }
    }), cloud.material);
    future.geometry.setDrawRange(0, growth.count);
    cloud.add(future);
  }
  scene.add(cloud);
  canvas.setAttribute("aria-hidden", "true");
  field.prepend(canvas);

  type Trace = { points: Points<BufferGeometry, ShaderMaterial>; start: number; end?: number };
  const traces = new Set<Trace>();
  const aim = new Vector2();
  let frame = 0, previous = 0, active = false, visible = true;
  function dispose(points: Trace["points"]) {
    scene.remove(points);
    points.geometry.dispose();
    points.material.dispose();
  }
  function wake() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    const dt = Math.min(.05, (now - previous) / 1000);
    previous = now;
    const strength = active ? 1 : 0;
    pressure.value = MathUtils.damp(pressure.value, strength, 6, dt);
    focus.value.lerp(aim, 1 - Math.exp(-8 * dt));
    cloud.rotation.y = focus.value.x / 4300 * pressure.value;
    cloud.rotation.x = -focus.value.y / 2900 * pressure.value;
    let settling = Math.abs(strength - pressure.value) > .002 || focus.value.distanceTo(aim) > .25;
    for (const trace of traces) {
      const uniforms = trace.points.material.uniforms;
      uniforms.age.value = (now - trace.start) / 1000;
      if (trace.end !== undefined) {
        uniforms.fade.value = 1 - MathUtils.smoothstep(now, trace.end, trace.end + 390);
        if (uniforms.fade.value <= 0) {
          dispose(trace.points);
          traces.delete(trace);
          continue;
        }
      }
      if (trace.end !== undefined || uniforms.age.value < 1.1) settling = true;
    }
    renderer.render(scene, camera);
    field.classList.add("lit");
    if (settling) wake();
  }
  function size() {
    const width = field.clientWidth;
    if (!width) return;
    const resolution = Math.min(2, devicePixelRatio);
    pixel.value = width * resolution / 800;
    renderer.setSize(width * resolution, width * resolution * 472 / 800, false);
    wake();
  }
  function palette() {
    const style = getComputedStyle(field);
    ink.forEach((item, i) => colors[i].set(style.getPropertyValue(item.color).trim()));
    wake();
  }
  const resize = new ResizeObserver(size);
  resize.observe(field);
  const theme = new MutationObserver(palette);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  viewport.observe(field);
  document.addEventListener("visibilitychange", wake);
  palette();
  size();

  return {
    grow(count: number) {
      future?.geometry.setDrawRange(0, count);
      wake();
    },
    point(x: number, y: number) {
      aim.set(x - 400, 236 - y);
      wake();
    },
    select(star?: Position, neighbors: Position[] = []) {
      const now = performance.now();
      for (const trace of traces) trace.end ??= now;
      active = !!star;
      if (star) {
        const points = new Points(filaments(star, neighbors), material());
        points.renderOrder = 1;
        scene.add(points);
        traces.add({points, start: now});
        aim.set(star.x - 400, 236 - star.y);
      }
      wake();
    },
    destroy() {
      visible = false;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", wake);
      resize.disconnect();
      viewport.disconnect();
      theme.disconnect();
      for (const trace of traces) dispose(trace.points);
      future?.geometry.dispose();
      dispose(cloud);
      field.classList.remove("lit");
      canvas.remove();
      renderer.dispose();
    },
  };
}
