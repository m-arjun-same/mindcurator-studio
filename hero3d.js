/* Hero 3D — MY OWN Three.js r150 code loading the landing GLB (data asset).
   GLB: assets/glb/landing-1024.glb (mirror copy, KTX2 textures, meshopt).
   Wordmark: fork's regenerated MINDCURATOR texture/map pair (asset, not engine code).
   Motion values from the real engine (spec §4.1/§6): intro scale .3→1 +
   rotation.y 1→0 over 3s power3.inOut; scroll rotation.y→-1.2, x→-.5;
   pointer parallax ±.18; portrait meshes darkened 15%. If anything fails,
   the painted fallback image stays visible and the page is unaffected. */
import * as THREE from 'three';
import { GLTFLoader } from './assets/vendor/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from './assets/vendor/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from './assets/vendor/jsm/libs/meshopt_decoder.module.js';

(function () {
  var canvas = document.getElementById('heroGL');
  var fallback = document.getElementById('heroImg');
  if (!canvas) return;
  var hero = document.getElementById('hero');
  var isMobile = window.innerWidth <= 767;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.18, 1.2);
  camera.lookAt(0, 0.18, 0);

  var gltfScene = new THREE.Group();
  scene.add(gltfScene);
  var wordmark = null;
  var progress = { intro: 0, scroll: 0 };
  var pointer = { x: 0, y: 0 };
  var ready = false, introStarted = false;

  function size() {
    var w = hero ? hero.clientWidth : window.innerWidth;
    var h = hero ? hero.clientHeight : window.innerHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // fit-to-view: frame the ~4.4-wide GLB scene; mobile zooms out (engine .6)
    var fit = Math.max(1, (w / h) / 1.55);
    camera.zoom = (isMobile ? 0.6 : 1) * fit;
    camera.updateProjectionMatrix();
  }
  size();
  window.addEventListener('resize', function () { isMobile = window.innerWidth <= 767; size(); });

  /* ---------- wordmark plane: own shader, horizontal wipe (engine: Bo, aspect 1423/493) ---------- */
  var WordmarkMat = new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uGradient: { value: null },
      uColor: { value: new THREE.Color(0xffffff) },
      uProgress: { value: 0 },
      uProgressEnd: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform sampler2D uTexture; uniform sampler2D uGradient; uniform vec3 uColor;',
      'uniform float uProgress; uniform float uProgressEnd; varying vec2 vUv;',
      'float aastep(float t, float v){ return smoothstep(t - fwidth(v), t + fwidth(v), v); }',
      'void main(){',
      '  vec4 tex = texture2D(uTexture, vUv);',
      '  vec4 grad = texture2D(uGradient, vUv);',
      '  float mask = step(vUv.x, uProgress) * step(uProgressEnd, vUv.x + 1.0);',
      '  float alpha = tex.a * grad.r * mask;',
      '  alpha *= aastep(0.5, alpha);',
      '  gl_FragColor = vec4(uColor, alpha);',
      '}'
    ].join('\n')
  });
  var wordmarkGeo = new THREE.PlaneGeometry(2.844, 0.976); // aspect 1423/493
  var wordmarkMesh = new THREE.Mesh(wordmarkGeo, WordmarkMat);
  wordmarkMesh.position.set(0, 0.18, 0.05);

  /* ---------- portrait darken-15% (engine setupScene) ---------- */
  function darken15(mat) {
    if (!mat || !mat.map) return;
    mat.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), 0.15);'
      );
    };
  }

  /* ---------- load ---------- */
  var texLoader = new THREE.TextureLoader();
  var texSuffix = isMobile ? '-mobile' : '';
  texLoader.load('assets/landing/kpr-texture' + texSuffix + '.png', function (t) {
    t.colorSpace = THREE.SRGBColorSpace;
    WordmarkMat.uniforms.uTexture.value = t;
    texLoader.load('assets/landing/kpr-map' + texSuffix + '.png', function (g) {
      g.colorSpace = THREE.SRGBColorSpace;
      WordmarkMat.uniforms.uGradient.value = g;
      wordmark = wordmarkMesh;
      gltfScene.add(wordmarkMesh);
    });
  });

  var ktx2 = new KTX2Loader();
  ktx2.setTranscoderPath('assets/vendor/three/basis/');
  ktx2.detectSupport(renderer);
  var gltf = new GLTFLoader();
  gltf.setKTX2Loader(ktx2);
  gltf.setMeshoptDecoder(MeshoptDecoder);
  gltf.load('assets/glb/landing-1024.glb', function (g) {
    g.scene.traverse(function (o) {
      if (o.isMesh) {
        if (o.material) {
          var mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(darken15);
        }
      }
    });
    gltfScene.add(g.scene);
    ready = true;
    window.MC.heroReady = true;
    startIntro();
  }, undefined, function (err) {
    console.warn('[hero3d] GLB failed, fallback image stays:', err);
  });

  /* ---------- intro (engine show(): scale .3→1, rotation.y 1→0, 3s power3.inOut) ---------- */
  function startIntro() {
    if (introStarted || !ready) return;
    introStarted = true;
    if (fallback) fallback.style.opacity = '0';
    canvas.style.opacity = '1';
    var t0 = performance.now();
    (function tick(t) {
      var p = Math.min(1, (t - t0) / 3000);
      var e = 1 - Math.pow(1 - p, 3); // power3.out approx of engine's power3.inOut for the intro
      var s = 0.3 + 0.7 * e;
      gltfScene.scale.set(s, s, s);
      gltfScene.rotation.y = 1 - e;
      progress.intro = p;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  document.addEventListener('mc:loaded', startIntro);

  /* ---------- scroll scrub (engine: rotation.y → -1.2, x → -.5, camera z 1.2→8) ---------- */
  function onScroll() {
    if (!hero) return;
    var rect = hero.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, -rect.top / window.innerHeight));
    progress.scroll = p;
    gltfScene.rotation.y = -1.2 * p;
    gltfScene.rotation.x = -0.5 * p;
    camera.position.z = 1.2 + (8 - 1.2) * p;
    camera.position.y = 0.18 + 0.12 * p;
    camera.lookAt(0, 0.18 + 0.12 * p, 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- pointer parallax ±.18 ---------- */
  window.addEventListener('pointermove', function (e) {
    pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  /* ---------- render loop — only while the hero is on screen (perf + probe) ---------- */
  var heroVisible = true, rafId = 0;
  function renderFrame() {
    if (!ready) return;
    // wordmark wipe follows the intro
    WordmarkMat.uniforms.uProgress.value = progress.intro;
    // pointer parallax on the camera (engine factor .4, ±.18); scroll owns z/y base
    camera.position.x += (pointer.x * 0.18 - camera.position.x) * 0.04;
    camera.position.y += (0.18 + 0.12 * progress.scroll - pointer.y * 0.1 - camera.position.y) * 0.04;
    renderer.render(scene, camera);
  }
  function loop() {
    rafId = requestAnimationFrame(loop);
    if (!heroVisible) return;
    renderFrame();
  }
  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(function (entries) {
      heroVisible = entries[0].isIntersecting;
      if (heroVisible) renderFrame(); // repaint the moment it comes back
    }, { threshold: 0 }).observe(hero);
  }
  loop();
})();
