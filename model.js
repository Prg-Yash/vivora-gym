import * as THREE from 'three';

export function createDumbbell(host, toggle, motion, getProgress) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(29, 1, 0.1, 100);
  const model = new THREE.Group();
  scene.add(model);
  const uniforms = {
    roughness: { value: 0.1 },
    noiseScale: { value: 9 },
    tint: { value: new THREE.Color('#fff') },
  };
  // Reflections of a striped studio and thin-film color on machined metal.
  const metal = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 n, pos, local;
      void main() {
        n=normalMatrix*normal;
        local=position;
        vec4 v=modelViewMatrix*vec4(position,1.);
        pos=v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec3 n,pos,local;
      uniform float roughness, noiseScale;
      uniform vec3 tint;
      void main(){
        vec3 normal=normalize(n);
        vec3 eye=normalize(-pos);
        vec3 r=reflect(-eye,normal);
        float a=atan(r.z,r.x);
        float m=noiseScale;
        float ripple=sin((pos.x+pos.y)*m+sin(pos.z*4.))*0.32+sin(pos.y*m*.63+pos.x)*.4;
        float phase=2.7*a+3.*r.y+1.7*ripple;
        vec3 oil=vec3(.82,.84,.76)+.12*cos(phase+vec3(0.,2.1,4.2));
        float stripe=.5+.5*sin(a*4.+1.3*sin(r.y*5.0)+.35*ripple);
        float level=.32+.65*smoothstep(.12,.72,stripe);
        level+=.55*smoothstep(.83,.97,abs(r.y));
        level+=.36*pow(max(0.,cos(13.*a+r.y*7.)),12.);
        level+=.17*pow(1.-max(0.,dot(eye,normal)),2.);
        float brush=fract(sin(dot(floor(local*580.),vec3(12.9898,78.233,41.234)))*43758.545);
        vec3 c=mix(oil*level,vec3(.68),roughness*.81);
        c+=.074*(brush-.5);
        gl_FragColor=vec4(c*sqrt(tint),1.);
      }`,
  });
  const dark = new THREE.MeshBasicMaterial({ color: 0x434638 });
  function disc(x, r, depth, material = metal, bevel = 0.012) {
    const d = depth / 2;
    const b = Math.min(bevel, d * 0.75);
    const profile = [
      [0, -d],
      [r - b, -d],
      [r, -d + b],
      [r, d - b],
      [r - b, d],
      [0, d],
    ];
    const shape = new THREE.LatheGeometry(
      profile.map((pair) => new THREE.Vector2(...pair)),
      56,
    );
    const mesh = new THREE.Mesh(shape, material);
    mesh.rotation.z = -Math.PI / 2;
    mesh.position.x = x;
    model.add(mesh);
  }
  disc(0, 0.109, 3.96);
  for (let i = -6; i <= 6; i++) disc(i * 0.173, 0.138, 0.17);
  for (const s of [-1, 1]) {
    disc(s * 1.27, 0.235, 0.15);
    for (const [i, r] of [0.813, 0.785, 0.673].entries()) {
      disc(s * (1.474 + i * 0.245), r, 0.24, metal, 0.018);
      if (i < 2) disc(s * (1.596 + i * 0.245), r * 0.94, 0.008, dark);
    }
    disc(s * 2.122, 0.254, 0.11);
    disc(s * 2.194, 0.184, 0.055);
  }
  let playing = !motion.matches,
    drag = null,
    yaw = 0,
    roll = 0,
    elapsed = 0,
    last = 0,
    frame;
  const started = performance.now();
  function render(now = performance.now()) {
    if (playing && last) elapsed += Math.min(now - last, 65) * 0.001;
    last = now;
    const progress = getProgress();
    const p = motion.matches ? 0 : Math.min(1, progress / 1.42);
    const intro = motion.matches ? 1 : Math.min(1, Math.max(0, (now - started - 550) / 1100));
    const spin = (elapsed * Math.PI) / 4;
    model.rotation.order = 'ZXY';
    model.rotation.set(
      0.13 + 0.24 * Math.cos(spin),
      yaw + 0.05 + 0.79 * Math.sin(spin * 2 + 0.73),
      roll - 0.51 * intro + spin + Math.sin(spin * 3) * 0.19 + p * 2.65,
    );
    model.scale.setScalar((0.71 + 0.23 * intro) * (1 + p * p * 1.18));
    model.position.y = 0.19 + 0.037 * Math.sin(spin * 2);
    renderer.render(scene, camera);
    if (playing && progress < 1.65 && !document.hidden) frame = requestAnimationFrame(render);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    if (getProgress() < 1.65) render();
  }
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight;
    camera.aspect = w / h;
    camera.position.z =
      2.54 / Math.tan(THREE.MathUtils.degToRad(14.5)) / Math.min(1, camera.aspect * 1.05);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    refresh();
  }
  new ResizeObserver(size).observe(host);
  document.addEventListener('visibilitychange', refresh);
  function state() {
    toggle.setAttribute('aria-pressed', String(playing));
    toggle.textContent = playing ? 'Pause rotation' : 'Rotate dumbbell';
    refresh();
  }
  toggle.onclick = () => {
    playing = !playing;
    state();
  };
  motion.addEventListener('change', () => {
    playing = !motion.matches;
    state();
  });
  host.onpointerdown = (e) => {
    drag = { x: e.clientX, y: e.clientY, yaw, roll };
    host.setPointerCapture(e.pointerId);
  };
  host.onpointermove = (e) => {
    if (!drag) return;
    yaw = drag.yaw + (e.clientX - drag.x) * 0.012;
    roll = drag.roll - (e.clientY - drag.y) * 0.009;
    refresh();
  };
  host.onlostpointercapture = () => {
    drag = null;
  };
  for (const input of document.querySelectorAll('#material input')) {
    input.oninput = () => {
      const out = input.nextElementSibling;
      if (input.id === 'color') {
        uniforms.tint.value.set(input.value);
        out.value = input.value
          .match(/[a-f0-9]{2}/gi)
          .map((v) => parseInt(v, 16))
          .join(', ');
      } else {
        uniforms[input.id].value = +input.value;
        out.value = (+input.value).toFixed(input.id === 'roughness' ? 2 : 1);
      }
      refresh();
    };
  }
  renderer.domElement.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    host.classList.add('fallback');
    toggle.hidden = true;
    document.querySelector('#material').hidden = true;
  });
  size();
  state();
  return refresh;
}
