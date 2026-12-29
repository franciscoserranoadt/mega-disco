/* ===================== Mundo: render, cielo, entorno ===================== */
class GB {
  constructor(colors) { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = colors ? [] : null; this.c = [1, 1, 1]; }
  get vc() { return this.pos.length / 3; }
  color(hex) { const c = new THREE.Color(hex); this.c = [c.r, c.g, c.b]; return this; }
  v(x, y, z, nx, ny, nz, u, w) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, w); if (this.col) this.col.push(this.c[0], this.c[1], this.c[2]); }
  // tubo a lo largo de marcos {c, r, u, s}
  tube(fr, ox, oy, rad, seg, closed, ry) {
    const base = this.vc, n = fr.length;
    ry = ry || rad;
    for (let i = 0; i < n; i++) {
      const f = fr[i];
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * TAU, ca = Math.cos(a), sa = Math.sin(a);
        const nx = f.r.x * ca + f.u.x * sa, ny = f.r.y * ca + f.u.y * sa, nz = f.r.z * ca + f.u.z * sa;
        this.v(f.c.x + f.r.x * (ox + rad * ca) + f.u.x * (oy + ry * sa), f.c.y + f.r.y * (ox + rad * ca) + f.u.y * (oy + ry * sa), f.c.z + f.r.z * (ox + rad * ca) + f.u.z * (oy + ry * sa), nx, ny, nz, f.s * 0.25, j / seg);
      }
    }
    const rows = closed ? n : n - 1;
    for (let i = 0; i < rows; i++) {
      const a0 = base + i * (seg + 1), b0 = base + ((i + 1) % n) * (seg + 1);
      for (let j = 0; j < seg; j++) { const a = a0 + j, b = b0 + j; this.idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  }
  // perfil rectangular barrido (cuatro caras planas)
  rect(fr, ox, oy, w, h, closed, uScale) {
    const n = fr.length, hw = w / 2, hh = h / 2;
    const faces = [[1, 0, hw, -hh, hw, hh], [0, 1, hw, hh, -hw, hh], [-1, 0, -hw, hh, -hw, -hh], [0, -1, -hw, -hh, hw, -hh]];
    for (const F of faces) {
      const base = this.vc;
      for (let i = 0; i < n; i++) {
        const f = fr[i];
        const nx = f.r.x * F[0] + f.u.x * F[1], ny = f.r.y * F[0] + f.u.y * F[1], nz = f.r.z * F[0] + f.u.z * F[1];
        for (let k = 0; k < 2; k++) {
          const px = ox + F[2 + k * 2], py = oy + F[3 + k * 2];
          this.v(f.c.x + f.r.x * px + f.u.x * py, f.c.y + f.r.y * px + f.u.y * py, f.c.z + f.r.z * px + f.u.z * py, nx, ny, nz, f.s * (uScale || 0.5), k * (Math.abs(F[0]) ? h : w));
        }
      }
      const rows = closed ? n : n - 1;
      for (let i = 0; i < rows; i++) { const a = base + i * 2, b = base + ((i + 1) % n) * 2; this.idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  }
  cyl(a, b, r, seg, r2) {
    const d = new V3().subVectors(b, a), L = d.length(); if (L < 1e-4) return;
    d.divideScalar(L);
    const t = Math.abs(d.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0);
    const x = new V3().crossVectors(d, t).normalize(), y = new V3().crossVectors(d, x);
    const base = this.vc; r2 = r2 == null ? r : r2;
    for (let k = 0; k < 2; k++) {
      const p = k ? b : a, rr = k ? r2 : r;
      for (let j = 0; j <= seg; j++) {
        const an = j / seg * TAU, c = Math.cos(an), s = Math.sin(an);
        const nx = x.x * c + y.x * s, ny = x.y * c + y.y * s, nz = x.z * c + y.z * s;
        this.v(p.x + nx * rr, p.y + ny * rr, p.z + nz * rr, nx, ny, nz, j / seg, k * L);
      }
    }
    for (let j = 0; j < seg; j++) { const i0 = base + j, i1 = base + seg + 1 + j; this.idx.push(i0, i0 + 1, i1, i0 + 1, i1 + 1, i1); }
  }
  // caja orientada: centro, ejes (unitarios) y tamaños
  box(c, ax, ay, az, sx, sy, sz) {
    if (new V3().crossVectors(ax, ay).dot(az) < 0) az = az.clone().negate();
    const h = [sx / 2, sy / 2, sz / 2], A = [ax, ay, az];
    for (let f = 0; f < 6; f++) {
      const k = f >> 1, sg = f & 1 ? -1 : 1;
      const n = A[k], u = A[(k + 1) % 3], w = A[(k + 2) % 3], hu = h[(k + 1) % 3], hw = h[(k + 2) % 3];
      const base = this.vc;
      for (let q = 0; q < 4; q++) {
        const su = (q === 1 || q === 2) ? 1 : -1, sw = q >= 2 ? 1 : -1;
        const px = c.x + n.x * h[k] * sg + u.x * hu * su * sg + w.x * hw * sw;
        const py = c.y + n.y * h[k] * sg + u.y * hu * su * sg + w.y * hw * sw;
        const pz = c.z + n.z * h[k] * sg + u.z * hu * su * sg + w.z * hw * sw;
        this.v(px, py, pz, n.x * sg, n.y * sg, n.z * sg, (su + 1) / 2 * hu * 2, (sw + 1) / 2 * hw * 2);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  geo(geom, matrix) { // añade una BufferGeometry de three
    const g = geom.index ? geom : geom;
    const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
    const base = this.vc, m = matrix, nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
    const tv = new V3(), tn = new V3();
    for (let i = 0; i < p.count; i++) {
      tv.fromBufferAttribute(p, i); tn.fromBufferAttribute(nn, i);
      if (m) { tv.applyMatrix4(m); tn.applyMatrix3(nm).normalize(); }
      this.v(tv.x, tv.y, tv.z, tn.x, tn.y, tn.z, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.vc > 65000 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }
}

class Post {
  constructor(renderer, msaa) {
    this.r = renderer;
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true };
    this.rt = new THREE.WebGLRenderTarget(4, 4, Object.assign({ samples: msaa ? 4 : 0 }, opt));
    this.mips = []; for (let i = 0; i < 6; i++) this.mips.push(new THREE.WebGLRenderTarget(4, 4, Object.assign({}, opt, { depthBuffer: false })));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.sc = new THREE.Scene();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(geo); this.quad.frustumCulled = false; this.sc.add(this.quad);
    const V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
    this.down = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, texel: { value: new THREE.Vector2() }, thr: { value: 0 } }, vertexShader: V, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tex; uniform vec2 texel; uniform float thr; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tex, vUv + texel*vec2(-1.,-1.)).rgb + texture2D(tex, vUv + texel*vec2(1.,-1.)).rgb + texture2D(tex, vUv + texel*vec2(-1.,1.)).rgb + texture2D(tex, vUv + texel*vec2(1.,1.)).rgb;
        c *= 0.25; c += texture2D(tex, vUv).rgb; c *= 0.5;
        if (!(c.r == c.r && c.g == c.g && c.b == c.b) || c.r > 1e4 || c.g > 1e4 || c.b > 1e4) c = vec3(0.0); c = max(c, vec3(0.0));   // un píxel NaN no ensucia toda la pantalla
        if (thr > 0.0) { float l = max(c.r, max(c.g, c.b)); float k = clamp((l - thr) / (l + 0.0001), 0.0, 1.0); k *= k * (3.0 - 2.0 * k); c = min(c * k, vec3(40.0)); c /= 1.0 + 0.08 * max(c.r, max(c.g, c.b)); }
        gl_FragColor = vec4(c, 1.0); }`
    });
    this.up = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, texel: { value: new THREE.Vector2() } }, vertexShader: V, depthTest: false, depthWrite: false,
      blending: THREE.AdditiveBlending, transparent: true,
      fragmentShader: `uniform sampler2D tex; uniform vec2 texel; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tex, vUv).rgb*4.0;
        c += (texture2D(tex, vUv+vec2(texel.x,0.)).rgb + texture2D(tex, vUv-vec2(texel.x,0.)).rgb + texture2D(tex, vUv+vec2(0.,texel.y)).rgb + texture2D(tex, vUv-vec2(0.,texel.y)).rgb)*2.0;
        c += texture2D(tex, vUv+texel).rgb + texture2D(tex, vUv-texel).rgb + texture2D(tex, vUv+vec2(texel.x,-texel.y)).rgb + texture2D(tex, vUv+vec2(-texel.x,texel.y)).rgb;
        gl_FragColor = vec4(c/16.0, 1.0); }`
    });
    this.comp = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, bloom: { value: null }, strength: { value: 0.35 }, streak: { value: 0 }, exposure: { value: 1.0 }, vig: { value: 0.32 }, flash: { value: 0 } }, vertexShader: V, depthTest: false, depthWrite: false,
      fragmentShader: `uniform sampler2D tex, bloom; uniform float strength, streak, exposure, vig, flash; varying vec2 vUv;
      vec3 aces(vec3 x){ x *= 0.6; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      void main(){ vec2 q0 = vUv - 0.5; float e2 = dot(q0, q0);
        vec2 ca = q0 * e2 * 0.012;
        vec3 c0 = vec3(texture2D(tex, vUv + ca).r, texture2D(tex, vUv).g, texture2D(tex, vUv - ca).b), b0 = texture2D(bloom, vUv).rgb;
        if (!(c0.r == c0.r && c0.g == c0.g && c0.b == c0.b)) c0 = vec3(0.0); if (!(b0.r == b0.r && b0.g == b0.g && b0.b == b0.b)) b0 = vec3(0.0);
        vec3 c = max(c0, vec3(0.0)) + max(b0, vec3(0.0)) * strength;
        if (streak > 0.0) { vec3 sk = vec3(0.0); for (int i = 1; i <= 6; i++) { float o = float(i) * 0.018; sk += (texture2D(bloom, vUv + vec2(o, 0.0)).rgb + texture2D(bloom, vUv - vec2(o, 0.0)).rgb) * (1.0 - float(i) / 7.0); }
          if (sk.r == sk.r && sk.g == sk.g && sk.b == sk.b) c += max(sk, vec3(0.0)) * vec3(0.55, 0.75, 1.0) * streak * 0.25; }
        c = aces(c * exposure);
        float lum = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(lum), c, 1.12);
        c = c * c * (3.0 - 2.0 * c) * 0.25 + c * 0.75;
        
        vec2 q = vUv - 0.5; c *= 1.0 - vig * dot(q, q) * 2.2;
        c = mix(c, vec3(1.0), flash);
        c = pow(max(c, vec3(0.0)), vec3(1.0/2.2));
        float gr = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; c += gr * 0.012;
        gl_FragColor = vec4(c, 1.0); }`
    });
  }
  setSize(w, h) {
    this.rt.setSize(w, h);
    let mw = w >> 1, mh = h >> 1;
    for (const m of this.mips) { m.setSize(Math.max(2, mw), Math.max(2, mh)); mw >>= 1; mh >>= 1; }
  }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.sc, this.cam); }
  render(scene, camera) {
    const r = this.r;
    r.setRenderTarget(this.rt); r.render(scene, camera);
    let src = this.rt;
    for (let i = 0; i < this.mips.length; i++) {
      const m = this.mips[i];
      this.down.uniforms.tex.value = src.texture;
      this.down.uniforms.texel.value.set(1 / src.width, 1 / src.height);
      this.down.uniforms.thr.value = i === 0 ? 1.0 : 0;
      this.pass(this.down, m); src = m;
    }
    for (let i = this.mips.length - 1; i > 0; i--) {
      this.up.uniforms.tex.value = this.mips[i].texture;
      this.up.uniforms.texel.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      r.autoClear = false; this.pass(this.up, this.mips[i - 1]); r.autoClear = true;
    }
    this.comp.uniforms.tex.value = this.rt.texture; this.comp.uniforms.bloom.value = this.mips[0].texture;
    this.pass(this.comp, null);
  }
}

/* --- Reflejo plano del suelo (y = 0), lo comparten todos los suelos brillantes --- */
class Mirror {
  constructor(r, scale) {
    this.r = r; this.scale = scale;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = true;
    this.texMat = new THREE.Matrix4(); this.hide = []; this.enabled = true;
    this.uniforms = { reflTex: { value: this.rt.texture }, reflMat: { value: this.texMat }, reflOn: { value: 1 } };
  }
  setSize(w, h) { this.rt.setSize(Math.max(2, Math.floor(w * this.scale)), Math.max(2, Math.floor(h * this.scale))); }
  render(scene, camera) {
    const u = this.uniforms;
    if (!this.enabled || camera.position.y < 0.05) { u.reflOn.value = 0; return; }
    u.reflOn.value = 1;
    const cam = this.cam, N = _mN.set(0, 1, 0);
    const cp = _mA.setFromMatrixPosition(camera.matrixWorld);
    const rot = _mR.extractRotation(camera.matrixWorld);
    const look = _mB.set(0, 0, -1).applyMatrix4(rot).add(cp);
    const view = _mC.copy(cp).negate().reflect(N).negate();          // posición reflejada
    const tgt = _mD.copy(look).negate().reflect(N).negate();
    cam.position.copy(view); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(N); cam.lookAt(tgt);
    cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
    this.texMat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // plano de recorte oblicuo (no dibuja lo que hay bajo el suelo)
    const pl = _mP.setFromNormalAndCoplanarPoint(N, _mE.set(0, 0.0, 0)).applyMatrix4(cam.matrixWorldInverse);
    const cl = _mQ.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = cam.projectionMatrix.elements, q = _mS;
    q.x = (Math.sign(cl.x) + e[8]) / e[0]; q.y = (Math.sign(cl.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14];
    cl.multiplyScalar(2 / cl.dot(q)); e[2] = cl.x; e[6] = cl.y; e[10] = cl.z + 1 - 0.003; e[14] = cl.w;
    for (const m of this.hide) m.visible = false;
    const fog = scene.fog; const r = this.r, tm = r.toneMapping;
    r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null);
    for (const m of this.hide) m.visible = true;
  }
}
const _mN = new THREE.Vector3(), _mA = new THREE.Vector3(), _mB = new THREE.Vector3(), _mC = new THREE.Vector3(), _mD = new THREE.Vector3(), _mE = new THREE.Vector3(), _mR = new THREE.Matrix4(), _mP = new THREE.Plane(), _mQ = new THREE.Vector4(), _mS = new THREE.Vector4();
// añade el reflejo a un material de suelo (Standard o Shader)
function addReflection(mat, k, blur) {
  if (!World.mirror) return mat;
  const MU = World.mirror.uniforms;
  const fragHead = `uniform sampler2D reflTex; uniform mat4 reflMat; uniform float reflOn; varying vec3 vReflW;
    vec3 reflSample(vec3 n, float bl){ vec4 p = reflMat * vec4(vReflW + vec3(n.x, 0.0, n.z) * 0.15, 1.0); vec2 uv = p.xy / p.w; vec2 o = vec2(bl) / vec2(textureSize(reflTex, 0));
      vec3 c = texture2D(reflTex, uv).rgb * 0.4 + (texture2D(reflTex, uv + o).rgb + texture2D(reflTex, uv - o).rgb + texture2D(reflTex, uv + vec2(o.x, -o.y)).rgb + texture2D(reflTex, uv + vec2(-o.x, o.y)).rgb) * 0.15; return c * reflOn; }`;
  const kk = k.toFixed(3), bb = (blur || 1.5).toFixed(2);
  if (mat.isShaderMaterial) {
    Object.assign(mat.uniforms, MU);
    mat.vertexShader = mat.vertexShader.replace('void main(){', 'varying vec3 vReflW;\nvoid main(){ vReflW = (modelMatrix * vec4(position, 1.0)).xyz;');
    mat.fragmentShader = mat.fragmentShader.replace('void main(){', fragHead + '\nvoid main(){').replace(/gl_FragColor = vec4\(col, 1\.0\); \}\s*$/, `gl_FragColor = vec4(col + reflSample(vec3(0.0), ${bb}) * ${kk}, 1.0); }`);
    return mat;
  }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, MU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vReflW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvReflW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + fragHead)
      .replace('#include <opaque_fragment>', `{ vec3 vv = normalize(cameraPosition - vReflW); float fr = 0.25 + 0.75 * pow(1.0 - max(vv.y, 0.0), 4.0); outgoingLight += reflSample(normal, ${bb} + roughnessFactor * 6.0) * ${kk} * fr; }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'refl' + kk + bb;
  return mat;
}

// suelo rectangular (x0,z0)-(x1,z1) con agujeros (polígonos [[x,z],...]) ; uv 0..1 en el rectángulo
function floorGeo(x0, z0, x1, z1, holes, uvMeters) {
  const sh = new THREE.Shape([new THREE.Vector2(x0, -z0), new THREE.Vector2(x1, -z0), new THREE.Vector2(x1, -z1), new THREE.Vector2(x0, -z1)]);
  for (const h of holes || []) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1]))));
  const g = new THREE.ShapeGeometry(sh, 2); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); if (uvMeters) uv.setXY(i, x - x0, z1 - z); else uv.setXY(i, (x - x0) / (x1 - x0), (z1 - z) / (z1 - z0)); }
  return g;
}
// anillo: rectángulo grande con un hueco rectangular
function ringGeo(R, hx, hz) { return floorGeo(-R, -R, R, R, [[[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]]]); }

