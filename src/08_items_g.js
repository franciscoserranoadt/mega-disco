/* ---------- Modelos 3D propios (Blender → .glb) ---------- */
// Lector de glTF 2.0 binario (.glb) o .gltf con datos incrustados: mallas, materiales PBR (color, metal, rugosidad,
// normal map, emisión, transparencia), texturas y jerarquía de nodos. No lee animaciones, huesos ni compresión Draco.
const GLB = {
  parse(buf) {
    const dv = new DataView(buf); let json, bin = null;
    if (dv.getUint32(0, true) === 0x46546C67) {
      let off = 12;
      while (off < buf.byteLength) {
        const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
        if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, off + 8, len)));
        else if (type === 0x004E4942) bin = buf.slice(off + 8, off + 8 + len);
        off += 8 + len;
      }
    } else json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf)));
    if (!json || !json.asset) throw new Error('No es un archivo glTF');
    if ((json.extensionsRequired || []).some(e => /draco|meshopt|ktx|basisu/i.test(e))) throw new Error('El modelo está comprimido (Draco/Meshopt). En Blender, exporta sin compresión.');
    const buffers = (json.buffers || []).map((b, i) => {
      if (b.uri && b.uri.startsWith('data:')) { const s = atob(b.uri.split(',')[1]); const u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k); return u.buffer; }
      if (b.uri) throw new Error('El .gltf usa archivos aparte. Exporta en Blender como «glTF Binario (.glb)».');
      return bin;
    });
    const view = (i) => { const v = json.bufferViews[i]; return { buf: buffers[v.buffer], off: v.byteOffset || 0, len: v.byteLength, stride: v.byteStride || 0 }; };
    const CT = { 5120: [Int8Array, 1], 5121: [Uint8Array, 1], 5122: [Int16Array, 2], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] };
    const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const accCache = {};
    const acc = (i) => {
      if (accCache[i]) return accCache[i];
      const a = json.accessors[i], [T, bs] = CT[a.componentType], nc = NC[a.type], n = a.count * nc;
      let arr;
      if (a.bufferView == null) arr = new T(n);
      else {
        const v = view(a.bufferView), off = v.off + (a.byteOffset || 0), es = nc * bs;
        if (!v.stride || v.stride === es) arr = new T(v.buf.slice(off, off + n * bs));
        else { arr = new T(n); const src = new DataView(v.buf); const rd = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
          for (let k = 0; k < a.count; k++) for (let c = 0; c < nc; c++) arr[k * nc + c] = src[rd](off + k * v.stride + c * bs, true); }
      }
      let out = arr;
      if (a.normalized && !(arr instanceof Float32Array)) { const m = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType]; out = new Float32Array(arr.length); for (let k = 0; k < arr.length; k++) out[k] = Math.max(arr[k] / m, -1); }
      return (accCache[i] = { arr: out, nc, norm: !!a.normalized });
    };
    // texturas
    const texCache = {};
    const tex = (ti, srgb) => {
      if (ti == null || !json.textures || !json.textures[ti]) return null;
      const key = ti + (srgb ? 's' : 'l'); if (texCache[key]) return texCache[key];
      const t0 = json.textures[ti], img = json.images[t0.source]; if (!img) return null;
      let url;
      if (img.bufferView != null) { const v = view(img.bufferView); url = URL.createObjectURL(new Blob([new Uint8Array(v.buf, v.off, v.len)], { type: img.mimeType || 'image/png' })); }
      else if (img.uri && img.uri.startsWith('data:')) url = img.uri; else return null;
      const im = new Image(), t = new THREE.Texture(im);
      im.onload = () => { t.needsUpdate = true; }; im.src = url;
      t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4;
      const sm = (json.samplers || [])[t0.sampler] || {}, W = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };
      t.wrapS = W[sm.wrapS] || THREE.RepeatWrapping; t.wrapT = W[sm.wrapT] || THREE.RepeatWrapping;
      return (texCache[key] = t);
    };
    const mats = (json.materials || []).map(m => {
      const pb = m.pbrMetallicRoughness || {}, bc = pb.baseColorFactor || [1, 1, 1, 1], ex = m.extensions || {};
      const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(bc[0], bc[1], bc[2], THREE.LinearSRGBColorSpace), metalness: pb.metallicFactor != null ? pb.metallicFactor : 1, roughness: pb.roughnessFactor != null ? pb.roughnessFactor : 1 });
      mat.map = tex(pb.baseColorTexture && pb.baseColorTexture.index, true);
      const mr = tex(pb.metallicRoughnessTexture && pb.metallicRoughnessTexture.index, false); if (mr) { mat.metalnessMap = mr; mat.roughnessMap = mr; }
      if (m.normalTexture) { mat.normalMap = tex(m.normalTexture.index, false); const k = m.normalTexture.scale != null ? m.normalTexture.scale : 1; mat.normalScale.set(k, -k); }
      if (m.occlusionTexture) { mat.aoMap = tex(m.occlusionTexture.index, false); }
      const ef = m.emissiveFactor || [0, 0, 0], es = ex.KHR_materials_emissive_strength ? ex.KHR_materials_emissive_strength.emissiveStrength : 1;
      mat.emissive.setRGB(ef[0], ef[1], ef[2], THREE.LinearSRGBColorSpace); mat.emissiveIntensity = es;
      mat.emissiveMap = tex(m.emissiveTexture && m.emissiveTexture.index, true);
      if (m.alphaMode === 'BLEND') { mat.transparent = true; mat.opacity = bc[3]; mat.depthWrite = false; }
      else if (m.alphaMode === 'MASK') mat.alphaTest = m.alphaCutoff != null ? m.alphaCutoff : 0.5;
      if (m.doubleSided) mat.side = THREE.DoubleSide;
      mat.name = m.name || ''; return mat;
    });
    const defMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.6, metalness: 0 });
    const meshes = (json.meshes || []).map(me => me.primitives.filter(p => p.mode == null || p.mode === 4).map(p => {
      const g = new THREE.BufferGeometry(), A = p.attributes;
      const add = (name, k) => { if (A[k] == null) return; const a = acc(A[k]); g.setAttribute(name, new THREE.BufferAttribute(a.arr, a.nc, false)); };
      add('position', 'POSITION'); add('normal', 'NORMAL'); add('uv', 'TEXCOORD_0'); add('uv1', 'TEXCOORD_1'); add('color', 'COLOR_0');
      if (p.indices != null) { const a = acc(p.indices); g.setIndex(new THREE.BufferAttribute(a.arr instanceof Uint8Array ? new Uint16Array(a.arr) : a.arr, 1)); }
      if (!g.attributes.normal) g.computeVertexNormals();
      const mat = p.material != null ? mats[p.material] : defMat;
      if (g.attributes.color && mat !== defMat) mat.vertexColors = true;
      return { g, mat };
    }));
    const root = new THREE.Group();
    const node = (ni) => {
      const n = json.nodes[ni], o = new THREE.Group(); o.name = n.name || '';
      if (n.matrix) { o.matrix.fromArray(n.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); }
      else { if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); }
      if (n.mesh != null) for (const pr of meshes[n.mesh]) { const m = new THREE.Mesh(pr.g, pr.mat); m.castShadow = m.receiveShadow = true; o.add(m); }
      for (const c of n.children || []) o.add(node(c));
      return o;
    };
    const sc = (json.scenes || [])[json.scene || 0];
    for (const ni of (sc ? sc.nodes : json.nodes.map((_, i) => i))) root.add(node(ni));
    let tris = 0; for (const ms of meshes) for (const pr of ms) tris += (pr.g.index ? pr.g.index.count : pr.g.attributes.position.count) / 3;
    root.userData.tris = tris | 0;
    return root;
  }
};

