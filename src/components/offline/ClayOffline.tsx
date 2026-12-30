"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { track } from "@/lib/analytics";
import { site } from "@/data/site";
import { GOODREADS_URL, READING } from "@/data/reading";
import { makeSnack, type Pose } from "./clay/bennett";
import { makeSprite } from "./clay/sprite";
import { BED_TOP, makeBed } from "./clay/bed";
import { isNightInNYC } from "./clay/nyc";
import { BOARD_SCALE } from "./clay/room";
import { makeSkateboard } from "./clay/skate";
import { blob, disposeKit, ball, clay } from "./clay/kit";
import { createAmbience, type Ambience } from "./clay/ambience";
import { ROOM, buildRoom } from "./clay/room";
import { drawTv, tvGlow } from "./clay/tv";
import { BED, MOUTH, SOFA, gameBusy, startGame, startTrick, trickBusy, BOARD_AT, clampToFloor, dropSnack, hearts, newSim, petBennett, setMode, step, type Sim } from "./clay/sim";

// The second direction for the closed page: a soft clay diorama of the living room, seen from above
// at an angle, lit like golden hour, with a day / night switch (night turns the lamps on and the city lights twinkle).
// A little sprite lives in the room: you can pet it, feed it and play ball with it, and it falls asleep when left alone.

type Mood = "none" | "love" | "sleep" | "eat" | "read";
type Ui = { hearts: number; mood: Mood; petted: number; fed: number; played: number; food: string };
const FOOD_ICON: Record<string, string> = { cookie: "🍪", apple: "🍎", onigiri: "🍙" };

// the sprite (and the Pet / Feed / Play buttons)
const SHOW_DOG = true;

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, t);