/* --- Texturas procedurales --- */
const Tex = {
  cache: {},
  canvas(w, h, fn, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); fn(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (rep) t.repeat.set(rep, rep);
    return t;
  },
  get(k) { if (!this.cache[k]) this.cache[k] = this[k](); return this.cache[k]; },
  // normal map + mapa de rugosidad a partir del brillo de la textura (las juntas y grietas quedan hundidas y más mates)
  pbrCache: new Map(),
  pbrMaps(src) {
    let e = this.pbrCache.get(src); if (e) return e;
    const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    let mean = 0; for (let i = 0; i < w * h; i++) { L[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255; mean += L[i]; } mean /= w * h;
    const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); return { c, x, im: x.createImageData(w, h) }; };
    const N = mk(), R = mk(), nd = N.im.data, rd = R.im.data, at = (x, y) => L[((y + h) % h) * w + ((x + w) % w)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -dx * 2.2, ny = dy * 2.2, nz = 1; const il = 1 / Math.hypot(nx, ny, nz); nx *= il; ny *= il; nz *= il;
      const i = (y * w + x) * 4; nd[i] = (nx * 0.5 + 0.5) * 255; nd[i + 1] = (ny * 0.5 + 0.5) * 255; nd[i + 2] = (nz * 0.5 + 0.5) * 255; nd[i + 3] = 255;
      const r = Math.min(1, Math.max(0.35, 0.78 + (mean - L[y * w + x]) * 1.3)) * 255; rd[i] = rd[i + 1] = rd[i + 2] = r; rd[i + 3] = 255;
    }
    N.x.putImageData(N.im, 0, 0); R.x.putImageData(R.im, 0, 0);
    const tx = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    e = { n: tx(N.c), r: tx(R.c) }; this.pbrCache.set(src, e); return e;
  },
  noiseFill(x, w, h, n, a, seed) { const r = rng(seed || 5); for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * a})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } },
  wood() { return this.canvas(512, 512, (x, w, h) => { const r = rng(11); for (let j = 0; j < 16; j++) { const l = 0.75 + r() * 0.3; x.fillStyle = `rgb(${120 * l | 0},${78 * l | 0},${46 * l | 0})`; x.fillRect(0, j * 32, w, 31); for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(50,28,12,${r() * 0.25})`; x.fillRect(r() * w, j * 32 + r() * 31, 30 + r() * 120, 1); } x.fillStyle = 'rgba(20,10,5,0.8)'; x.fillRect(0, j * 32 + 31, w, 1); const o = r() * w; x.fillRect(o, j * 32, 1, 31); } }); },
  marble() { return this.canvas(512, 512, (x, w, h) => { x.fillStyle = '#0d0d12'; x.fillRect(0, 0, w, h); const r = rng(4); x.strokeStyle = 'rgba(200,190,220,0.12)'; for (let i = 0; i < 40; i++) { x.lineWidth = 0.5 + r() * 2; x.beginPath(); let px = r() * w, py = r() * h; x.moveTo(px, py); for (let k = 0; k < 12; k++) { px += (r() - 0.4) * 50; py += (r() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); } x.fillStyle = 'rgba(255,255,255,0.05)'; for (let j = 0; j < 4; j++) { x.fillRect(0, j * 128, w, 1); x.fillRect(j * 128, 0, 1, h); } }); },
  concrete() { return this.canvas(512, 512, (x, w, h) => { x.fillStyle = '#5a5a5e'; x.fillRect(0, 0, w, h); this.noiseFill(x, w, h, 30000, 0.12, 9); const r = rng(2); for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.08})`; x.beginPath(); x.arc(r() * w, r() * h, 10 + r() * 60, 0, TAU); x.fill(); } x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, 255, w, 2); x.fillRect(255, 0, 2, h); }); },
  carpet() { return this.canvas(256, 256, (x, w, h) => { x.fillStyle = '#3a0820'; x.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 20000; i++) { x.fillStyle = `rgba(${150 + r() * 100 | 0},0,${60 + r() * 60 | 0},${r() * 0.2})`; x.fillRect(r() * w, r() * h, 1, 1); } x.strokeStyle = 'rgba(255,200,80,0.25)'; x.lineWidth = 2; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 64 + 32, j * 64 + 32, 18, 0, TAU); x.stroke(); } }); },
  sand() { return this.canvas(512, 512, (x, w, h) => { x.fillStyle = '#d9c296'; x.fillRect(0, 0, w, h); this.noiseFill(x, w, h, 40000, 0.18, 3); }); },
  grass() { return this.canvas(512, 512, (x, w, h) => { x.fillStyle = '#3f6b2a'; x.fillRect(0, 0, w, h); const r = rng(7); for (let i = 0; i < 30000; i++) { const g = 80 + r() * 80 | 0; x.fillStyle = `rgba(${40 + r() * 40 | 0},${g},${25 + r() * 25 | 0},${0.3 + r() * 0.5})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 4); } }); },
  deck() { return this.canvas(512, 512, (x, w, h) => { const r = rng(12); for (let j = 0; j < 8; j++) { const l = 0.8 + r() * 0.25; x.fillStyle = `rgb(${165 * l | 0},${120 * l | 0},${82 * l | 0})`; x.fillRect(j * 64, 0, 60, h); for (let k = 0; k < 50; k++) { x.fillStyle = `rgba(70,40,20,${r() * 0.2})`; x.fillRect(j * 64 + r() * 60, r() * h, 1, 20 + r() * 80); } x.fillStyle = '#1b120b'; x.fillRect(j * 64 + 60, 0, 4, h); } }); },
  tiles() { return this.canvas(256, 256, (x, w, h) => { x.fillStyle = '#e9edf2'; x.fillRect(0, 0, w, h); x.fillStyle = '#b9c2cc'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 1, 0, 2, h); x.fillRect(0, i * 64 - 1, w, 2); } this.noiseFill(x, w, h, 4000, 0.05, 1); }); },
  brick() { return this.canvas(512, 512, (x, w, h) => { x.fillStyle = '#2a2220'; x.fillRect(0, 0, w, h); const r = rng(21); for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { const o = j % 2 ? 32 : 0, l = 0.55 + r() * 0.35; x.fillStyle = `rgb(${150 * l | 0},${62 * l | 0},${45 * l | 0})`; x.fillRect(i * 64 - o + 2, j * 32 + 2, 60, 28); } this.noiseFill(x, w, h, 20000, 0.15, 4); }); },
  velvet() { return this.canvas(256, 256, (x, w, h) => { for (let i = 0; i < w; i++) { const l = 0.55 + 0.45 * Math.pow(Math.abs(Math.sin(i / w * Math.PI * 8)), 0.6); x.fillStyle = `rgb(${110 * l | 0},${8 * l | 0},${24 * l | 0})`; x.fillRect(i, 0, 1, h); } this.noiseFill(x, w, h, 6000, 0.08, 6); }); },
  stone() { return this.canvas(512, 512, (x, w, h) => { x.fillStyle = '#ece6da'; x.fillRect(0, 0, w, h); this.noiseFill(x, w, h, 40000, 0.07, 14); const r = rng(3); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(150,130,100,${r() * 0.08})`; x.beginPath(); x.arc(r() * w, r() * h, 10 + r() * 50, 0, TAU); x.fill(); } }); },
  panel() { return this.canvas(256, 256, (x, w, h) => { x.fillStyle = '#111116'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d1d26'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) x.fillRect(i * 64 + 3, j * 128 + 3, 58, 122); }); },
  asphalt() { return this.canvas(512, 512, (x, w, h) => { x.fillStyle = '#1e1f22'; x.fillRect(0, 0, w, h); this.noiseFill(x, w, h, 30000, 0.05, 31); }); },
  // destello de lente: núcleo, estrella de 6 puntas y raya horizontal (como en las fotos de festivales)
  flare() {
    const t = this.canvas(256, 256, (x, w, h) => {
      x.globalCompositeOperation = 'lighter';
      let g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.06, 'rgba(255,255,255,0.6)'); g.addColorStop(0.22, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const ray = (a, len, th, al) => { x.save(); x.translate(128, 128); x.rotate(a); const lg = x.createLinearGradient(-len, 0, len, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${al})`); lg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = lg; x.beginPath(); x.moveTo(-len, 0); x.lineTo(0, -th); x.lineTo(len, 0); x.lineTo(0, th); x.closePath(); x.fill(); x.restore(); };
      ray(0, 128, 2, 0.4);
      for (let i = 1; i < 6; i++) ray(i * Math.PI / 6 + 0.2, 40 + (i % 2) * 20, 1.2, 0.16);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  },
  glow() {
    const t = this.canvas(64, 64, (x, w, h) => {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace; return t;
  },
  spot() {
    const t = this.canvas(128, 128, (x, w, h) => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.7)'); g.addColorStop(0.8, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace; return t;
  },
  windows() { return this.canvas(128, 256, (x, w, h) => { x.fillStyle = '#05060a'; x.fillRect(0, 0, w, h); const r = rng(77); for (let j = 0; j < 32; j++) for (let i = 0; i < 8; i++) { if (r() < 0.38) { const c = r() < 0.7 ? [255, 200, 120] : [170, 210, 255]; x.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.4 + r() * 0.6})`; x.fillRect(i * 16 + 4, j * 8 + 2, 8, 4); } } }); },
  text(txt, w, h, font, color, glow) {
    return this.canvas(w, h, (x) => {
      x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
      let fs = h * 0.7; x.font = `${font || '900'} ${fs}px "Arial Black", Arial, sans-serif`;
      while (x.measureText(txt).width > w * 0.92 && fs > 8) { fs -= 2; x.font = `${font || '900'} ${fs}px "Arial Black", Arial, sans-serif`; }
      if (glow) { x.shadowColor = color; x.shadowBlur = h * 0.12; }
      x.fillStyle = color; x.fillText(txt, w / 2, h / 2 + fs * 0.04);
      if (glow) { x.shadowBlur = 0; x.fillStyle = '#ffffff'; x.globalAlpha = 0.55; x.fillText(txt, w / 2, h / 2 + fs * 0.04); }
    });
  }
};

// añade relieve (normal map) y rugosidad variable a un material con textura procedural
function pbrize(mat, k, rough) {
  if (!mat || !mat.isMeshStandardMaterial || !mat.map || !mat.map.image || !mat.map.image.getContext || QN() < 1 || Settings.pbr === 'no') return mat;
  try {
    const P = Tex.pbrMaps(mat.map.image), cp = (t) => { const c = t.clone(); c.repeat.copy(mat.map.repeat); c.offset.copy(mat.map.offset); c.needsUpdate = true; return c; };
    mat.normalMap = cp(P.n); mat.normalScale.set(k, k);
    if (rough !== false) mat.roughnessMap = cp(P.r);
    mat.needsUpdate = true;
  } catch (e) { }
  return mat;
}

/* --- Shaders comunes --- */
const NOISE_GLSL = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
`;
const SKY_VERT = `varying vec3 vDir; void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * 0.99999; }`;
const SKY_FRAG = NOISE_GLSL + `
uniform vec3 sunDir; uniform float night; uniform float dusk; uniform float time;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir); float y = d.y;
  float sd = max(dot(d, sunDir), 0.0);
  vec3 zenD = vec3(0.08,0.26,0.66), horD = vec3(0.6,0.75,0.92);
  vec3 zenS = vec3(0.12,0.10,0.32), horS = vec3(1.0,0.42,0.18);
  vec3 zenN = vec3(0.004,0.006,0.03), horN = vec3(0.03,0.025,0.09);
  vec3 zen = mix(mix(zenD, zenS, dusk), zenN, night), hor = mix(mix(horD, horS, dusk), horN, night);
  vec3 col = mix(hor, zen, pow(clamp(y,0.0,1.0), 0.45));
  col += dusk*(1.0-night)*vec3(1.0,0.35,0.5)*pow(1.0-abs(y),8.0)*0.35;
  col += (1.0-night) * (vec3(1.0,0.85,0.6) * pow(sd, 900.0) * 40.0 + vec3(1.0,0.6,0.3) * pow(sd, 12.0) * (0.25 + dusk*0.6));
  // estrellas y luna
  vec2 sp = d.xz / (abs(y) + 0.3) * 160.0; float st = hash(floor(sp));
  col += night * vec3(0.9,0.95,1.0) * step(0.997, st) * smoothstep(0.02, 0.2, y) * (0.6 + 0.4*sin(time*2.0 + st*90.0)) * 2.5;
  vec3 moon = normalize(vec3(-0.5, 0.42, -0.75)); float md = max(dot(d, moon), 0.0);
  col += night * (vec3(0.95,0.95,1.0) * smoothstep(0.99935, 0.9995, md) * 5.0 + vec3(0.25,0.3,0.5)*pow(md, 40.0)*0.5);
  // nubes
  #ifdef VCLOUDS
  if (y > 0.015) {
    // capa de nubes entre 1200 y 2200 m: se recorre el rayo y se acumula densidad con luz del sol/luna
    float t0 = 1200.0 / y, t1 = min(2200.0 / y, 20000.0), dt = (t1 - t0) / float(VCLOUDS);
    vec2 wind = vec2(time * 3.0, time * 1.2);
    vec3 sunL = normalize(mix(sunDir, vec3(-0.5, 0.42, -0.75), night));
    vec3 lit = mix(mix(vec3(1.0, 0.97, 0.92), vec3(1.0, 0.6, 0.42), dusk), vec3(0.16, 0.17, 0.26), night);
    vec3 shd = mix(mix(vec3(0.42, 0.48, 0.6), vec3(0.35, 0.2, 0.3), dusk), vec3(0.03, 0.025, 0.06), night);
    vec3 under = night * vec3(0.22, 0.1, 0.25);   // la ciudad ilumina las nubes por debajo
    float T = 1.0; vec3 acc = vec3(0.0); float jit = hash(vDir.xz * 91.7 + time) * dt;
    for (int i = 0; i < VCLOUDS; i++) {
      float tt = t0 + jit + dt * float(i); vec3 p = d * tt; float hh = (p.y - 1200.0) / 1000.0;
      vec2 q = p.xz * 0.00045 + wind * 0.00045;
      float shape = 4.0 * hh * (1.0 - hh);
      float den = smoothstep(0.5, 0.8, fbm(q) + 0.12 * vnoise(q * 6.0 + hh * 3.0)) * shape;
      if (den > 0.01) {
        vec2 qs = (p.xz + sunL.xz * 180.0) * 0.00045 + wind * 0.00045;
        float ds = smoothstep(0.5, 0.8, fbm(qs)) * shape;
        float light = exp(-ds * 2.5);
        vec3 c = mix(shd, lit, light) + under * (1.0 - hh) + (1.0 - night) * vec3(1.0, 0.8, 0.6) * pow(sd, 8.0) * light * 0.6;
        float a = 1.0 - exp(-den * dt * 0.0045);
        acc += T * a * c; T *= 1.0 - a;
        if (T < 0.04) break;
      }
    }
    float fade = smoothstep(0.015, 0.12, y);
    col = mix(col, col * T + acc, fade);
  }
  #else
  if (y > 0.0) {
    vec2 uv = d.xz / (y + 0.12) * 0.8 + vec2(time*0.004, time*0.002);
    float c = smoothstep(0.52, 0.85, fbm(uv * 1.5)) * smoothstep(0.0, 0.25, y);
    vec3 cc = mix(mix(vec3(0.95), vec3(1.0,0.55,0.4), dusk), vec3(0.04,0.04,0.08), night);
    col = mix(col, cc, c * 0.8);
  }
  #endif
  // resplandor de ciudad en el horizonte
  col += night * vec3(0.25,0.12,0.3) * pow(1.0 - clamp(abs(y)*3.0,0.0,1.0), 3.0) * 0.5;
  col = mix(col, mix(mix(vec3(0.35,0.4,0.45), vec3(0.3,0.15,0.15), dusk), vec3(0.01,0.01,0.02), night), smoothstep(0.0, -0.05, y));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const WATER_VERT = `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const WATER_FRAG = NOISE_GLSL + `
