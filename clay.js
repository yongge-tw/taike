/* 黏土工具箱：材質、捏形狀、合併模型。全部模型都是程式捏的，沒有外部模型檔。 */
const Clay = (() => {
  const T = THREE;

  // ---- 色調映射：保留玩具般的飽和色（Khronos PBR Neutral）
  T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) {
      color *= toneMappingExposure;
      float x = min(color.r, min(color.g, color.b));
      float o = (x < 0.08 ? x - 6.25 * x * x : 0.04) * 0.3;
      color -= o;
      float p = max(color.r, max(color.g, color.b));
      if (p < 0.66) return color;
      float d = 1.0 - 0.66;
      float np = 1.0 - d * d / (p + d - 0.66);
      color *= np / p;
      float g = 1.0 - 1.0 / (0.15 * (p - np) + 1.0);
      return mix(color, vec3(np), g);
    }`);

  // ---- 黏土表面：可無縫拼接的雜訊。RG 斜率、B 大塊深淺、A 細斑
  function clayTexture() {
    const N = 512, h = new Float32Array(N * N), low = new Float32Array(N * N), mid = new Float32Array(N * N);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const octave = (cells, amp, out) => {
      const g = Array.from({ length: cells * cells }, rnd);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x / N * cells, fy = y / N * cells, ix = fx | 0, iy = fy | 0;
        let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
        const a = g[iy % cells * cells + ix % cells], b = g[iy % cells * cells + (ix + 1) % cells],
          c = g[(iy + 1) % cells * cells + ix % cells], d = g[(iy + 1) % cells * cells + (ix + 1) % cells];
        out[y * N + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    };
    octave(4, 1, low); octave(9, .5, low); octave(23, 1, mid); octave(61, .7, mid); octave(140, .5, mid);
    octave(5, 1.5, h); octave(12, .8, h); octave(29, .26, h); octave(70, .1, h); octave(150, .05, h);
    for (let k = 0; k < 4; k++) {                       // 很淡的指紋
      const cx = rnd() * N, cy = rnd() * N, r = 38 + rnd() * 24, sq = .6 + rnd() * .3, an = rnd() * 3.14;
      for (let y = -70; y < 70; y++) for (let x = -70; x < 70; x++) {
        const u = x * Math.cos(an) + y * Math.sin(an), v = (y * Math.cos(an) - x * Math.sin(an)) / sq, e = Math.hypot(u, v);
        if (e > r) continue;
        h[((cy + y + N | 0) % N) * N + (cx + x + N | 0) % N] += Math.sin(Math.hypot(u, v + 18) * .8) * .035 * Math.min(1, (r - e) / 20);
      }
    }
    const px = new Uint8Array(N * N * 4), c8 = v => Math.max(0, Math.min(255, v));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
      px[i * 4] = c8(128 + dx * 400); px[i * 4 + 1] = c8(128 + dy * 400); px[i * 4 + 2] = c8(low[i] / 1.5 * 255); px[i * 4 + 3] = c8(mid[i] / 2.2 * 255);
    }
    const t = new T.DataTexture(px, N, N, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  }
  const tex = clayTexture();

  // 柔和的影子：16 點圓盤取樣，每個像素轉一個角度
  T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(/#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?#elif defined\( SHADOWMAP_TYPE_VSM \)/, `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      float sa = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), sh = 0.;
      for ( int i = 0; i < 16; i ++ ) { float fi = float( i ), sr = sqrt( ( fi + .5 ) / 16. ) * shadowRadius, an = fi * 2.39996 + sa; sh += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( an ), sin( an ) ) * sr / shadowMapSize, shadowCoord.z ); }
      shadow = sh / 16.;
    #elif defined( SHADOWMAP_TYPE_VSM )`);
  // 皮膚、黏土有一點透光：明暗交界帶一點暖色
  const SOFT = T.ShaderChunk.lights_physical_pars_fragment.replace(/(void RE_Direct_Physical[\s\S]*?)reflectedLight\.directDiffuse \+= irradiance \* BRDF_Lambert/, '$1const vec3 wr = vec3( .28, .13, .09 ); reflectedLight.directDiffuse += saturate( ( dot( geometryNormal, directLight.direction ) + wr ) / ( 1. + wr ) ) * directLight.color * BRDF_Lambert');

  // 所有黏土材質共用的著色器補丁。頂點屬性 mt.x：1～3 木紋方向、5 灰泥牆；mt.y：釉面亮度
  function patch(m, k = .55, bump = 1.1, soft = false) {
    m.onBeforeCompile = s => {
      s.uniforms.uClay = { value: tex }; s.uniforms.uK = { value: k }; s.uniforms.uBump = { value: bump };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mt; varying vec2 vMt; varying vec3 vCp; varying vec3 vCn;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vCp = position; vCn = normal; vMt = mt;
          #ifdef USE_INSTANCING
            vCp = (instanceMatrix * vec4(position, 1.)).xyz; vCn = mat3(instanceMatrix) * normal;
          #endif`);
      if (soft) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', SOFT);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          uniform sampler2D uClay; uniform float uK, uBump; uniform mat3 normalMatrix; varying vec2 vMt; varying vec3 vCp; varying vec3 vCn;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 cw = pow(abs(normalize(vCn)), vec3(4.)); cw /= cw.x + cw.y + cw.z;
          vec4 cx = texture2D(uClay, vCp.zy * uK), cy = texture2D(uClay, vCp.xz * uK), cz = texture2D(uClay, vCp.xy * uK);
          vec2 cl = cx.zw * cw.x + cy.zw * cw.y + cz.zw * cw.z; float gl = clamp(vMt.y, 0., 1.), isW = step(.5, vMt.x) * step(vMt.x, 3.5), isP = step(4.5, vMt.x) * step(vMt.x, 5.5), wg = .5;
          diffuseColor.rgb *= 1. + ((cl.x - .5) * .16 + (cl.y - .5) * .12) * (1. - gl * .8);
          if (isW > .5) {
            vec3 gp = vMt.x < 1.5 ? vCp : vMt.x < 2.5 ? vCp.yzx : vCp.zxy; float gc = gp.y + gp.z * 1.13;
            vec2 w1 = texture2D(uClay, vec2(gp.x * .045, gc * .33)).zw, w2 = texture2D(uClay, vec2(gp.x * .09, gc * 1.25)).zw;
            wg = smoothstep(.25, .78, w1.x * .5 + w2.x * .25 + w2.y * .25); float ring = .5 + .5 * sin(w1.x * 46. + gc * 9.);
            diffuseColor.rgb *= mix(vec3(.60, .54, .50), vec3(1.2, 1.17, 1.12), wg) * (1. - .16 * ring * ring) * (1. - .22 * smoothstep(.62, .8, w2.y));
          }
          if (vMt.x > 5.5) { vec2 bq = vCp.xz * vec2(2.3, 4.6); bq.x += .5 * mod(floor(bq.y), 2.); vec2 bf = fract(bq), bw = fwidth(bq) + .001, be = min(bf, 1. - bf); float ln = min(smoothstep(.02, .035 + bw.x, be.x), smoothstep(.04, .08 + bw.y, be.y)), hs = fract(sin(dot(floor(bq), vec2(12.98, 78.23))) * 43758.5);
            float bl = clamp(1.4 - max(bw.x, bw.y) * 2.2, 0., 1.); diffuseColor.rgb *= mix(1., mix(.66, 1., ln) * (.88 + .24 * hs), bl); }
          if (isP > .5) { float pl = texture2D(uClay, vCp.xy * .11).z; diffuseColor.rgb *= .9 + .2 * pl; }`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor - isW * .16 * wg + (cl.y - .5) * .14, .13, gl);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 cg = vec3(0., cx.y - .5, cx.x - .5) * cw.x + vec3(cy.x - .5, 0., cy.y - .5) * cw.y + vec3(cz.x - .5, cz.y - .5, 0.) * cw.z;
          normal = normalize(normal - normalMatrix * cg * uBump * (1. - gl * .86) * (1. - isW * .6) * (1. - isP * .35));`)
        .replace('#include <opaque_fragment>', `
          float rim = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.);
          outgoingLight += diffuseColor.rgb * rim * .16 * (1. - gl);
          outgoingLight = min(outgoingLight, vec3(9.));
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'clay' + k + '_' + bump + soft;
    return m;
  }
  const mat = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 }), .55, .85);
  const matFine = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 }), 1.3, .5, true);   // 近看的角色用
  const matBig = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .58, metalness: 0 }), .3, .6, true);      // 大字
  const matInst = patch(new T.MeshStandardMaterial({ roughness: .76, metalness: 0 }), .55, .8);
  const matLeaf = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 }), .8, .9, true);      // 樹葉、草
  const glow = new T.MeshBasicMaterial({ vertexColors: true });                                                       // 會亮的燈，強度隨夜色調
  const clayMats = [mat, matFine, matBig, matInst, matLeaf];
  const WOOD = new Set([0xb07a45, 0x6e4428, 0x8a5230, 0x6f3f24, 0xa9683c, 0x8a5a32, 0x5a331f, 0x6b3a22]);               // 這些顏色自動上木紋

  // ---- 基本形狀（有快取）
  const cache = new Map();
  const memo = (key, f) => { if (!cache.has(key)) cache.set(key, f()); return cache.get(key); };

  function box(w, h, d, r = .08) {
    return memo('b' + [w, h, d, r], () => {
      r = Math.min(r, w / 2, h / 2, d / 2);
      const sg = Math.max(w, h, d) < .42 ? 3 : 4, g = new T.BoxGeometry(2, 2, 2, sg, sg, sg), p = g.attributes.position, n = g.attributes.normal;
      const half = [w / 2, h / 2, d / 2], v = [0, 0, 0];
      const map = (t, H) => Math.abs(t) > .9 ? Math.sign(t) * H : Math.abs(t) > .3 ? Math.sign(t) * (H - r) : 0;
      for (let i = 0; i < p.count; i++) {
        const q = [map(p.getX(i), half[0]), map(p.getY(i), half[1]), map(p.getZ(i), half[2])];
        const c = q.map((a, k) => Math.max(-(half[k] - r), Math.min(half[k] - r, a)));
        let dx = q[0] - c[0], dy = q[1] - c[1], dz = q[2] - c[2], L = Math.hypot(dx, dy, dz) || 1;
        dx /= L; dy /= L; dz /= L;
        p.setXYZ(i, c[0] + dx * r, c[1] + dy * r, c[2] + dz * r); n.setXYZ(i, dx, dy, dz);
      }
      return g;
    });
  }
  const ball = (r = 1, q = 1) => memo('s' + r + '_' + q, () => new T.SphereGeometry(r, Math.round(18 * q), Math.round(13 * q)));
  // 圓柱／圓錐，邊緣是圓的；底在 y=0
  function cyl(r1, r2, h, b = .06, seg = 18) {
    return memo('c' + [r1, r2, h, b, seg], () => {
      const b1 = Math.min(b, r1 * .9, h / 2), b2 = Math.min(b, r2 * .9, h / 2), P = [new T.Vector2(0, 0)];
      for (let i = 0; i <= 3; i++) { const a = -Math.PI / 2 + i / 3 * Math.PI / 2; P.push(new T.Vector2(r1 - b1 + Math.cos(a) * b1, b1 + Math.sin(a) * b1)); }
      P.push(new T.Vector2((r1 + r2) / 2, h / 2));
      for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI / 2; P.push(new T.Vector2(r2 - b2 + Math.cos(a) * b2, h - b2 + Math.sin(a) * b2)); }
      P.push(new T.Vector2(0, h));
      return new T.LatheGeometry(P, seg);
    });
  }
  // 車床：給輪廓點 [[半徑,高],…]
  const lathe = (pts, seg = 22) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(pts.length * 4), seg);
  const torus = (R, r, arc = 6.2832) => memo('t' + [R, r, arc], () => new T.TorusGeometry(R, r, 9, 26, arc));
  // 黏土條：沿曲線，粗細可變；radii 是數字或陣列；flat 壓扁
  function strip(points, radii, seg = 18, sides = 9, flat = 1, up = [0, 1, 0]) {
    const cv = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), R = Array.isArray(radii) ? radii : [radii, radii];
    const pos = [], nor = [], idx = [], U = new T.Vector3(...up), t = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, f = u * (R.length - 1), k = Math.min(R.length - 2, f | 0);
      let r = R[k] + (R[k + 1] - R[k]) * (f - k);
      const e = Math.min(u, 1 - u) * seg / 1.5; if (e < 1) r *= Math.sqrt(1 - (1 - e) ** 2) * .98 + .02;  // 兩端收圓
      cv.getPoint(u, c); cv.getTangent(u, t); a.crossVectors(t, U); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); b.crossVectors(a, t).normalize();
      for (let j = 0; j <= sides; j++) {
        const an = j / sides * 6.28318, x = Math.cos(an), y = Math.sin(an);
        pos.push(c.x + (a.x * x + b.x * y * flat) * r, c.y + (a.y * x + b.y * y * flat) * r, c.z + (a.z * x + b.z * y * flat) * r);
        const nx = a.x * x * flat + b.x * y, ny = a.y * x * flat + b.y * y, nz = a.z * x * flat + b.z * y, L = Math.hypot(nx, ny, nz) || 1;
        nor.push(nx / L, ny / L, nz / L);
        if (i < seg && j < sides) { const q = i * (sides + 1) + j; idx.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2); }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    return g;
  }
  // 平面輪廓拉厚
  function slab(pts, depth, bevel = .05, holes = [], curve = 8) {
    const s = new T.Shape(pts.map(p => new T.Vector2(...p)));
    holes.forEach(h => s.holes.push(new T.Path(h.map(p => new T.Vector2(...p)))));
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel * .5, bevelSegments: 2, curveSegments: curve });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  // 曲面：f(u,v)→[x,y,z]，u v 在 0..1
  function sheet(f, nu = 14, nv = 8) {
    const pos = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * (nu + 1) + i; idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // 變形：把形狀複製一份，逐點改座標後重算法線
  function bend(geo, f) {
    const g = geo.clone(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, r[0], r[1], r[2]); }
    g.computeVertexNormals(); return g;
  }
  // 把同一點的法線併在一起，方塊變形後看不到接縫
  function weld(g) { const P = g.attributes.position, N = g.attributes.normal, M = new Map(), K = i => Math.round(P.getX(i) * 500) + '_' + Math.round(P.getY(i) * 500) + '_' + Math.round(P.getZ(i) * 500); for (let i = 0; i < P.count; i++) { const k = K(i), v = M.get(k) || [0, 0, 0]; v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i); M.set(k, v); } for (let i = 0; i < P.count; i++) { const v = M.get(K(i)), L = Math.hypot(...v) || 1; N.setXYZ(i, v[0] / L, v[1] / L, v[2] / L); } return g; }
  const taper = (w, h, d, k, r = .05) => memo('tp' + [w, h, d, k, r], () => bend(box(w, h, d, r), (x, y, z) => { const s = 1 + (k - 1) * (y / h + .5); return [x * s, y, z * s]; }));
  // 石頭、山壁：方塊加雜訊
  const rock = (w, h, d, seed = 1, rough = .12, round = .5) => memo('rk' + [w, h, d, seed, rough, round], () => weld(bend(new T.BoxGeometry(2, 2, 2, w > 1.4 ? 14 : 7, w > 1.4 ? 14 : 7, w > 1.4 ? 14 : 7), (x, y, z) => {
    const L = Math.hypot(x, y, z), m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)), k = 1 + (m / L * 1.25 - 1) * round;
    const n = Math.sin(x * 2.3 + seed * 1.7 + y * 1.1) * Math.sin(y * 3.1 + seed) + Math.sin(z * 2.9 + seed * 2.3 + x) * .7 + Math.sin((x + z) * 5 + y * 4 + seed) * .35;
    const s = k * (1 + n * rough); return [x * s * w / 2, y * (k * .5 + .5) * h / 2, z * s * d / 2];
  })));
  // 葉叢：好多小球黏成一團，只留外皮。頂點色記凹縫深淺
  const leaf = (sd = 1, q = 1, n = 15, flat = .9) => memo('lf' + [sd, q, n, flat], () => {
    const C = [], g = new T.SphereGeometry(1, Math.round(22 * q), Math.round(15 * q)), p = g.attributes.position, col = [];
    for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.86, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996 + sd * 1.7 + Math.sin(i * 3.1 + sd) * .3, m = .6 + .07 * Math.sin(i * 5.3 + sd * 2.1); C.push([Math.cos(a) * r * m, y * m, Math.sin(a) * r * m, .4 + .07 * Math.sin(i * 7.7 + sd)]); }
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let t = .62;
      for (const c of C) { const b = x * c[0] + y * c[1] + z * c[2], D = b * b - (c[0] * c[0] + c[1] * c[1] + c[2] * c[2]) + c[3] * c[3]; if (D > 0) t = Math.max(t, b + Math.sqrt(D)); }
      p.setXYZ(i, x * t, y * t * flat, z * t); const k = Math.min(1.12, .58 + Math.max(0, t - .7) * 1.35) * (.86 + .2 * y); col.push(k, k, k * .96);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const N = g.attributes.normal, w = Math.round(22 * q) + 1; for (let j = 0; j * w < N.count; j++) { const a = j * w, b = a + w - 1, v = [0, 1, 2].map(k => N.array[a * 3 + k] + N.array[b * 3 + k]), L = Math.hypot(...v) || 1; for (const o of [a, b]) N.setXYZ(o, v[0] / L, v[1] / L, v[2] / L); }   // 接縫補平
    return g;
  });
  // 針葉樹：一層層下垂的裙襬
  const fir = (q = 1, tiers = 4) => memo('fir' + q + tiers, () => {
    const P = [[0, .26]], K = [.5]; for (let i = 0; i < tiers; i++) { const u = i / tiers, r = .5 * (1 - u * .8), y = .26 + u * 1.08; P.push([r * .72, y - .02], [r, y], [r * .96, y + .07], [r * .5, y + .3], [r * .3, y + .36]); K.push(.55, .95, 1.12, .86, .6); } P.push([0, 1.62]); K.push(1.15);
    const sg = Math.round(22 * q), g = new T.LatheGeometry(P.map(a => new T.Vector2(...a)), sg), p = g.attributes.position, n = P.length, col = [];
    for (let i = 0; i < p.count; i++) { const j = i % n, a = Math.atan2(p.getZ(i), p.getX(i)), rim = j ? ((j - 1) % 5 === 1 || (j - 1) % 5 === 2 ? 1 : .3) : 0, w = Math.sin(a * 8 + Math.floor((j - 1) / 5) * 1.7), k = 1 + .1 * w * rim; p.setXYZ(i, p.getX(i) * k, p.getY(i) - .035 * w * rim, p.getZ(i) * k); col.push(K[j], K[j], K[j]); }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
  });
  // 中式屋頂：中間高、屋脊兩端翹
  const roofY = (x, z, w, d, h, up) => { const a = Math.min(1, Math.abs(2 * z / d)), b = Math.abs(2 * x / w); return h * Math.pow(1 - a, 1.35) + up * Math.pow(b, 3.4) * (1 - a * .55); };
  const roof = (w, d, h, up, t = .1) => memo('rf' + [w, d, h, up, t], () => bend(new T.BoxGeometry(w, t, d, 16, 1, 10), (x, y, z) => [x, y + roofY(x, z, w, d, h, up), z]));

  // ---- 立體字
  function glyph(ch, depth = 170, bevel = 34) {
    return memo('g' + ch + depth + '_' + bevel, () => {
      const G = GLYPHS[ch], sp = new T.ShapePath();
      const area = c => { let a = 0; for (let i = 0; i < c.length; i += 2) { const j = (i + 2) % c.length; a += c[i] * c[j + 1] - c[j] * c[i + 1]; } return a; };
      G.c.forEach(c => { sp.moveTo(c[0], c[1]); for (let i = 2; i < c.length; i += 2) sp.lineTo(c[i], c[i + 1]); sp.currentPath.autoClose = true; });
      const big = G.c.reduce((m, c) => Math.abs(area(c)) > Math.abs(m) ? area(c) : m, 0);
      const g = new T.ExtrudeGeometry(sp.toShapes(big > 0), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .5, bevelOffset: -bevel * .18, bevelSegments: 3, curveSegments: 1 });
      g.translate(-G.w / 2, -380, -depth / 2); g.scale(.001, .001, .001);
      g.userData.w = G.w / 1000;
      return g;
    });
  }

  // ---- 捏合：把很多零件合併成一個模型
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _v = new T.Vector3(), _n = new T.Matrix3(), _c = new T.Color();
  class Lump {
    constructor(o = {}) { this.o = Object.assign({ wob: .018, ao: 1, base: 0 }, o); this.a = { p: [], n: [], c: [], m: [], i: [], k: 0 }; this.g = { p: [], n: [], c: [], m: [], i: [], k: 0 }; this.st = []; this.rn = 5; }
    push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s)); if (this.top) m.premultiply(this.top); this.st.push(this.top = m); return this; }
    pop() { this.st.pop(); this.top = this.st[this.st.length - 1]; return this; }
    /* add(形狀, 顏色, x,y,z, {r:[rx,ry,rz], s:數字或[x,y,z], glow, wob, ao, c2:頂端漸層色}) */
    add(geo, color, x = 0, y = 0, z = 0, o = {}) {
      const r = o.r || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
      _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(...r)), _s.set(...s)); if (this.top) _m.premultiply(this.top);
      _n.getNormalMatrix(_m); const flip = _m.determinant() < 0;
      const B = o.glow ? this.g : this.a, P = geo.attributes.position, N = geo.attributes.normal, w = o.wob ?? this.o.wob, ao = (o.ao ?? this.o.ao) * (o.glow ? 0 : 1);
      _c.set(color); const cr = _c.r, cg = _c.g, cb = _c.b; let c2, gr = o.mt ?? 0, tint = 1; const SH = geo.attributes.color, gl = o.gl ?? 0;
      if (!o.glow && o.mt === undefined && WOOD.has(typeof color === 'number' ? color : -1)) { geo.boundingBox || geo.computeBoundingBox(); const bb = geo.boundingBox, d = [(bb.max.x - bb.min.x) * Math.abs(s[0]), (bb.max.y - bb.min.y) * Math.abs(s[1]), (bb.max.z - bb.min.z) * Math.abs(s[2])], ax = d.indexOf(Math.max(...d)) * 4, e = _m.elements, q = [0, 1, 2].map(j => Math.abs(e[ax + j])); gr = q.indexOf(Math.max(...q)) + 1; this.rn = (this.rn * 16807) % 2147483647; tint = .9 + .2 * this.rn / 2147483647; }
      if (o.c2) { c2 = new T.Color(o.c2); geo.computeBoundingBox(); }
      for (let i = 0; i < P.count; i++) {
        _v.fromBufferAttribute(P, i); const q = o.cf && new T.Color(o.cf(_v.x, _v.y, _v.z)); const ly = c2 ? (_v.y - geo.boundingBox.min.y) / (geo.boundingBox.max.y - geo.boundingBox.min.y) : 0;
        _v.applyMatrix4(_m);
        const X = _v.x, Y = _v.y, Z = _v.z;
        if (w) { _v.x += w * Math.sin(Y * 3.1 + Z * 2.3 + 1); _v.y += w * .6 * Math.sin(X * 2.7 + Z * 3.3); _v.z += w * Math.sin(X * 2.9 + Y * 2.1 + 2); }
        B.p.push(_v.x, _v.y, _v.z);
        _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize(); B.n.push(_v.x, _v.y, _v.z);
        let k = tint; B.m.push(gr, gl); if (SH) k *= SH.getX(i);
        if (ao) { const t = Math.max(0, Math.min(1, (Y - this.o.base) / .9)); k *= 1 - ao * (.2 * (1 - t) * (1 - t) + .14 * Math.max(0, -_v.y)); }
        if (q) B.c.push(q.r * k, q.g * k, q.b * k);
        else if (c2) B.c.push((cr + (c2.r - cr) * ly) * k, (cg + (c2.g - cg) * ly) * k, (cb + (c2.b - cb) * ly) * k);
        else B.c.push(cr * k, cg * k, cb * k);
      }
      const I = geo.index, n = I ? I.count : P.count, at = j => B.k + (I ? I.getX(j) : j);
      for (let j = 0; j < n; j += 3) flip ? B.i.push(at(j), at(j + 2), at(j + 1)) : B.i.push(at(j), at(j + 1), at(j + 2));
      B.k += P.count;
      return this;
    }
    mesh(material = mat, shadow = true) {
      const G = new T.Group();
      for (const [B, m] of [[this.a, material], [this.g, glow]]) if (B.k) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(B.c, 3)); if (m !== glow) g.setAttribute('mt', new T.Float32BufferAttribute(B.m, 2)); g.setIndex(B.i);
        const M = new T.Mesh(g, m); M.castShadow = shadow && m !== glow; M.receiveShadow = m !== glow; G.add(M);
      }
      this.a = this.g = null;
      return G;
    }
  }

  return { T, tex, patch, mat, matFine, matBig, matInst, matLeaf, leaf, fir, glow, clayMats, box, ball, cyl, lathe, torus, strip, slab, sheet, bend, taper, rock, weld, roof, roofY, glyph, Lump };
})();