// almacén de modelos en el móvil (IndexedDB) + índice rápido
const Models = {
  idx() { return Store.get('models', []); },
  _db: null,
  db() {
    if (this._db) return this._db;
    return (this._db = new Promise((ok, ko) => { const r = indexedDB.open('megadisco-models', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }));
  },
  async put(key, buf) { const d = await this.db(); return new Promise((ok, ko) => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').put(buf, key); t.oncomplete = ok; t.onerror = () => ko(t.error); }); },
  async getBuf(key) { const d = await this.db(); return new Promise((ok, ko) => { const r = d.transaction('m').objectStore('m').get(key); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); },
  async del(key) { const d = await this.db(); await new Promise(ok => { const t = d.transaction('m', 'readwrite'); t.objectStore('m').delete(key); t.oncomplete = ok; t.onerror = ok; }); Store.set('models', this.idx().filter(m => m.k !== key)); },
  cache: {},
  load(key) {   // promesa con la plantilla (se comparte entre todas las copias)
    if (!this.cache[key]) this.cache[key] = this.getBuf(key).then(b => { if (!b) throw new Error('No está en este móvil'); return GLB.parse(b); });
    return this.cache[key];
  },
  async add(file) {
    const buf = await file.arrayBuffer();
    const tpl = GLB.parse(buf);   // comprueba que se puede leer
    const name = (file.name || 'Modelo').replace(/\.(glb|gltf)$/i, '').slice(0, 28), key = 'm' + Date.now().toString(36);
    await this.put(key, buf);
    this.cache[key] = Promise.resolve(tpl);
    Store.set('models', [...this.idx(), { k: key, n: name, kb: Math.round(buf.byteLength / 1024), tris: tpl.userData.tris }]);
    return { key, name, tris: tpl.userData.tris };
  }
};

def('modelo3d', {
  cat: 'deco', name: 'Modelo 3D propio (Blender .glb)', icon: '🧊', w: 2, d: 2,
  desc: 'Un modelo 3D tuyo hecho en Blender (o descargado) en formato .glb, con sus materiales y texturas. Impórtalo desde ☰ Menú → «Importar modelo 3D».',
  params: [
    { k: 'mod', n: 'Modelo', t: 'sel', o: () => { const l = Models.idx(); return l.length ? l.map(m => [m.k, m.n + ' (' + Math.round((m.tris || 0) / 1000) + 'k triáng.)']) : [['', '— importa uno desde el menú —']]; }, d: '' },
    { k: 'alto', n: 'Altura (m) · 0 = tamaño original', t: 'range', min: 0, max: 40, step: 0.1, d: 0 },
    { k: 'esc', n: 'Escala extra', t: 'range', min: 0.1, max: 10, step: 0.05, d: 1 },
    { k: 'elev', n: 'Elevar del suelo (m)', t: 'range', min: 0, max: 30, step: 0.1, d: 0 },
    { k: 'gira', n: 'Girar solo', t: 'sel', o: [['no', 'No'], ['lento', 'Lento'], ['rapido', 'Rápido'], ['ritmo', 'Al ritmo']], d: 'no' },
    { k: 'brillo', n: 'Brillo de las partes que emiten luz', t: 'range', min: 0, max: 5, step: 0.1, d: 1 },
    { k: 'bloq', n: 'La gente no pasa por encima', t: 'sel', o: [['si', 'Sí'], ['no', 'No']], d: 'si' }],
  build(it, ctx) {
    const g = new THREE.Group(), P = it.p, hold = new THREE.Group(); g.add(hold);
    // marcador mientras carga o si falta
    const ph = mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), new THREE.MeshStandardMaterial({ color: 0x7a5cff, roughness: 0.4, transparent: true, opacity: 0.5 }), g, 0, 0.6, 0);
    let spin = null, dead = false, emis = []; const blk = [-0.8, -0.8, 0.8, 0.8];
    if (P.mod) Models.load(P.mod).then(tpl => {
      if (dead) return;
      const o = tpl.clone(true); hold.add(o);
      const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new V3()), c = bb.getCenter(new V3());
      const k = (P.alto > 0 && sz.y > 0 ? P.alto / sz.y : 1) * (P.esc || 1);
      o.position.set(-c.x, -bb.min.y, -c.z); hold.scale.setScalar(k); hold.position.y = P.elev || 0;
      o.traverse(m => { if (m.isMesh && m.material && m.material.emissive) { if (m.material.emissive.getHex() || m.material.emissiveMap) { m.material = m.material.clone(); m.material.emissiveIntensity *= (P.brillo != null ? P.brillo : 1); emis.push(m.material); } } });
      it._w = Math.max(0.5, sz.x * k); it._d = Math.max(0.5, sz.z * k); blk[0] = -it._w / 2; blk[1] = -it._d / 2; blk[2] = it._w / 2; blk[3] = it._d / 2;
      g.remove(ph); ph.geometry.dispose(); ph.material.dispose();
      if (P.gira && P.gira !== 'no') spin = P.gira;
    }).catch(e => { ph.material.color.set(0xff3355); console.warn(e); });
    return {
      g, crowd: null,
      blocks: P.bloq !== 'no' && !(P.elev > 2) ? [blk] : null,
      update(S, dt) { if (spin) hold.rotation.y += dt * (spin === 'rapido' ? 1.5 : spin === 'ritmo' ? 0.4 + 3 * Math.pow(1 - fract(S.beat), 4) : 0.3); },
      dispose() { dead = true; for (const m of emis) m.dispose(); }
    };
  }
});