uniform float time; uniform vec3 sunDir; uniform float night; uniform float dusk; uniform vec3 deep; uniform vec3 glowC; uniform float glow; uniform float scale;
varying vec3 vW;
void main(){
  vec2 p = vW.xz*scale; float e = 0.06;
  float h0 = fbm(p + time*0.06) + 0.5*fbm(p*2.7 - time*0.08);
  float hx = fbm(p+vec2(e,0.0) + time*0.06) + 0.5*fbm((p+vec2(e,0.0))*2.7 - time*0.08);
  float hz = fbm(p+vec2(0.0,e) + time*0.06) + 0.5*fbm((p+vec2(0.0,e))*2.7 - time*0.08);
  vec3 n = normalize(vec3((h0-hx)*2.4, 1.0, (h0-hz)*2.4));
  vec3 v = normalize(cameraPosition - vW);
  float fr = 0.03 + 0.97*pow(1.0 - max(dot(n,v),0.0), 5.0);
  vec3 r = reflect(-v, n);
  vec3 sky = mix(mix(vec3(0.55,0.7,0.88), vec3(1.0,0.5,0.3), dusk), vec3(0.03,0.03,0.08), night);
  vec3 col = mix(deep + glowC*glow*(0.6+0.4*h0), sky, fr);
  float spec = pow(max(dot(r, sunDir),0.0), 300.0);
  col += (1.0-night)*vec3(1.0,0.85,0.6)*spec*10.0;
  vec3 moon = normalize(vec3(-0.5, 0.42, -0.75)); col += night*vec3(0.8,0.85,1.0)*pow(max(dot(r,moon),0.0), 200.0)*4.0;
  // cáusticas
  float ca = pow(abs(sin(vnoise(p*6.0+time*0.4)*6.28)), 8.0); col += glowC*glow*ca*0.5;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* --- El mundo --- */
const World = {
  t: 0,
  init(canvas) {
    const q = Q();
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q === 'baja', powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: false });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'ultra' ? 2.75 : q === 'alta' ? 2.0 : q === 'media' ? 1.4 : 1.0));
    r.shadowMap.enabled = q === 'alta' || q === 'ultra';
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    this.post = q === 'baja' ? null : new Post(r, true);
    this.mirror = q !== 'baja' && Settings.refl !== false ? new Mirror(r, q === 'ultra' ? 0.6 : q === 'alta' ? 0.42 : 0.28) : null;
    const s = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 5000);
    s.fog = new THREE.Fog(0x05040c, 200, 1500);
    this.hemi = new THREE.HemisphereLight(0x5a6aa8, 0x1a1420, 0.6); s.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 1.0);
    sun.castShadow = r.shadowMap.enabled;
    const sz = q === 'ultra' ? 4096 : 2048; sun.shadow.mapSize.set(sz, sz);
    const sc = sun.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 10; sc.far = 600;
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = q === 'ultra' ? 4 : 3;   // bordes de sombra suaves
    this.shadowHalf = 80;
    // iluminación global aproximada: el color de las luces del show rebota en paredes, suelo y público
    this.gi = new THREE.HemisphereLight(0x000000, 0x000000, 0); this.giCol = new THREE.Color(); this.giT = new THREE.Color(); s.add(this.gi);
    s.add(sun); s.add(sun.target);
    this.sunDir = new V3(0.5, 0.5, 0.3).normalize();
    // reserva fija de luces puntuales (no cambia el nº de luces: no recompila shaders)
    this.pool = [];
    const NL = q === 'baja' ? 4 : q === 'media' ? 6 : 10;
    for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffffff, 0, 30, 1.6); l.position.set(0, -50, 0); s.add(l); this.pool.push({ l, used: false }); }
    // cielo
    this.skyMat = new THREE.ShaderMaterial({ uniforms: { sunDir: { value: this.sunDir }, night: { value: 1 }, dusk: { value: 0 }, time: { value: 0 } }, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false, defines: QN() >= 2 && Settings.clouds !== 'no' ? { VCLOUDS: QN() >= 3 ? 18 : 10 } : {} });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), this.skyMat);
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; s.add(this.sky);
    this.pmrem = new THREE.PMREMGenerator(r);
    this.buildSurroundings();
    this.resize();
  },
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const pr = this.renderer.getPixelRatio();
    if (this.post) this.post.setSize(Math.floor(w * pr), Math.floor(h * pr));
    if (this.mirror) this.mirror.setSize(Math.floor(w * pr), Math.floor(h * pr));
  },
  // momento del día: 'noche' | 'atardecer' | 'dia'
  setTime(mode) {
    this.mode = mode;
    const nf = mode === 'noche' ? 1 : 0, dk = mode === 'atardecer' ? 1 : 0;
    this.nightF = nf;
    this.skyMat.uniforms.night.value = nf; this.skyMat.uniforms.dusk.value = dk;
    if (mode === 'dia') this.sunDir.set(0.45, 0.75, 0.3).normalize();
    else if (mode === 'atardecer') this.sunDir.set(0.85, 0.08, -0.45).normalize();
    else this.sunDir.set(-0.5, 0.42, -0.75).normalize();
    const s = this.scene;
    this.sun.color.set(mode === 'dia' ? 0xfff2e0 : mode === 'atardecer' ? 0xff9050 : 0x8fa0d8);
    this.sun.intensity = mode === 'dia' ? 2.8 : mode === 'atardecer' ? 2.0 : 0.35;
    this.sun.castShadow = this.renderer.shadowMap.enabled && mode !== 'noche';
    this.hemi.color.set(mode === 'dia' ? 0xcfe2ff : mode === 'atardecer' ? 0xffa880 : 0x404c88);
    this.hemi.groundColor.set(mode === 'dia' ? 0x4a4038 : mode === 'atardecer' ? 0x3a2430 : 0x120c18);
    this.hemi.intensity = mode === 'dia' ? 0.9 : mode === 'atardecer' ? 0.7 : 0.6;
    s.fog.color.set(mode === 'dia' ? 0xa8c0dc : mode === 'atardecer' ? 0x7a4a5a : 0x05040c);
    s.fog.near = mode === 'noche' ? 160 : 260; s.fog.far = mode === 'noche' ? 1300 : 2200;
    if (this.seaMat) { this.seaMat.uniforms.night.value = nf; this.seaMat.uniforms.dusk.value = dk; }
    const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), this.skyMat));
    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromScene(es, 0.03);
    s.environment = this.envRT.texture;
    s.environmentIntensity = mode === 'noche' ? 0.6 : 1.0;
    this.renderer.toneMappingExposure = mode === 'dia' ? 0.9 : mode === 'atardecer' ? 1.0 : 1.15;
    if (this.post) { this.post.comp.uniforms.strength.value = mode === 'noche' ? 0.85 : mode === 'atardecer' ? 0.6 : 0.4; }
    if (this.cityMat) this.cityMat.emissiveIntensity = mode === 'dia' ? 0 : mode === 'atardecer' ? 0.6 : 1.4;
  },
  // entorno: suelo, mar, ciudad al fondo, calle
  buildSurroundings() {
    const s = this.scene;
    const at = Tex.asphalt(); at.repeat.set(120, 120);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: at, color: 0x8a8a90, roughness: 0.92 }));
    pbrize(g.material, 0.8); g.rotation.x = -Math.PI / 2; g.position.y = -0.03; this.groundMat = g.material; g.receiveShadow = true; s.add(g); this.groundMesh = g;
    // mar al norte (z negativo)
    this.seaMat = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, sunDir: { value: this.sunDir }, night: { value: 1 }, dusk: { value: 0 }, deep: { value: new THREE.Color(0x01070c) }, glowC: { value: new THREE.Color(0x000000) }, glow: { value: 0 }, scale: { value: 0.05 } }, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: false });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 2600), this.seaMat); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.6, -1480); s.add(sea);
    const beach = new THREE.Mesh(new THREE.PlaneGeometry(6000, 120), new THREE.MeshStandardMaterial({ map: (() => { const t = Tex.sand(); t.repeat.set(200, 4); return t; })(), roughness: 1 }));
    beach.rotation.x = -Math.PI / 2; beach.position.set(0, -0.02, -160); s.add(beach);
    // ciudad iluminada (instancias)
    const wt = Tex.windows(); wt.colorSpace = THREE.SRGBColorSpace;
    this.cityMat = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.8, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 1.4, map: null });
    const N = QN() >= 2 ? 260 : 140, box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const uv = box.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 3);
    const im = new THREE.InstancedMesh(box, this.cityMat, N);
    const r = rng(99), m = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const a = Math.PI * 0.15 + r() * Math.PI * 1.7, d = 320 + r() * 700;
      const x = Math.sin(a) * d, z = Math.cos(a) * d * 0.9 + 120;
      if (z < -120) { i--; continue; }
      const w = 18 + r() * 40, h = 15 + Math.pow(r(), 2.2) * 140;
      m.makeScale(w, h, 18 + r() * 40); m.setPosition(x, 0, z); im.setMatrixAt(i, m);
    }
    s.add(im); this.city = im;
    // farolas de calle (frente del solar)
    this.streetLamps = [];
  },
  // la calle y el solar dependen del tamaño de la parcela
  buildLot(W, D) {
    if (this.lotGroup) { this.scene.remove(this.lotGroup); this.lotGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const g = this.lotGroup = new THREE.Group(); this.scene.add(g);
    // acera alrededor de la parcela
    const pv = Tex.get('concrete').clone(); pv.needsUpdate = true; pv.repeat.set((W + 16) / 4, (D + 16) / 4);
    // el suelo general deja un hueco donde está la parcela (para poder hundir pistas)
    this.groundMesh.geometry.dispose(); const at = this.groundMat.map; at.repeat.set(120, 120);
    this.groundMesh.geometry = ringGeo(1500, W / 2 + 8, D / 2 + 8); this.groundMesh.rotation.x = 0;
    pv.repeat.set((W + 16) / 4, (D + 16) / 4);
    const side = new THREE.Mesh(floorGeo(-W / 2 - 8, -D / 2 - 8, W / 2 + 8, D / 2 + 8, [[[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]]), new THREE.MeshStandardMaterial({ map: pv, color: 0x6a6a70, roughness: 0.9 }));
    side.position.y = -0.015; side.receiveShadow = true; g.add(side);
    // suelo de la parcela: baldosa de patio clara para ver bien dónde se construye
    const lt = Tex.canvas(256, 256, (x, w, h) => { x.fillStyle = '#8c8a92'; x.fillRect(0, 0, w, h); Tex.noiseFill(x, w, h, 9000, 0.08, 17); x.fillStyle = 'rgba(30,26,40,0.55)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 1, 0, 2, h); x.fillRect(0, i * 64 - 1, w, 2); } });
    lt.repeat.set(W / 4, D / 4);
    this.lotW = W; this.lotD = D;
    const lot = new THREE.Mesh(floorGeo(-W / 2, -D / 2, W / 2, D / 2, []), addReflection(new THREE.MeshStandardMaterial({ map: lt, roughness: 0.55, metalness: 0.05, emissive: 0x2a2440, emissiveIntensity: 0.35 }), 0.12, 3));
    lot.position.y = -0.005; lot.receiveShadow = true; g.add(lot); this.lotFloor = lot;
    if (this.mirror) this.mirror.hide.push(lot);
    const edge = new GB(); const t = 0.12;
    edge.box(new V3(0, 0.03, -D / 2), AX.x, AX.y, AX.z, W, 0.06, t); edge.box(new V3(0, 0.03, D / 2), AX.x, AX.y, AX.z, W, 0.06, t);
    edge.box(new V3(-W / 2, 0.03, 0), AX.x, AX.y, AX.z, t, 0.06, D); edge.box(new V3(W / 2, 0.03, 0), AX.x, AX.y, AX.z, t, 0.06, D);
    this.lotEdge = new THREE.Mesh(edge.build(), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x00e5ff).multiplyScalar(1.6) })); g.add(this.lotEdge);
    // calle delante (z+)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(W + 400, 14), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75, metalness: 0.1 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, -0.01, D / 2 + 15); road.receiveShadow = true; g.add(road);
    const lines = new GB(); for (let x = -W / 2 - 200; x < W / 2 + 200; x += 6) lines.box(new V3(x, 0, D / 2 + 15), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 3, 0.02, 0.18);
    g.add(new THREE.Mesh(lines.build(), new THREE.MeshBasicMaterial({ color: 0xd8d8c0 })));
    // farolas
    const pole = new GB(); const lamps = [];
    for (let x = -W / 2 - 6; x <= W / 2 + 6; x += 16) { pole.cyl(new V3(x, 0, D / 2 + 8.5), new V3(x, 7, D / 2 + 8.5), 0.1, 8, 0.07); pole.box(new V3(x, 7, D / 2 + 9.3), new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.3, 0.12, 1.6); lamps.push(new V3(x, 6.9, D / 2 + 9.8)); }
    g.add(new THREE.Mesh(pole.build(), new THREE.MeshStandardMaterial({ color: 0x30333a, metalness: 0.6, roughness: 0.5 })));
    const hg = new GB(); for (const p of lamps) hg.box(p, new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.25, 0.04, 0.6);
    g.add(new THREE.Mesh(hg.build(), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })));
    const pg = new THREE.BufferGeometry(); const pp = []; for (const p of lamps) pp.push(p.x, p.y - 0.2, p.z);
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    const gl = new THREE.Points(pg, new THREE.PointsMaterial({ map: Tex.get('glow'), size: 5, color: 0xffb060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(gl);
    // charcos de luz en la acera
    const sg = new GB(); for (const p of lamps) { const c = new THREE.CircleGeometry(4.5, 24); c.rotateX(-Math.PI / 2); c.translate(p.x, 0.01, p.z - 0.5); sg.geo(c); }
    g.add(new THREE.Mesh(sg.build(), new THREE.MeshBasicMaterial({ map: Tex.get('spot'), color: 0x6a4a28, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    // valla perimetral baja
    const fence = new GB(), h = 1.1;
    const seg = (a, b) => { const d = new V3().subVectors(b, a), L = d.length(); d.normalize(); const c = a.clone().add(b).multiplyScalar(0.5); fence.box(c.setY(h / 2), d, new V3(0, 1, 0), new V3().crossVectors(d, new V3(0, 1, 0)), L, h, 0.15); };
    const hw = W / 2 + 0.5, hd = D / 2 + 0.5;
    seg(new V3(-hw, 0, -hd), new V3(hw, 0, -hd)); seg(new V3(-hw, 0, -hd), new V3(-hw, 0, hd)); seg(new V3(hw, 0, -hd), new V3(hw, 0, hd));
    seg(new V3(-hw, 0, hd), new V3(-6, 0, hd)); seg(new V3(6, 0, hd), new V3(hw, 0, hd));
    const fm = new THREE.Mesh(fence.build(), new THREE.MeshStandardMaterial({ color: 0x2b2b33, roughness: 0.7 })); fm.castShadow = true; g.add(fm);
    // ocultar edificios que caigan encima
    const m = new THREE.Matrix4(), p = new V3(), q = new THREE.Quaternion(), sc = new V3();
    for (let i = 0; i < this.city.count; i++) { this.city.getMatrixAt(i, m); m.decompose(p, q, sc); if (Math.abs(p.x) < W / 2 + 60 + sc.x / 2 && Math.abs(p.z) < D / 2 + 60 + sc.z / 2) { m.makeScale(0, 0, 0); this.city.setMatrixAt(i, m); } }
    this.city.instanceMatrix.needsUpdate = true;
  },
  setLotHoles(holes) { if (!this.lotFloor) return; this.lotFloor.geometry.dispose(); this.lotFloor.geometry = floorGeo(-this.lotW / 2, -this.lotD / 2, this.lotW / 2, this.lotD / 2, holes); },
  takeLight() { const p = this.pool.find(x => !x.used); if (!p) return null; p.used = true; return p.l; },
  freeLights() { for (const p of this.pool) { p.used = false; p.l.intensity = 0; p.l.position.set(0, -50, 0); } },
  update(dt, focus) {
    this.t += dt;
    this.skyMat.uniforms.time.value = this.t;
    this.seaMat.uniforms.time.value = this.t;
    if (focus && this.sun.castShadow) {
      const sun = this.sun, step = 4;
      const fx = Math.round(focus.x / step) * step, fz = Math.round(focus.z / step) * step;
      sun.target.position.set(fx, 0, fz);
      sun.position.copy(sun.target.position).addScaledVector(this.sunDir, 300);
      // la zona de sombras se ajusta al zoom: más nítidas de cerca
      const want = clamp(this.camera.position.distanceTo(focus) * 1.1, 28, 90);
      if (Math.abs(want - this.shadowHalf) > this.shadowHalf * 0.15) { this.shadowHalf = want; const sc = sun.shadow.camera; sc.left = sc.bottom = -want; sc.right = sc.top = want; sc.updateProjectionMatrix(); }
    }
    // rebote de luz (GI aproximada) a partir de los haces que hay cerca de la cámara
    if (typeof FX !== 'undefined' && FX.gi) {
      const G = FX.gi, on = QN() >= 1 && Settings.gi !== 'no';
      if (on && G.w > 0.0001) this.giT.setRGB(G.r / G.w, G.g / G.w, G.b / G.w).multiplyScalar(Math.min(1, G.w / 5)); else this.giT.setRGB(0, 0, 0);
      this.giCol.lerp(this.giT, Math.min(1, dt * 3));
      const k = this.nightF ? 0.6 : 0.2;
      this.gi.color.copy(this.giCol).multiplyScalar(0.7); this.gi.groundColor.copy(this.giCol); this.gi.intensity = on ? k : 0;
      G.r = G.g = G.b = G.w = 0; G.focus = focus || null;
    }
    this.sky.position.copy(this.camera.position);
  },
  render() {
    if (this.mirror) this.mirror.render(this.scene, this.camera);
    if (this.post) this.post.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
  }
};