export function ClayOffline() {
  const mountRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const treatRef = useRef<HTMLDivElement>(null);
  const gameTipRef = useRef<HTMLDivElement>(null);
  const gameTipText = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const hintText = useRef<HTMLSpanElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  // turning the sound on also opens the window (the room's breeze and the city come in); the window itself is a tap target for it
  const toggleSoundRef = useRef<() => void>(() => {});
  const [readTitle, setReadTitle] = useState(READING[0].title);
  const api = useRef<{ feed: () => void; pet: () => void; play: () => void; skate: () => void; game: (i?: number) => void } | null>(null);
  const nightRef = useRef(false);
  const soundRef = useRef(false);
  const audio = useRef<Ambience | null>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const tracked = useRef({ pet: false, feed: false, play: false, skate: false, game: false, read: false });

  const [ui, setUi] = useState<Ui>({ hearts: 2, mood: "none", petted: 0, fed: 0, played: 0, food: "" });
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [night, setNight] = useState(false);
  const [sound, setSound] = useState(false);
  useEffect(() => {
    toggleSoundRef.current = () => {
      const next = !soundRef.current;
      soundRef.current = next;
      setSound(next);
      if (!audio.current) audio.current = createAmbience();
      audio.current.setNight(nightRef.current);
      audio.current.setOn(next);
    };
  }, []);

  // start in whichever of day or night it currently is in New York (runs before the scene is built)
  useEffect(() => {
    const n = isNightInNYC();
    nightRef.current = n;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the clock, which only exists on the client
    setNight(n);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    const bg = bgRef.current;
    if (!mount || !bg) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.touchAction = "none";
    mount.appendChild(canvas);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.32;

    // light: soft sky, a warm low sun coming through the window, a gentle fill from the camera side
    const hemi = new THREE.HemisphereLight(0xffe3bd, 0xe0a774, 0.8);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffb865, 4.8);
    sun.position.set(-8, 7, 3.4);
    sun.target.position.set(2.4, 0, 2.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -7;
    sc.right = 7;
    sc.top = 7;
    sc.bottom = -7;
    sc.near = 1;
    sc.far = 40;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 7;
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xffd9b0, 0.7);
    fill.position.set(8, 9, 12);
    scene.add(fill);

    // the room
    const room = buildRoom();
    scene.add(room.group);
    const obstacles = room.obstacles;

    // glossy floor: the scene is rendered again from a camera mirrored below the floor, and the floor adds that image
    // (blurred a little) on top of its own light, so furniture and the window are reflected in the boards
    const rt = new THREE.WebGLRenderTarget(512, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const reflUniforms = { uRefl: { value: rt.texture }, uReflVP: { value: new THREE.Matrix4() }, uStrength: { value: 0.5 } };
    const fm = room.floorMat;
    fm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, reflUniforms);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vReflPos;\nvarying vec3 vWN;")
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix) * objectNormal);")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvReflPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <map_fragment>", "vec4 sampledDiffuseColor = texture2D(map, vec2(vReflPos.x / 4.8, 1.0 - vReflPos.z / 4.8));\nif (vWN.y < 0.9) sampledDiffuseColor.rgb = vec3(0.78, 0.5, 0.26);\ndiffuseColor *= sampledDiffuseColor;")
        .replace("#include <common>", "#include <common>\nvarying vec3 vReflPos;\nvarying vec3 vWN;\nuniform sampler2D uRefl;\nuniform mat4 uReflVP;\nuniform float uStrength;")
        .replace(
          "#include <opaque_fragment>",
          "vec4 rc = uReflVP * vec4(vReflPos, 1.0);\nvec2 ruv = rc.xy / rc.w * 0.5 + 0.5;\nvec4 rtex = (texture2D(uRefl, ruv, 3.2) * 2.0 + texture2D(uRefl, ruv + vec2(0.012, 0.0), 3.2) + texture2D(uRefl, ruv - vec2(0.012, 0.0), 3.2) + texture2D(uRefl, ruv + vec2(0.0, 0.012), 3.2) + texture2D(uRefl, ruv - vec2(0.0, 0.012), 3.2)) / 6.0;\noutgoingLight += rtex.rgb * rtex.a * uStrength * step(0.9, vWN.y);\n#include <opaque_fragment>",
        );
    };
    fm.needsUpdate = true;
    const mirrorCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
    const mirrorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.004);
    const fwd = new THREE.Vector3();

    // the diorama's shadow on the "table" it sits on: the two walls' shadow swept a short way to the right, soft-edged but clearly there
    const SH = { x0: -1.6, z0: -3.4, sx: ROOM.W + 4.6, sz: ROOM.D + 4.6 };
    const shadowTex = (() => {
      const N = 512;
      const c = document.createElement("canvas");
      c.width = c.height = N;
      const x = c.getContext("2d")!;
      const px = (wx: number) => ((wx - SH.x0) / SH.sx) * N;
      const pz = (wz: number) => ((wz - SH.z0) / SH.sz) * N;
      const poly = (pts: [number, number][]) => {
        x.beginPath();
        pts.forEach(([a, b], i) => (i ? x.lineTo(px(a), pz(b)) : x.moveTo(px(a), pz(b))));
        x.closePath();
        x.fill();
      };
      const dx = 0.5;
      const dz = -1.9; // how far the top of the walls throws its shadow
      x.filter = "blur(11px)";
      x.fillStyle = "rgba(70,28,8,0.5)";
      const W = ROOM.W;
      const D = ROOM.D;
      poly([[0, 0], [W, 0], [W, D], [0, D]]);
      poly([[0, 0], [W, 0], [W + dx, dz], [dx, dz]]); // the TV wall
      poly([[0, 0], [0, D], [dx, D + dz], [dx, dz]]); // the window wall
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(SH.sx, SH.sz), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.8, depthWrite: false }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(SH.x0 + SH.sx / 2, -0.33, SH.z0 + SH.sz / 2);
    scene.add(ground);

    // the plush bed the sprite naps in
    const bed = makeBed();
    bed.position.set(BED.x, 0.03, BED.z);
    scene.add(bed);

    // the skateboard for his kickflip
    const board = makeSkateboard();
    board.visible = false;
    scene.add(board);
    const qYaw = new THREE.Quaternion();
    const qRoll = new THREE.Quaternion();
    const AX = new THREE.Vector3(1, 0, 0);
    const AY = new THREE.Vector3(0, 1, 0);
    const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

    // the sprite
    const dog = makeSprite();
    dog.root.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
    scene.add(dog.root);
    dog.root.visible = SHOW_DOG;
    const dogShadow = blob(scene, 0, 0, 0.3, 0.3, 0.34, 0.01);
    dogShadow.visible = SHOW_DOG;

    // camera: isometric-ish, fitted to the window every time it changes
    const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 120);
    const target = new THREE.Vector3(ROOM.W / 2, ROOM.H / 2 - 0.2, ROOM.D / 2);
    camera.position.copy(target).add(new THREE.Vector3(1, 0.88, 1).normalize().multiplyScalar(40));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();

    const corners: THREE.Vector3[] = [];
    for (const x of [-ROOM.T, ROOM.W]) for (const y of [-0.34, ROOM.H]) for (const z of [-ROOM.T, ROOM.D]) corners.push(new THREE.Vector3(x, y, z));
    const camCorners = corners.map((c) => c.clone().applyMatrix4(camera.matrixWorldInverse));
    const minX = Math.min(...camCorners.map((c) => c.x));
    const maxX = Math.max(...camCorners.map((c) => c.x));
    const minY = Math.min(...camCorners.map((c) => c.y));
    const maxY = Math.max(...camCorners.map((c) => c.y));

    let vw = 1;
    let vh = 1;
    let reserve = 0;
    const layout = () => {
      vw = mount.clientWidth || window.innerWidth;
      vh = mount.clientHeight || window.innerHeight;
      const panelH = panelRef.current?.offsetHeight ?? 0;
      // desktop: the message sits over the room's front corner, half of it below; phone: all of it sits just under the room
      reserve = vw < 640 ? panelH + 34 : Math.round(panelH / 2) + 20;
      renderer.setSize(vw, vh, false);
      rt.setSize(Math.max(64, Math.round(vw * 0.6 * renderer.getPixelRatio())), Math.max(64, Math.round(vh * 0.6 * renderer.getPixelRatio())));
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      const availH = Math.max(120, vh - reserve);
      // camera units per pixel. On a phone we zoom in so everything is bigger: the room's outer walls crop a little at the sides
      const zoomIn = vw < 640 ? 1.28 : 1;
      const u = Math.max(((maxX - minX) * 1.08) / (vw * zoomIn), ((maxY - minY) * 1.06) / availH);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      camera.left = cx - (u * vw) / 2;
      camera.right = cx + (u * vw) / 2;
      camera.top = cy + (u * availH) / 2;
      camera.bottom = camera.top - u * vh;
      camera.updateProjectionMatrix();
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(mount);
    if (panelRef.current) ro.observe(panelRef.current);

    // simulation + visuals
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sim: Sim = newSim(!reduce);
    const pose: Pose = { walk: 0, phase: 0, crouch: 1, headDown: 0, happy: 0, blink: 0, wag: 2, t: 0 };
    const snackMeshes = new Map<number, THREE.Group>();
    const crumbs: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
    // little hearts that float up when it's petted
    const heartTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d")!;
      g.translate(64, 64);
      g.beginPath();
      g.moveTo(0, 46);
      g.bezierCurveTo(-70, -2, -46, -58, -2, -28);
      g.bezierCurveTo(8, -34, 20, -42, 30, -42);
      g.bezierCurveTo(52, -42, 66, -8, 0, 46);
      g.closePath();
      const gr = g.createLinearGradient(-40, -40, 40, 50);
      gr.addColorStop(0, "#ff9ab4");
      gr.addColorStop(1, "#ee5a84");
      g.fillStyle = gr;
      g.fill();
      g.lineWidth = 6;
      g.strokeStyle = "rgba(255,255,255,0.9)";
      g.stroke();
      g.fillStyle = "rgba(255,255,255,0.55)";
      g.beginPath();
      g.ellipse(-22, -20, 9, 6, -0.6, 0, Math.PI * 2);
      g.fill();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const hearts3d: { s: THREE.Sprite; vx: number; vz: number; life: number; max: number; size: number }[] = [];
    const spawnHearts = () => {
      for (let i = 0; i < 4; i++) {
        const mat = new THREE.SpriteMaterial({ map: heartTex, transparent: true, depthTest: false, opacity: 0 });
        const sp = new THREE.Sprite(mat);
        sp.renderOrder = 10;
        sp.position.set(sim.x + (Math.random() - 0.5) * 0.3, 0.55 + Math.random() * 0.1, sim.z + (Math.random() - 0.5) * 0.3);
        scene.add(sp);
        hearts3d.push({ s: sp, vx: (Math.random() - 0.5) * 0.25, vz: (Math.random() - 0.5) * 0.25, life: -i * 0.14, max: 1.5 + Math.random() * 0.4, size: 0.15 + Math.random() * 0.08 });
      }
    };
    // sleepy Zs that drift up from him while he naps
    const zTex = (["Z", "z"] as const).map((ch) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d")!;
      g.font = "900 104px 'Arial Rounded MT Bold', 'Nunito', system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = 14;
      g.strokeStyle = "rgba(120,96,190,0.95)";
      g.strokeText(ch, 64, 70);
      g.fillStyle = "#fbf7ff";
      g.fillText(ch, 64, 70);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
    const zs3d: { s: THREE.Sprite; life: number; max: number; size: number; vx: number }[] = [];
    let nextZ = 0.4;
    let zCount = 0;
    const spawnZ = () => {
      const mat = new THREE.SpriteMaterial({ map: zTex[zCount % 3 === 2 ? 1 : 0], transparent: true, depthTest: false, opacity: 0 });
      const sp = new THREE.Sprite(mat);
      sp.renderOrder = 10;
      sp.position.set(sim.x + 0.26, 0.52 + (bedLift > 0.5 ? 0.06 : 0), sim.z - 0.16); // up and to the screen-right of his head, clear of the dream bubble
      scene.add(sp);
      zs3d.push({ s: sp, life: 0, max: 2.8, size: 0.13 + (zCount % 3) * 0.04, vx: 0.05 + Math.random() * 0.03 });
      zCount++;
    };
    const crumbMat = clay("#e0a860", { bump: 0 });
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const pointer = { x: 4, z: 3.5, has: false };
    let lovedUntil = 0;
    let bedLift = 1;
    let trickHeart = false;
    const tvCtx = room.tv.canvas.getContext("2d")!;
    // the controller he fetches for the easter egg: lifted off the console, carried in front of him, put back after
    const boardHomeP = new THREE.Vector3(BOARD_AT.x, 0, BOARD_AT.z);
    const boardHomeQ = new THREE.Quaternion();
    const boardHoldP = new THREE.Vector3();
    const boardHoldQ = new THREE.Quaternion();
    const boardEuler = new THREE.Euler();
    let ctlAway = false;
    let ctlActive: (typeof room.items)[number] | null = null;
    const ctlHomeP = new THREE.Vector3();
    const ctlHomeQ = new THREE.Quaternion();
    const ctlHoldP = new THREE.Vector3();
    const ctlHoldQ = new THREE.Quaternion();
    const ctlEuler = new THREE.Euler();
    let blinkIn = 2;
    let lastPet = -9;
    let last = performance.now();
    let raf = 0;
    let shown = false;
    let disposed = false;

    const doPet = () => {
      if (sim.trick !== null) return;
      petBennett(sim);
      if (!tracked.current.pet) {
        tracked.current.pet = true;
        track("offline-pet");
      }
    };
    const KINDS = ["cookie", "apple", "onigiri"] as const;
    const ICON = { cookie: "🍪", apple: "🍎", onigiri: "🍙" } as const;
    const nextKind = () => KINDS[sim.nextId % 3];
    // when he last had a snack dropped for him (a ghost snack nudges visitors who haven't, or haven't in a while)
    let lastFeedAt = -1e9;
    let eggWasBusy = false;
    let openHints = 4;
    const doFeed = (x?: number, z?: number, h = 0) => {
      lastFeedAt = performance.now();
      dropSnack(sim, obstacles, x, z, nextKind(), h);
      if (!tracked.current.feed) {
        tracked.current.feed = true;
        track("offline-feed");
      }
    };
    // a little red ball to play with
    const toy = { on: false, age: 0, x: 0, z: 0, vx: 0, vz: 0, left: 0, fade: 0, mesh: ball(scene, 0.085, [0, 0.085, 0], clay("#e5655f", { rough: 0.5, bump: 0 })) };
    ball(toy.mesh, 0.088, [0, 0, 0], clay("#fff3e0", { rough: 0.5, bump: 0 }), [1.01, 0.18, 1.01]);
    toy.mesh.visible = false;
    let played = 0;
    const doPlay = () => {
      if (toy.on) return;
      [toy.x, toy.z] = clampToFloor(1.6 + Math.random() * 2.2, 1.2 + Math.random() * 2.6, obstacles);
      toy.on = true;
      toy.age = 0;
      toy.vx = toy.vz = 0;
      toy.left = 4;
      toy.fade = 0;
      toy.mesh.visible = true;
      sim.idleFor = 0;
      if (sim.mode === "sleep") setMode(sim, "startled");
      if (!tracked.current.play) {
        tracked.current.play = true;
        track("offline-play");
      }
    };
    const doSkate = () => {
      if (!startTrick(sim, obstacles)) return;
      if (!tracked.current.skate) {
        tracked.current.skate = true;
        track("offline-skate");
      }
    };
    const ctlWorld = new THREE.Vector3();
    const doGame = (idx = 0) => {
      const c = room.items[idx];
      c.grp.getWorldPosition(ctlWorld);
      if (!startGame(sim, obstacles, idx, ctlWorld.x, ctlWorld.z, c.kind)) return;
      if (c.kind === "read") setReadTitle(READING[Math.floor(Math.random() * READING.length)].title);
      const key = c.kind === "read" ? "read" : "game";
      if (!tracked.current[key]) {
        tracked.current[key] = true;
        track(key === "read" ? "offline-read" : "offline-game");
      }
    };
    api.current = {
      game: (i) => doGame(i),
      skate: doSkate,
      feed: () => doFeed(),
      pet: doPet,
      play: doPlay,
    };

    const setNdc = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
    };
    const overDog = () => ray.intersectObject(dog.root, true).length > 0;
    // the two game controllers on the console are an easter egg: hover for a hint, click to play
    // every so often one of the easter eggs shows its own hint (one at a time) to help visitors find them
    type Hint = { kind: "skate" | "read" | "game" | "food"; start: number; end: number; at: THREE.Vector3; text: string; icon?: string; target?: THREE.Object3D[] };
    let hint: Hint | null = null;
    let nextHintAt = performance.now() + 4500 + Math.random() * 2500;
    let lastHintKind = "";
    const hintP = new THREE.Vector3();
    const axisP0 = new THREE.Vector3();
    const axisP1 = new THREE.Vector3();
    const axisP2 = new THREE.Vector3();
    // the screen angle (degrees) of the room's x axis at a point: the kickflip and game hints are set along it, like the board and the TV
    const axisDeg = (at: THREE.Vector3) => {
      const rc = canvas.getBoundingClientRect();
      axisP0.copy(at).project(camera);
      axisP1.copy(at).add(AX).project(camera);
      return (Math.atan2(-(axisP1.y - axisP0.y) * rc.height, (axisP1.x - axisP0.x) * rc.width) * 180) / Math.PI;
    };
    // a soft glow hugging the item(s) a hint points at: a few shells grown outward from every mesh, each fainter than the last,
    // in one steady pearly pink-white. They share a depth pass so overlapping parts (a stack of books, two controllers) merge into one outline.
    const auraLayers = [
      { w: 0.012, a: 0.95 },
      { w: 0.03, a: 0.55 },
      { w: 0.055, a: 0.28 },
    ].map((l) => {
      const m = new THREE.MeshBasicMaterial({ color: "#f0a0ff", side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: true, toneMapped: false, fog: false });
      m.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\ntransformed += normalize(normal) * ${l.w.toFixed(4)} / max(0.2, length(vec3(modelMatrix[0].x, modelMatrix[1].x, modelMatrix[2].x)));`);
      };
      return { m, a: l.a };
    });
    let auraMeshes: THREE.Mesh[] = [];
    const auraOn = (roots: THREE.Object3D[]) => {
      const found: THREE.Mesh[] = [];
      for (const root of roots)
        root.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh && m.visible && !m.userData.tip && !m.userData.aura) found.push(m);
        });
      for (const m of found)
        auraLayers.forEach((l, li) => {
          const shell = new THREE.Mesh(m.geometry, l.m);
          shell.renderOrder = 5 + li;
          shell.userData.aura = true;
          m.add(shell);
          auraMeshes.push(shell);
        });
    };
    const auraOff = () => {
      auraMeshes.forEach((m) => m.parent?.remove(m));
      auraMeshes = [];
    };
    // during an easter egg (console game, book, kickflip) he has his hands full: no snack on the cursor, no dropping one
    const eggBusy = () => gameBusy(sim) || trickBusy(sim);
    const overController = () => ray.intersectObjects(room.controllerHits, false)[0] ?? null;
    const overWindow = () => ray.intersectObject(room.windowHit, false).length > 0;
    const tipPos = new THREE.Vector3();
    const seatPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SOFA.h);
    const seatPoint = () => {
      if (!ray.ray.intersectPlane(seatPlane, hit)) return null;
      return hit.x > SOFA.minX && hit.x < SOFA.maxX - 0.2 && hit.z > SOFA.minZ && hit.z < SOFA.maxZ ? hit : null;
    };
    const floorPoint = () => (ray.ray.intersectPlane(floorPlane, hit) ? hit : null);

    const onDown = (e: PointerEvent) => {
      if (!SHOW_DOG) return;
      setNdc(e);
      const picked = overController();
      if (picked) {
        if (picked.object.userData.skate) doSkate();
        else doGame((picked.object.userData.ctl as number | undefined) ?? 0);
        if (gameTipRef.current) gameTipRef.current.style.opacity = "0";
        return;
      }
      if (overDog()) {
        doPet();
        return;
      }
      const sp0 = seatPoint();
      if (!sp0 && overWindow()) {
        toggleSoundRef.current();
        return;
      }
      if (eggBusy()) return;
      const sp = seatPoint();
      if (sp) {
        doFeed(sp.x, sp.z, SOFA.h);
        return;
      }
      const p = floorPoint();
      if (p && p.x > 0.3 && p.x < ROOM.W && p.z > 0.3 && p.z < ROOM.D) doFeed(p.x, p.z);
    };
    const onMove = (e: PointerEvent) => {
      setNdc(e);
      const ctl = e.pointerType !== "touch" && !eggBusy() ? overController() : null; // no hints while another easter egg is running
      const dogOver = SHOW_DOG && !ctl && overDog();
      canvas.style.cursor = dogOver || ctl || (!seatPoint() && overWindow()) ? "pointer" : "default";
      const tip = gameTipRef.current;
      if (tip) {
        if (ctl && !ctl.object.userData.noTip && !(ctl.object.userData.skate && trickBusy(sim))) {
          if (gameTipText.current) gameTipText.current.textContent = (ctl.object.userData.tip as string) ?? "";
          ctl.object.getWorldPosition(tipPos).project(camera);
          const r = canvas.getBoundingClientRect();
          const ci = ctl.object.userData.ctl as number | undefined;
          const along = ctl.object.userData.skate || (ci !== undefined && room.items[ci]?.kind === "game");
          const rot = along ? ` rotate(${axisDeg(ctl.object.getWorldPosition(axisP2)).toFixed(1)}deg)` : "";
          tip.style.transform = `translate(${r.left + ((tipPos.x + 1) / 2) * r.width}px, ${r.top + ((1 - tipPos.y) / 2) * r.height - 26}px) translate(-50%, -100%)${rot}`;
          tip.style.opacity = "1";
        } else tip.style.opacity = "0";
      }
      // the next treat rides at the cursor's tip wherever a snack can be dropped
      const tr = treatRef.current;
      if (tr) {
        const spot = seatPoint() ?? floorPoint();
        const ok = SHOW_DOG && !eggBusy() && !dogOver && !ctl && e.pointerType !== "touch" && !!spot && spot.x > 0.3 && spot.x < ROOM.W && spot.z > 0.3 && spot.z < ROOM.D && sim.snacks.filter((k) => k.bites < 3).length < 3;
        if (ok) {
          const k = nextKind();
          if (tr.dataset.k !== k) {
            tr.dataset.k = k;
            tr.textContent = ICON[k];
          }
          tr.style.transform = `translate(${e.clientX + 6}px, ${e.clientY + 8}px)`;
          tr.style.opacity = "1";
        } else tr.style.opacity = "0";
      }
      const p = floorPoint();
      if (p) {
        pointer.x = p.x;
        pointer.z = p.z;
        pointer.has = true;
      }
      // hovering over it (or stroking it with a finger) pets it
      if (dogOver && sim.mode !== "sleep" && performance.now() / 1000 - lastPet > 1.3) {
        lastPet = performance.now() / 1000;
        doPet();
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    const onLeave = () => {
      if (gameTipRef.current) gameTipRef.current.style.opacity = "0";
      if (treatRef.current) treatRef.current.style.opacity = "0";
    };
    canvas.addEventListener("pointerleave", onLeave);

    const v = new THREE.Vector3();
    const place = (el: HTMLElement | null, x: number, y: number, z: number, anchor: string) => {
      if (!el) return;
      v.set(x, y, z).project(camera);
      const px = (v.x * 0.5 + 0.5) * vw;
      const py = (-v.y * 0.5 + 0.5) * vh;
      el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) ${anchor}`;
    };

    // day = warm golden hour; night = cool moonlight, with the lamps doing the work
    const C = (h: number) => new THREE.Color(h);
    const mix = (a: THREE.Color, b: THREE.Color, k: number) => a.clone().lerp(b, k);
    let nightAmt = nightRef.current ? 1 : 0;
    let windowAmt = 0;
    let windAmt = 0;
    let windSettling = true;
    const mixLights = (n: number) => {
      sun.color.copy(mix(C(0xffb865), C(0x8b9bff), n));
      sun.intensity = lerp(4.8, 0.8, n);
      hemi.color.copy(mix(C(0xffe3bd), C(0x6270b8), n));
      hemi.groundColor.copy(mix(C(0xe0a774), C(0x3a2f58), n));
      hemi.intensity = lerp(0.8, 0.5, n);
      fill.color.copy(mix(C(0xffd9b0), C(0x7c88d0), n));
      fill.intensity = lerp(0.7, 0.16, n);
      scene.environmentIntensity = lerp(0.32, 0.07, n);
      renderer.toneMappingExposure = lerp(1.0, 1.12, n);
      mount.style.opacity = "1";
      bg.style.opacity = String(n);
    };

    const dbg = { noFace: false };
    let uiKey = "";
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;

      // day <-> night
      nightAmt = lerp(nightAmt, nightRef.current ? 1 : 0, dt * 2.2);
      if (Math.abs(nightAmt - (nightRef.current ? 1 : 0)) < 0.002) nightAmt = nightRef.current ? 1 : 0;
      windowAmt = lerp(windowAmt, soundRef.current ? 1 : 0, dt * 1.6);
      windAmt = lerp(windAmt, soundRef.current ? 1 : 0, dt * 0.9);
      if (Math.abs(windowAmt - (soundRef.current ? 1 : 0)) < 0.002) windowAmt = soundRef.current ? 1 : 0;
      room.setNight(nightAmt, t);
      room.setWindow(windowAmt);
      if (windAmt > 0.003 || windSettling) {
        room.setWind(windAmt, t);
        windSettling = windAmt > 0.003;
      }
      mixLights(nightAmt);

      step(sim, dt, obstacles);
      // face the pointer when he has nothing else to do (never during the kickflip or the console game: he has his own facing then)
      if (sim.mode === "idle" && !sim.target && !trickBusy(sim) && !gameBusy(sim) && pointer.has && !dbg.noFace) {
        sim.yawTarget = Math.atan2(-(pointer.z - sim.z), pointer.x - sim.x);
      }

      // events from the sim
      while (sim.events.length) {
        const ev = sim.events.shift();
        if (ev === "heart") {
          lovedUntil = t + 1.9;
          spawnHearts();
        }
        if (ev === "crumbs") {
          for (let i = 0; i < 6; i++) {
            const m = ball(scene, 0.012 + Math.random() * 0.008, [0, 0, 0], crumbMat);
            m.castShadow = false;
            const fx = Math.cos(sim.yaw);
            const fz = -Math.sin(sim.yaw);
            m.position.set(sim.x + fx * MOUTH, 0.06, sim.z + fz * MOUTH);
            crumbs.push({
              m,
              v: new THREE.Vector3(fx * 0.3 + (Math.random() - 0.5) * 0.6, 0.7 + Math.random() * 0.7, fz * 0.3 + (Math.random() - 0.5) * 0.6),
              life: 0.7,
            });
          }
        }
      }
      for (let i = crumbs.length - 1; i >= 0; i--) {
        const c = crumbs[i];
        c.life -= dt;
        c.v.y -= 9 * dt;
        c.m.position.addScaledVector(c.v, dt);
        if (c.m.position.y < 0.015) {
          c.m.position.y = 0.015;
          c.v.set(0, 0, 0);
        }
        if (c.life <= 0) {
          scene.remove(c.m);
          c.m.geometry.dispose();
          crumbs.splice(i, 1);
        }
      }

      // the ball: it drops in, the sprite chases it, bats it away, and chases it again
      if (toy.on) {
        toy.age += dt;
        const spd = Math.hypot(toy.vx, toy.vz);
        toy.x += toy.vx * dt;
        toy.z += toy.vz * dt;
        const f = Math.exp(-dt * 1.7);
        toy.vx *= f;
        toy.vz *= f;
        const [cx, cz] = clampToFloor(toy.x, toy.z, obstacles);
        if (cx !== toy.x) toy.vx *= -0.5;
        if (cz !== toy.z) toy.vz *= -0.5;
        toy.x = cx;
        toy.z = cz;
        const fall = toy.age < 0.55 ? 1.5 * (1 - (toy.age / 0.55) ** 2) : 0;
        toy.mesh.position.set(toy.x, 0.085 + fall + Math.abs(Math.sin(t * 11)) * Math.min(0.1, spd * 0.07), toy.z);
        toy.mesh.rotation.z -= toy.vx * dt * 12;
        toy.mesh.rotation.x += toy.vz * dt * 12;
        if (toy.left > 0 && toy.age > 0.8 && sim.snacks.length === 0 && !sim.eating && (sim.mode === "idle" || sim.mode === "walk")) {
          const d = Math.hypot(toy.x - sim.x, toy.z - sim.z);
          if (d < 0.3 && spd < 0.7) {
            const a = Math.random() * Math.PI * 2;
            const v = 1.8 + Math.random() * 0.9;
            toy.vx = Math.cos(a) * v;
            toy.vz = Math.sin(a) * v;
            toy.left--;
            sim.target = null;
            sim.idleFor = 0;
            setMode(sim, "happy");
            if (toy.left === 0) {
              played++;
              sim.events.push("heart");
            }
          } else if (spd < 0.7) {
            sim.target = { x: toy.x, z: toy.z };
            sim.idleFor = 0;
            if (sim.mode !== "walk") setMode(sim, "walk");
          }
        }
        if (toy.left === 0) {
          toy.fade += dt;
          toy.mesh.scale.setScalar(Math.max(0.001, 1 - Math.max(0, toy.fade - 2.5) / 0.6));
          if (toy.fade > 3.1) {
            toy.on = false;
            toy.mesh.visible = false;
            toy.mesh.scale.setScalar(1);
          }
        }
      }

      if (sim.mode === "sleep") {
        nextZ -= dt;
        if (nextZ <= 0) {
          spawnZ();
          nextZ = 0.95;
        }
      }
      for (let i = zs3d.length - 1; i >= 0; i--) {
        const z = zs3d[i];
        z.life += dt;
        const k = z.life / z.max;
        z.s.position.y += (0.16 + 0.06 * k) * dt;
        z.s.position.x += z.vx * dt + Math.sin(z.life * 2.2) * 0.0025;
        z.s.position.z -= z.vx * dt * 0.9; // drifts off to the screen-right as it rises
        z.s.scale.setScalar(z.size * (0.5 + 0.9 * Math.min(1, k * 1.4)));
        (z.s.material as THREE.SpriteMaterial).opacity = Math.min(1, k * 6) * (1 - Math.max(0, (k - 0.55) / 0.45));
        if (z.life >= z.max) {
          scene.remove(z.s);
          (z.s.material as THREE.SpriteMaterial).dispose();
          zs3d.splice(i, 1);
        }
      }
      for (let i = hearts3d.length - 1; i >= 0; i--) {
        const h = hearts3d[i];
        h.life += dt;
        if (h.life < 0) continue;
        const k = h.life / h.max;
        h.s.position.y += (0.5 - 0.25 * k) * dt;
        h.s.position.x += h.vx * dt + Math.sin(h.life * 5) * 0.003;
        h.s.position.z += h.vz * dt;
        const pop = k < 0.15 ? k / 0.15 : 1;
        h.s.scale.setScalar(h.size * (0.4 + 0.6 * pop) * (1 + 0.15 * Math.sin(h.life * 8)));
        (h.s.material as THREE.SpriteMaterial).opacity = Math.min(1, k * 8) * (1 - Math.max(0, (k - 0.6) / 0.4));
        if (h.life >= h.max) {
          scene.remove(h.s);
          (h.s.material as THREE.SpriteMaterial).dispose();
          hearts3d.splice(i, 1);
        }
      }

      // pose
      const walking = sim.mode === "walk";
      pose.t = t;
      pose.walk = lerp(pose.walk, walking ? 1 : 0, dt * 8);
      if (walking) pose.phase += dt * 11;
      pose.crouch = lerp(pose.crouch, sim.mode === "sleep" ? 1 : sim.game !== null ? 0.4 : 0, dt * 3);
      pose.headDown = lerp(pose.headDown, sim.mode === "eat" ? 0.92 + 0.08 * Math.sin(t * 14) : sim.game !== null && sim.gameKind === "read" ? 0.3 : 0, dt * 9);
      const tt = sim.trick;
      pose.happy = lerp(pose.happy, sim.mode === "happy" || (tt !== null && tt > 2.05 && tt < 2.8) ? 1 : 0, dt * 10);
      blinkIn -= dt;
      pose.blink = blinkIn < 0 ? 1 : 0;
      if (blinkIn < -0.14) blinkIn = 2.5 + Math.random() * 3;
      pose.wag = sim.mode === "happy" ? 15 : sim.mode === "walk" ? 6 : sim.mode === "eat" ? 4 : sim.mode === "sleep" ? 0.7 : 2.2;
      dog.setPose(pose);
      dog.setHeadphones(sim.game !== null && sim.gameKind === "game"); // gaming headphones go on once he is in the chair
      const onBed = Math.hypot(sim.x - BED.x, sim.z - BED.z) < 0.3 ? 1 : 0;
      bedLift = lerp(bedLift, onBed, dt * 5);
      dog.root.position.set(sim.x, 0.03 + (BED_TOP - 0.01) * bedLift + sim.lift, sim.z);
      dog.root.rotation.y = sim.yaw;
      dogShadow.position.set(sim.x, 0.02 + sim.lift * (sim.hop ? 0 : 1), sim.z);
      dogShadow.scale.setScalar(1 + 0.25 * pose.crouch);

      // the TV: switches on while he plays, shows the title and a short clip, then switches off again
      {
        const tv = room.tv;
        if (sim.game !== null && sim.gameKind === "game") {
          const on = drawTv(tvCtx, sim.game);
          tv.screen.visible = on;
          if (on) tv.tex.needsUpdate = true;
          tv.light.intensity = tvGlow(sim.game) * 7;
        } else {
          if (tv.screen.visible) tv.screen.visible = false;
          tv.light.intensity = 0;
        }
      }

      {
        const st = sim.ctlState;
        const cc = sim.ctl >= 0 ? room.items[sim.ctl] : null;
        let reading = false;
        if (cc && st !== "home") {
          if (!ctlAway) {
            cc.grp.getWorldPosition(ctlHomeP);
            cc.grp.getWorldQuaternion(ctlHomeQ);
            scene.attach(cc.grp);
            ctlAway = true;
            ctlActive = cc;
          }
          // held in front of his tummy, tilted up a little while he plays
          const playing = sim.game !== null;
          const fx = Math.cos(sim.yaw);
          const fz = -Math.sin(sim.yaw);
          const bob = sim.mode === "walk" ? Math.sin(pose.phase) * 0.012 : playing ? Math.sin(t * 19) * 0.006 : 0;
          const reach = cc.kind === "read" ? (playing ? 0.46 : 0.4) : 0.3; // a book is bigger: held further out so it clears his belly
          ctlHoldP.set(sim.x + fx * reach, sim.lift + (cc.kind === "read" ? (playing ? 0.12 : 0.24) : 0.27) + bob, sim.z + fz * reach);
          if (cc.kind === "read") ctlEuler.set(playing ? -0.35 : -0.6, sim.yaw + Math.PI / 2, 0, "YXZ"); // the cover faces him
          else ctlEuler.set(playing ? Math.sin(t * 13) * 0.05 : 0, sim.yaw, playing ? 0.45 : 0.15, "YXZ");
          ctlHoldQ.setFromEuler(ctlEuler);
          if (st === "carried") {
            cc.grp.position.copy(ctlHoldP);
            cc.grp.quaternion.copy(ctlHoldQ);
            if (playing && cc.kind === "read") {
              // settled on the sofa he opens it: an open book, half as big again
              reading = true;
              const ob = room.openBook;
              if (cc.cover && ob.cover.color.getStyle() !== cc.cover) ob.cover.color.set(cc.cover);
              ob.grp.position.copy(ctlHoldP);
              ob.grp.quaternion.copy(ctlHoldQ);
              ob.grp.scale.setScalar(1.5);
            }
          } else {
            const u = clamp01(sim.ctlT / 0.9);
            const e = u * u * (3 - 2 * u);
            const from = st === "lifting" ? ctlHomeP : ctlHoldP;
            const to = st === "lifting" ? ctlHoldP : ctlHomeP;
            cc.grp.position.lerpVectors(from, to, e);
            cc.grp.position.y += 0.28 * Math.sin(Math.PI * u);
            if (st === "lifting") cc.grp.quaternion.slerpQuaternions(ctlHomeQ, ctlHoldQ, e);
            else cc.grp.quaternion.slerpQuaternions(ctlHoldQ, ctlHomeQ, e);
          }
        } else if (ctlAway && ctlActive) {
          // back on the console exactly where it started
          ctlActive.parent.add(ctlActive.grp);
          ctlActive.grp.position.copy(ctlActive.pos);
          ctlActive.grp.rotation.set(0, ctlActive.rotY, 0);
          ctlActive.grp.scale.setScalar(ctlActive.scale);
          ctlActive.grp.visible = true;
          ctlAway = false;
          ctlActive = null;
        }
        room.openBook.grp.visible = reading;
        if (ctlActive) ctlActive.grp.visible = !reading;
      }

      // kickflip: the board pops up under him, he crouches, ollies, the board flips once, he lands on it
      if (tt !== null) {
        const base = 0.03 + (BED_TOP - 0.01) * bedLift;
        const pop = tt < 0.35 ? 1 + 2.7 * Math.pow(tt / 0.35 - 1, 3) + 1.7 * Math.pow(tt / 0.35 - 1, 2) : 1;
        const out = clamp01((tt - 2.75) / 0.3);
        board.visible = true;
        board.scale.setScalar(Math.max(0.001, pop * (1 - out) * BOARD_SCALE));
        let sprY = 0.075 + 0.0835 * (BOARD_SCALE - 1);
        let boardY = 0;
        let flip = 0;
        let sy = 1;
        if (tt >= 0.35 && tt < 0.75) sy = 1 - 0.2 * Math.sin(((tt - 0.35) / 0.4) * Math.PI * 0.5);
        if (tt >= 0.75 && tt < 1.75) {
          const u = (tt - 0.75) / 1.0;
          sprY += 0.5 * Math.sin(Math.PI * u);
          boardY = 0.34 * Math.sin(Math.PI * clamp01((u - 0.06) / 0.94));
          const f = clamp01((u - 0.12) / 0.66);
          flip = (f * f * (3 - 2 * f)) * Math.PI * 2;
          sy = u < 0.45 ? 1.14 : 1;
        } else if (tt >= 1.75 && tt < 2.05) sy = 1 - 0.18 * Math.sin(((tt - 1.75) / 0.3) * Math.PI);
        qYaw.setFromAxisAngle(AY, sim.yaw + Math.PI / 2); // the board runs across his feet
        qRoll.setFromAxisAngle(AX, flip);
        board.quaternion.copy(qYaw).multiply(qRoll);
        board.position.set(sim.x, base + boardY, sim.z);
        dog.root.position.y = base + sprY;
        dog.root.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));
        dogShadow.scale.setScalar(1 - 0.35 * Math.sin(Math.PI * clamp01((tt - 0.75) / 1.0)));
        if (tt >= 2.05 && !trickHeart) {
          trickHeart = true;
          sim.events.push("heart");
        }
      } else {
        trickHeart = false;
        if (board.visible) board.visible = false;
        dog.root.scale.set(1, 1, 1);
      }

      // the board he fetches: lifted off the floor, carried upright in front of him, put back after
      {
        const bs = sim.boardState;
        const rb = room.restingBoard;
        if (bs === "home") {
          rb.visible = true;
          rb.position.set(BOARD_AT.x, 0, BOARD_AT.z);
          rb.rotation.set(0, 0, 0);
        } else {
          rb.visible = tt === null; // during the trick the board is the one under his feet
          const bfx = Math.cos(sim.yaw);
          const bfz = -Math.sin(sim.yaw);
          const bob = sim.mode === "walk" ? Math.sin(pose.phase) * 0.012 : 0;
          boardHoldP.set(sim.x + bfx * 0.34, sim.lift + 0.3 + bob, sim.z + bfz * 0.34);
          boardHoldQ.setFromEuler(boardEuler.set(0, sim.yaw, 1.15, "YXZ")); // standing on its tail, nose up
          if (bs === "carried") {
            rb.position.copy(boardHoldP);
            rb.quaternion.copy(boardHoldQ);
          } else {
            const u = clamp01(sim.boardT / 0.9);
            const e = u * u * (3 - 2 * u);
            const lifting = bs === "lifting";
            rb.position.lerpVectors(lifting ? boardHomeP : boardHoldP, lifting ? boardHoldP : boardHomeP, e);
            rb.position.y += 0.2 * Math.sin(Math.PI * u);
            rb.quaternion.slerpQuaternions(lifting ? boardHomeQ : boardHoldQ, lifting ? boardHoldQ : boardHomeQ, e);
          }
        }
      }

      // snacks
      const alive = new Set<number>();
      for (const sn of sim.snacks) {
        alive.add(sn.id);
        let g = snackMeshes.get(sn.id);
        if (!g) {
          g = makeSnack(sn.kind);
          g.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
          scene.add(g);
          snackMeshes.set(sn.id, g);
        }
        const fall = 0.55;
        const y = sn.age < fall ? 1.0 * (1 - (sn.age / fall) ** 2) : 0.07 * Math.abs(Math.sin((sn.age - fall) * 9)) * Math.exp(-(sn.age - fall) * 5);
        g.position.set(sn.x, y + sn.h, sn.z);
        g.rotation.y = sn.age * (sn.age < fall ? 4 : 0.4);
        g.scale.setScalar(Math.max(0.01, 0.5 * (1 - 0.3 * sn.bites)));
      }
      for (const [id, g] of snackMeshes) {
        if (!alive.has(id)) {
          scene.remove(g);
          g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
          snackMeshes.delete(id);
        }
      }

      if (treatRef.current && treatRef.current.style.opacity !== "0" && eggBusy()) treatRef.current.style.opacity = "0";

      // easter-egg hints that pop up by themselves, one at a time
      if (SHOW_DOG) {
        const nowMs = performance.now();
        const pill = hintRef.current;
        const ghost = ghostRef.current;
        const hoverTip = gameTipRef.current?.style.opacity === "1";
        const hintBusy = eggBusy() || hoverTip || document.hidden;
        // once an egg sequence finishes, wait at least 6 s before the next hint
        const eggNow = eggBusy();
        if (eggWasBusy && !eggNow) nextHintAt = Math.max(nextHintAt, nowMs + 6000);
        eggWasBusy = eggNow;
        if (hint && (hintBusy || nowMs > hint.end || (hint.kind === "food" && lastFeedAt > hint.start))) {
          hint = null;
          auraOff();
          if (pill) pill.style.opacity = "0";
          if (ghost) ghost.style.opacity = "0";
          // with only one hint left to show, repeat it far less often
          nextHintAt = nowMs + (openHints <= 1 ? 22000 + Math.random() * 20000 : 5000 + Math.random() * 9000);
        }
        // dev only: window.__hintForce = "food" | "read" | "game" | "skate" shows that hint right away
        const forced = process.env.NODE_ENV !== "production" ? (window as unknown as { __hintForce?: Hint["kind"] }).__hintForce : undefined;
        const kinds: Hint["kind"][] = ["skate", "read", "game"];
        if (!tracked.current.feed) kinds.push("food", "food"); // only nudge visitors who haven't found feeding yet
        // an egg the visitor has already tried this session gets no more hints
        const open = kinds.filter((k) => !(k === "skate" && tracked.current.skate) && !(k === "read" && tracked.current.read) && !(k === "game" && tracked.current.game));
        openHints = open.length;
        const pool = open.length > 1 ? open.filter((k) => k !== lastHintKind) : open;
        if (!pool.length) nextHintAt = nowMs + 8000;
        if (!hint && shown && !hintBusy && (forced || (nowMs >= nextHintAt && pool.length))) {
          const kind = forced ?? pool[Math.floor(Math.random() * pool.length)];
          if (forced) (window as unknown as { __hintForce?: string }).__hintForce = undefined;
          lastHintKind = kind;
          const at = new THREE.Vector3();
          let text = "";
          let icon: string | undefined;
          let target: THREE.Object3D[] | undefined;
          if (kind === "skate") {
            target = [room.restingBoard];
            at.set(BOARD_AT.x, 0.12, BOARD_AT.z);
            text = "do a kickflip!";
          } else if (kind === "food") {
            // somewhere on the open floor at the front of the room
            const r = Math.sqrt(Math.random()) * 0.85;
            const th = Math.random() * Math.PI * 2;
            const [fx, fz] = clampToFloor(3.68 + r * Math.cos(th) * 0.425 + r * Math.sin(th) * 0.69, 3.48 - r * Math.cos(th) * 0.665 + r * Math.sin(th) * 0.775, obstacles);
            at.set(fx, 0, fz);
            icon = ICON[KINDS[Math.floor(Math.random() * KINDS.length)]];
          } else {
            // the whole set glows together: both controllers, or every book in the stack
            const same = room.items.filter((c) => c.kind === kind);
            target = kind === "read" ? room.stackBooks : same.map((c) => c.grp);
            const tmp = new THREE.Vector3();
            target.forEach((o) => at.add(o.getWorldPosition(tmp)));
            at.divideScalar(target.length);
            text = kind === "read" ? "read!" : "play Grand Theft Haewon!";
          }
          hint = { kind, start: nowMs, end: nowMs + (kind === "food" ? 2900 : 3400), at, text, icon, target };
          if (target) auraOn(target);
          if (kind === "food" && ghost) ghost.textContent = icon ?? "";
          if (kind !== "food" && hintText.current) hintText.current.textContent = text;
        }
        if (hint) {
          const age = (nowMs - hint.start) / 1000;
          const len = (hint.end - hint.start) / 1000;
          const r = canvas.getBoundingClientRect();
          if (hint.kind === "food") {
            // a see-through snack drops from above onto the floor, bounces once, sits a moment and fades
            const fall = Math.min(1, age / 0.8);
            let y = 0.95 * (1 - fall * fall);
            if (age > 0.8) y = 0.07 * Math.abs(Math.sin((age - 0.8) * 7)) * Math.exp(-(age - 0.8) * 3.2);
            hintP.set(hint.at.x, y, hint.at.z).project(camera);
            const fade = Math.min(1, age / 0.25) * Math.min(1, Math.max(0, (len - age) / 0.5));
            if (ghost) {
              ghost.style.transform = `translate(${r.left + ((hintP.x + 1) / 2) * r.width}px, ${r.top + ((1 - hintP.y) / 2) * r.height}px) translate(-50%, -78%)`;
              ghost.style.opacity = String(0.72 * fade);
            }
          } else if (pill) {
            hintP.copy(hint.at).project(camera);
            const k = Math.min(1, age / 0.38);
            const pop = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); // easeOutBack: starts small, overshoots a touch, settles
            const rot = hint.kind === "skate" || hint.kind === "game" ? ` rotate(${axisDeg(hint.at).toFixed(1)}deg)` : "";
            pill.style.transform = `translate(${r.left + ((hintP.x + 1) / 2) * r.width}px, ${r.top + ((1 - hintP.y) / 2) * r.height - 26}px) translate(-50%, -100%)${rot} scale(${pop.toFixed(3)})`;
            pill.style.opacity = age < len - 0.35 ? "1" : "0";
          }
          // the item itself gets a rainbow aura traced around it while its hint is up
          const gfade = Math.min(1, age / 0.35) * Math.min(1, Math.max(0, (len - age) / 0.5));
          if (hint.kind === "food") {
            if (ghost) ghost.style.filter = `grayscale(0.1) drop-shadow(0 0 2px #f0a0ff) drop-shadow(0 0 7px rgba(240,160,255,.85))`;
          } else {
            for (const l of auraLayers) l.m.opacity = l.a * gfade;
          }
        }
      }

      // overlay anchors: the message sits centred just under the room's front corner
      if (dockRef.current) {
        v.set(ROOM.W, -0.35, ROOM.D).project(camera);
        const cxp = (v.x * 0.5 + 0.5) * vw;
        const cyp = (-v.y * 0.5 + 0.5) * vh;
        const dw = dockRef.current.offsetWidth;
        const lx = Math.min(Math.max(cxp - dw / 2, 8), Math.max(8, vw - dw - 8));
        const ph = panelRef.current?.offsetHeight ?? 0;
        // on a phone the message drops to just under the diorama instead of straddling its corner
        const ty = Math.min(vw < 640 ? cyp + 14 : cyp - ph / 2, vh - dockRef.current.offsetHeight - 6);
        dockRef.current.style.transform = `translate(${lx.toFixed(1)}px, ${ty.toFixed(1)}px)`;
      }
      place(bubbleRef.current, sim.x, 0.95 - 0.2 * pose.crouch + sim.lift, sim.z, "translate(-50%, -100%)");
      sim.atExit = null;
      const mood: Mood = sim.game !== null && sim.gameKind === "read" ? "read" : sim.mode === "sleep" ? "sleep" : t < lovedUntil ? "love" : sim.mode === "eat" ? "eat" : "none";
      const next: Ui = { hearts: hearts(sim), mood, petted: sim.petted, fed: sim.fed, played, food: mood === "eat" && sim.eating ? (FOOD_ICON[sim.eating.kind] ?? "") : "" };
      const key = `${next.hearts}|${next.mood}|${next.petted}|${next.fed}|${next.played}|${next.food}`;
      if (key !== uiKey) {
        uiKey = key;
        setUi(next);
      }

      // reflection pass (mirrored camera, everything below the floor clipped away)
      camera.getWorldDirection(fwd);
      mirrorCam.left = camera.left;
      mirrorCam.right = camera.right;
      mirrorCam.top = camera.top;
      mirrorCam.bottom = camera.bottom;
      mirrorCam.zoom = camera.zoom;
      mirrorCam.updateProjectionMatrix();
      mirrorCam.up.set(0, -1, 0);
      mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
      mirrorCam.lookAt(camera.position.x + fwd.x * 40, -(camera.position.y + fwd.y * 40), camera.position.z + fwd.z * 40);
      mirrorCam.updateMatrixWorld();
      reflUniforms.uReflVP.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
      reflUniforms.uStrength.value = lerp(0.2, 0.3, nightAmt);
      const floorMesh = room.group.children.find((c) => (c as THREE.Mesh).material === fm);
      if (floorMesh) floorMesh.visible = false;
      ground.visible = false;
      renderer.clippingPlanes = [mirrorPlane];
      renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, mirrorCam);
      renderer.setRenderTarget(null);
      renderer.clippingPlanes = [];
      ground.visible = true;
      if (floorMesh) floorMesh.visible = true;

      renderer.render(scene, camera);
      if (!shown) {
        shown = true;
        setReady(true); // the first real frame is on screen: lift the loading veil
      }
    };
    raf = requestAnimationFrame(frame);
    if (process.env.NODE_ENV !== "production") {
      // dev-only: look at something close up from the console, e.g. __clay.focus(4.6, 0.6, 4.4, 4)
      (window as unknown as Record<string, unknown>).__clay = {
        sim,
        dbg,
        tv: (t: number) => drawTv(tvCtx, t),
        tvCanvas: room.tv.canvas,
        clamp: (x: number, z: number) => clampToFloor(x, z, obstacles),
        floorAt: (nx: number, ny: number) => {
          ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
          const v = new THREE.Vector3();
          return ray.ray.intersectPlane(floorPlane, v) ? [v.x, v.z] : null;
        },
        focus: (x: number, y: number, z: number, zoom = 3) => {
          camera.position.copy(target).add(new THREE.Vector3(1, 0.88, 1).normalize().multiplyScalar(40)).add(new THREE.Vector3(x, y, z).sub(target));
          camera.lookAt(new THREE.Vector3(x, y, z));
          camera.zoom = zoom;
          camera.updateProjectionMatrix();
        },
      };
    }

    return () => {
      disposed = true;
      void disposed;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      rt.dispose();
      envTex.dispose();
      pmrem.dispose();
      disposeKit();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      audio.current?.dispose();
      audio.current = null;
      api.current = null;
    };
  }, []);

  const bubble =
    ui.mood === "read" ? <span /> : ui.mood === "love" ? <Heart big /> : ui.mood === "eat" ? <Yum icon={ui.food} /> : null;

  return (
    <main
      className="fixed inset-0 select-none overflow-hidden text-[#5b3d26]"
      style={{ background: "radial-gradient(120% 95% at 42% 38%, #fde0b0 0%, #f2b583 50%, #d8895c 100%)" }}
    >
      <div ref={bgRef} className="pointer-events-none absolute inset-0 opacity-0" style={{ background: "radial-gradient(120% 95% at 42% 38%, #3b2c58 0%, #231b3d 55%, #120e24 100%)" }} />
      <div ref={mountRef} className="absolute inset-0" />

      {/* loading veil: while the 3D room is being built, show a calm loading state instead of half-placed controls */}
      <div
        role="status"
        aria-live="polite"
        aria-hidden={ready || failed}
        className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 transition-opacity duration-700"
        style={{
          opacity: ready || failed ? 0 : 1,
          pointerEvents: ready || failed ? "none" : "auto",
          background: night ? "radial-gradient(120% 95% at 42% 38%, #3b2c58 0%, #231b3d 55%, #120e24 100%)" : "radial-gradient(120% 95% at 42% 38%, #fde0b0 0%, #f2b583 50%, #d8895c 100%)",
        }}
      >
        <div className="clay-glass flex items-center gap-1.5 rounded-full px-6 py-4" style={{ color: night ? "#f7edff" : "#46315f" }}>
          {[0, 1, 2].map((i) => (
            <span key={i} className="relative z-10 block h-2.5 w-2.5 rounded-full bg-current" style={{ animation: "clay-load 1.1s ease-in-out infinite", animationDelay: `${i * 0.16}s` }} />
          ))}
        </div>
        <p className="text-[14px] font-semibold" style={{ color: night ? "#f3eafd" : "#5a3a24", textShadow: night ? "0 1px 3px rgba(10,6,24,.7)" : "0 1px 0 rgba(255,255,255,.5)" }}>
          Setting up the living room…
        </p>
      </div>

      {failed && (
        <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
          <p className="max-w-xs text-base">I&apos;m making some updates to haewon.fyi. Back soon!</p>
        </div>
      )}

      <div className="absolute right-4 top-4 flex items-center gap-2.5 sm:right-6 sm:top-6">
        <button
          type="button"
          aria-pressed={sound}
          aria-label={sound ? "Turn the sound off" : "Turn the sound on"}
          onClick={() => toggleSoundRef.current()}
          className="clay-glass clay-glass-sm flex h-10 w-10 items-center justify-center rounded-full"
          style={{ color: night ? "#f3e8ff" : "#46315f" }}
        >
          {sound ? <Volume /> : <Muted />}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={night}
          aria-label={night ? "Switch to day" : "Switch to night"}
          onClick={() => {
            nightRef.current = !nightRef.current;
            setNight(nightRef.current);
            audio.current?.setNight(nightRef.current);
          }}
          className="clay-glass clay-glass-sm relative h-10 w-[5.5rem] rounded-full"
          style={{ backgroundColor: night ? "rgba(70,50,130,.55)" : "rgba(255,255,255,0)" }}
        >
          <span aria-hidden className="absolute left-0 top-0 flex h-full w-10 items-center justify-center">
            <Sun />
          </span>
          <span aria-hidden className="absolute right-0 top-0 flex h-full w-10 items-center justify-center">
            <Moon />
          </span>
          <span
            className="clay-knob absolute z-10 flex h-10 w-10 items-center justify-center rounded-full"
            style={{ top: "-1.5px", transform: `translateX(${night ? 3 : 0}rem)` }}
          >
            {night ? <Moon /> : <Sun />}
          </span>
        </button>
      </div>

      {/* the treat that rides at the cursor */}
      <div
        ref={gameTipRef}
        aria-hidden
        className="clay-glass clay-glass-sm pointer-events-none fixed left-0 top-0 z-30 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium leading-none opacity-0 transition-opacity duration-150"
        style={{ color: night ? "#f7edff" : "#46315f", transition: "opacity 150ms ease" }}
      >
        <span ref={gameTipText} className="relative z-10">play Grand Theft Haewon!</span>
      </div>
      <div
        ref={hintRef}
        aria-hidden
        className="clay-glass clay-glass-sm pointer-events-none fixed left-0 top-0 z-30 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium leading-none opacity-0 transition-opacity duration-300"
        style={{ color: night ? "#f7edff" : "#46315f", transition: "opacity 300ms ease", transformOrigin: "50% 100%" }}
      >
        <span ref={hintText} className="relative z-10" />
      </div>
      <div ref={ghostRef} aria-hidden className="pointer-events-none fixed left-0 top-0 z-30 text-[26px] leading-none opacity-0 will-change-transform" style={{ filter: "grayscale(0.2) drop-shadow(0 2px 3px rgba(95,60,150,.3))" }} />
      <div ref={treatRef} aria-hidden className="pointer-events-none fixed left-0 top-0 z-30 text-[22px] leading-none opacity-0 transition-opacity duration-150 will-change-transform" style={{ filter: "drop-shadow(0 2px 3px rgba(95,60,150,.35))" }} />

      {/* thought bubble that follows him */}
      <div ref={bubbleRef} className="pointer-events-none absolute left-0 top-0 will-change-transform">
        {SHOW_DOG && bubble && (
          <div className="origin-bottom scale-[0.7] sm:scale-100">
            <div className="relative">
              {ui.mood === "read" ? (
                <div key="read" className="clay-pop clay-glass clay-glass-sm pointer-events-auto whitespace-nowrap rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-none" style={{ color: night ? "#f7edff" : "#46315f" }}>
                  <a href={GOODREADS_URL} target="_blank" rel="noopener noreferrer" onClick={() => track("offline-goodreads")} className="relative z-10 underline decoration-current/40 underline-offset-2 hover:decoration-current">
                    currently reading
                  </a>
                  <span className="relative z-10">
                    : <i>{readTitle}</i>
                  </span>
                </div>
              ) : (
                <div key={ui.mood} className="clay-pop clay-glass clay-glass-sm flex h-12 w-12 items-center justify-center rounded-full">
                  {bubble}
                </div>
              )}
              <span className="clay-glass clay-glass-sm absolute left-1/2 top-full mt-1 block h-2.5 w-2.5 -translate-x-[2px] rounded-full" />
              <span className="clay-glass clay-glass-sm absolute left-1/2 top-full mt-[17px] block h-1.5 w-1.5 -translate-x-[6px] rounded-full" />
            </div>
          </div>
        )}
      </div>

      {/* the message: a liquid-glass bubble centred over the room's front corner */}
      <div ref={dockRef} className="pointer-events-none absolute left-0 top-0 flex w-[20rem] max-w-[calc(100%-16px)] flex-col items-center will-change-transform">
        <div ref={panelRef} className="clay-glass pointer-events-auto relative w-full rounded-[26px] px-4 pb-3 pt-4 text-center">
          <p className="relative z-10 text-pretty text-[14px] leading-snug" style={{ color: night ? "#f7edff" : "#46315f", textShadow: night ? "0 1px 2px rgba(30,15,60,.6)" : "0 1px 0 rgba(255,255,255,.55)" }}>
            I&apos;m out making some updates to haewon.fyi. Meanwhile, get comfy. I&apos;ll be home soon!
          </p>
          <p className="relative z-10 mt-2 text-[10.5px] opacity-70" style={{ color: night ? "#f0e2ff" : "#46315f" }}>
            <a
              href={site.socials.find((l) => l.label === "LinkedIn")?.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("offline-linkedin")}
              className="underline decoration-current/40 underline-offset-2 transition-opacity hover:opacity-100 hover:decoration-current"
            >
              Haewon Hwang
            </a>{" "}
            · Made in NYC ♡
          </p>
        </div>
      </div>

      <style>{`
        .clay-btn { background:#f6caa0; color:#5b3d26; box-shadow:0 4px 0 #d79d6c, inset 0 2px 0 rgba(255,255,255,.6); transition:transform .08s, box-shadow .08s; }
        .clay-btn:hover { background:#f9d4b0; }
        .clay-btn:active { transform: translateY(3px); box-shadow:0 1px 0 #d79d6c, inset 0 2px 0 rgba(255,255,255,.6); }
        .clay-track { box-shadow: inset 0 3px 0 rgba(60,35,20,.25), 0 3px 0 rgba(120,75,45,.45); transition: background .5s; }
        .clay-knob { left:-1.5px; background: radial-gradient(circle at 35% 30%, #ffffff, rgba(255,240,250,.9) 55%, rgba(220,205,255,.85)); border:0; box-shadow: 0 4px 10px rgba(95,60,150,.25); transition: transform .6s cubic-bezier(.3,1.5,.5,1); }
        .clay-glass { background: linear-gradient(140deg, rgba(255,255,255,.4) 0%, rgba(226,212,255,.2) 34%, rgba(255,210,236,.2) 62%, rgba(196,232,255,.28) 100%); backdrop-filter: blur(14px) saturate(1.8); -webkit-backdrop-filter: blur(14px) saturate(1.8); border: 1.5px solid rgba(255,255,255,.75); box-shadow: inset 0 3px 7px rgba(255,255,255,.95), inset 0 -14px 26px rgba(176,150,255,.34), inset 10px 0 22px rgba(255,170,225,.26), inset -10px 0 22px rgba(150,220,255,.28), 0 16px 36px rgba(95,60,150,.28), 0 2px 0 rgba(255,255,255,.5); overflow: visible; }
        .clay-glass-sm { transition: background-color .5s, transform .08s; border: 1px solid rgba(255,255,255,.55); box-shadow: inset 0 -6px 10px rgba(176,150,255,.18), 0 6px 14px rgba(95,60,150,.2); }
        button.clay-glass-sm:active { transform: translateY(2px); }
        .clay-glass-sm::after { display:none; }
        .clay-glass::before { content:""; position:absolute; inset:0; border-radius:inherit; pointer-events:none; background: conic-gradient(from 0deg at 50% 50%, rgba(255,120,200,.35), rgba(120,180,255,.38), rgba(120,255,220,.3), rgba(255,230,120,.3), rgba(190,120,255,.38), rgba(255,120,200,.35)); mix-blend-mode: soft-light; opacity:.9; animation: clay-iri 9s linear infinite; }
        .clay-glass::after { content:""; position:absolute; left:9%; right:9%; top:5px; height:26%; border-radius: 24px 24px 50% 50% / 22px 22px 100% 100%; pointer-events:none; background: linear-gradient(180deg, rgba(255,255,255,.6), rgba(255,255,255,0)); filter: blur(.6px); }
        .clay-glass-tail { position:absolute; left:50%; top:-9px; width:20px; height:20px; transform: translateX(-50%) rotate(45deg); border-radius: 5px 0 0 0; background: linear-gradient(135deg, rgba(255,255,255,.75), rgba(226,212,255,.4)); border-left:1.5px solid rgba(255,255,255,.8); border-top:1.5px solid rgba(255,255,255,.8); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); pointer-events:none; }
        .clay-gbtn { position:relative; color:#46315f; background: linear-gradient(160deg, rgba(255,255,255,.85), rgba(235,222,255,.55) 55%, rgba(255,222,240,.6)); border:1.5px solid rgba(255,255,255,.9); box-shadow: inset 0 2px 3px rgba(255,255,255,.95), inset 0 -4px 8px rgba(170,140,255,.28), 0 4px 10px rgba(95,60,150,.22); transition: transform .08s, box-shadow .08s; }
        .clay-gbtn:hover { filter: brightness(1.05) saturate(1.15); }
        .clay-gbtn:active { transform: translateY(2px); box-shadow: inset 0 2px 3px rgba(255,255,255,.95), inset 0 -2px 5px rgba(170,140,255,.28), 0 1px 3px rgba(95,60,150,.2); }
        @keyframes clay-iri { to { filter: hue-rotate(360deg); } }
        @keyframes clay-load { 0%, 80%, 100% { transform: translateY(0); opacity: .45; } 40% { transform: translateY(-7px); opacity: 1; } }
        .clay-pop { animation: clay-pop .28s cubic-bezier(.3,1.6,.5,1) both; }
        @keyframes clay-pop { from { transform: scale(.4); opacity:0 } to { transform: scale(1); opacity:1 } }
        @keyframes clay-float { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
      `}</style>
    </main>
  );
}

function Volume() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}

function Muted() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}

function Sun() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none" stroke="#c9801d" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" fill="#f2a93b" stroke="#c9801d" />
      <path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7" />
    </svg>
  );
}

function Moon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#f6d77a" stroke="#c9a040" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function Heart({ empty = false, big = false }: { empty?: boolean; big?: boolean }) {
  const s = big ? 26 : 24;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 21s-8-5.3-8-11.2C4 6.6 6.2 4.5 8.7 4.5c1.5 0 2.7.7 3.3 1.9.6-1.2 1.8-1.9 3.3-1.9 2.5 0 4.7 2.1 4.7 5.3C20 15.7 12 21 12 21z"
        fill={empty ? "#f4dcc4" : "#e5655f"}
        stroke={empty ? "#d9b794" : "#c24a45"}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Yum({ icon }: { icon: string }) {
  return <span className="text-xl leading-none">{icon || "♪"}</span>;
}
