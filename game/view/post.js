// game/view/post.js - 仕上げ：明るい所のにじみ（ブルーム）、ピントのぼけ（ミニチュア写真の見え方）、色の調整
//   RCレースは、物までの距離を測って、ピントの合う範囲から手前・奥へ離れた物ほど大きくぼかす（画面の場所では決めない）。
//   だから、同じ高さに写っていても、背の高い物の頭と地面でぼけ方がちがう。バトルモード（pixel）は、画面の上下をぼかす
(function (G) {
  G.makePost = function (R, look) {      // look="pixel" … ドット絵の色をそのまま残す仕上げ（バトルモード）
    const T = THREE, opt = { type: T.HalfFloatType, depthBuffer: false }, cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scn = new T.Scene();
    const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), a = new T.WebGLRenderTarget(4, 4, opt), b = new T.WebGLRenderTarget(4, 4, opt), c = new T.WebGLRenderTarget(4, 4, opt), d = new T.WebGLRenderTarget(4, 4, opt);
    const px = look === "pixel", e1 = px ? null : new T.WebGLRenderTarget(4, 4, opt), e2 = px ? null : new T.WebGLRenderTarget(4, 4, opt); if (!px) { main.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); }
    const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
    const mk = (fs, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: "varying vec2 v; uniform sampler2D t;" + fs, uniforms: Object.assign({ t: { value: null } }, u), depthTest: false, depthWrite: false });
    const copy = mk("uniform float k; void main(){ vec3 c = min(texture2D(t, v).rgb, vec3(12.)); if (k > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(k, k + .9, l); } gl_FragColor = vec4(c, 1.); }", { k: { value: 0 } });
    const blur = mk("uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .1964; c += (texture2D(t, v + d * 1.41).rgb + texture2D(t, v - d * 1.41).rgb) * .2969; c += (texture2D(t, v + d * 3.29).rgb + texture2D(t, v - d * 3.29).rgb) * .0945; c += (texture2D(t, v + d * 5.2).rgb + texture2D(t, v - d * 5.2).rgb) * .0104; gl_FragColor = vec4(c, 1.); }", { d: { value: new T.Vector2() } });
    const fin = mk(`uniform sampler2D soft, glow; uniform float tilt, focus, boost, vivid;${px ? "" : " uniform sampler2D dof; uniform float dofOn;"}${look === "pixel" ? "" : " uniform sampler2D lens; uniform float wet, asp;"}
      vec3 aces(vec3 x){ x *= .82; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){
        float m = ${px ? "smoothstep(.2, .5, abs(v.y - focus)) * tilt" : "0."}; vec2 q = v - .5;
        vec3 c = texture2D(t, v).rgb;
        if (boost > .01) { c.r = mix(c.r, texture2D(t, v - q * .012 * boost).r, .8); c.b = mix(c.b, texture2D(t, v + q * .012 * boost).b, .8); }
        ${px ? "" : "if (dofOn > .5) { vec4 b = texture2D(dof, v); c = mix(c, b.rgb, smoothstep(.06, .32, b.a)); }"}
        vec3 gl = texture2D(glow, v).rgb * ${look === "pixel" ? ".42" : ".55"}; c = mix(c, texture2D(soft, v).rgb, m) + gl;
        // レンズの水滴：粒の中では景色がさかさまに映り、ふちは暗く、上に光が入る。青は雪
        ${look === "pixel" ? "" : `if (wet > .5) { vec4 L = texture2D(lens, v); if (L.a > .01) {
          vec2 n = L.rg * 2. - 1.; n.y = -n.y; float r = length(n); vec2 u = clamp(v - n * vec2(.2 / asp, .2) * (.55 + .45 * r), .003, .997);
          vec3 w = mix(texture2D(t, u).rgb, texture2D(soft, u).rgb, .35) + texture2D(glow, u).rgb * .8; w *= 1.06 - .62 * smoothstep(.5, 1., r) * (.75 + .25 * n.y);
          w += (texture2D(soft, vec2(.5, .8)).rgb * .35 + .12) * smoothstep(.34, .1, length(n - vec2(-.3, .42)));
          vec3 s = texture2D(soft, v).rgb; vec3 sn = vec3(.86, .92, 1.) * (.42 + dot(s, vec3(.33)) * .7) * (1.1 - .5 * r * r + .12 * n.y);
          c = mix(c, mix(w, sn, L.b), L.a); } }`}
        ${look === "pixel" ? "c = c / (1. + max(c - .8, 0.) * .55); c = clamp(c, 0., 1.);" : "c = aces(c);"} float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, ${look === "pixel" ? "1.14" : "vivid"});
        c = mix(c * vec3(.97, .99, 1.05) + .012, c * vec3(1.02, 1.005, .97), smoothstep(.1, .8, l));
        c *= 1. - dot(q, q) * .55;
        gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.);
      }`, { soft: { value: null }, glow: { value: null }, dof: { value: null }, dofOn: { value: 0 }, vivid: { value: 1.02 }, tilt: { value: 0.6 }, focus: { value: 0.46 }, boost: { value: 0 }, lens: { value: null }, wet: { value: 0 }, asp: { value: 1.78 } });
    // ぼけの大きさ：a に入れる。＋は奥、−は手前。range＝ピントの合う距離（近い方・遠い方）、full＝そこから何離れたら最大か
    const coc = px ? null : mk(`uniform sampler2D dep; uniform vec2 nf, range, d; uniform float full;
      float z(vec2 p){ return nf.x * nf.y / (nf.y - texture2D(dep, p).r * (nf.y - nf.x)); }
      float k(vec2 p){ float q = z(p); return clamp((q > range.y ? q - range.y : q < range.x ? q - range.x : 0.) / full, -1., 1.); }
      void main(){ vec2 o = d * .5; vec4 s = vec4(0.); float a = 0.; for (int i = 0; i < 4; i++) { vec2 p = v + o * vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.); float q = k(p); s.rgb += min(texture2D(t, p).rgb, vec3(9.)); if (abs(q) > abs(a)) a = q; } gl_FragColor = vec4(s.rgb * .25, a); }`, { dep: { value: null }, nf: { value: new T.Vector2() }, range: { value: new T.Vector2() }, d: { value: new T.Vector2() }, full: { value: 1 } });
    // 丸いぼけ：まわりの TAPS か所を集める。ピントの合った物の色は、ぼけへにじませない。手前のぼけは、奥の物へかぶさる。明るい点は丸く光る
    const bokeh = px ? null : mk(`uniform vec2 rad; void main(){
      vec4 c = texture2D(t, v); float m = abs(c.a), w0 = 1. , near = 0.;
      if (m < .02) { float a = 0.; for (int i = 0; i < 6; i++) { float g = float(i) * 1.0472; vec2 o = vec2(cos(g), sin(g)) * rad; a = max(a, max(-texture2D(t, v + o).a, -texture2D(t, v + o * .5).a)); } if (a < .02) { gl_FragColor = vec4(c.rgb, 0.); return; } }      // まわりに手前のぼけがなく、ピントも合っている所は、集めない
      vec3 s = c.rgb * w0; float w = w0;
      for (int i = 1; i <= TAPS; i++) { float f = sqrt(float(i) / float(TAPS)), g = float(i) * 2.39996; vec4 q = texture2D(t, v + vec2(cos(g), sin(g)) * f * rad); float z = abs(q.a); if (q.a > c.a) z = min(z, m * 1.6);
        float k = smoothstep(f - .12, f + .06, z); k *= 1. + 1.6 * smoothstep(.75, 2.2, max(q.r, max(q.g, q.b))); s += q.rgb * k; w += k; if (q.a < 0.) near += smoothstep(f - .12, f + .06, z); }
      gl_FragColor = vec4(s / w, max(m, min(1., near / float(TAPS) * 2.2))); }`, { rad: { value: new T.Vector2() } }); if (!px) bokeh.defines = { TAPS: 32 };
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), copy); quad.frustumCulled = false; scn.add(quad);
    const pass = (m, src, dst) => { quad.material = m; m.uniforms.t.value = src.texture; R.setRenderTarget(dst); R.render(scn, cam); };
    let w = 4, h = 4;
    return {
      fin, dof: { on: false, near: 1, far: 1, full: 1, r: 0.012 },      // near〜far＝ピントの合う距離、full＝最大になるまでの距離、r＝ぼけの半径（画面の高さに対して）
      taps(n) { if (!px && bokeh.defines.TAPS !== n) { bokeh.defines.TAPS = n; bokeh.needsUpdate = true; } },      // ぼけを集める点の数
      // ふちのギザギザを消す細かさ（4＝きれい 2＝軽い）
      msaa(n) { if (main.samples !== n) { main.samples = n; main.dispose(); } },
      size(W, H) { w = W; h = H; main.setSize(W, H); for (const x of px ? [a, b] : [a, b, e1, e2]) x.setSize(W >> 1, H >> 1); for (const x of [c, d]) x.setSize(W >> 2, H >> 2); },
      render(scene, camera) {
        R.setRenderTarget(main); R.render(scene, camera);
        const inf = R.info.render.triangles;
        if (px || fin.uniforms.wet.value > 0.5) { copy.uniforms.k.value = 0; pass(copy, main, a); for (const r of [1, 1.8]) { blur.uniforms.d.value.set(2 * r / w, 0); pass(blur, a, b); blur.uniforms.d.value.set(0, 2 * r / h); pass(blur, b, a); } }      // soft は、ドット絵の上下のぼけと、レンズの水滴だけが使う
        copy.uniforms.k.value = 1.05; pass(copy, main, c);
        for (const r of [1, 2.2]) { blur.uniforms.d.value.set(4 * r / w, 0); pass(blur, c, d); blur.uniforms.d.value.set(0, 4 * r / h); pass(blur, d, c); }
        if (!px) {
          const o = this.dof; fin.uniforms.dofOn.value = o.on ? 1 : 0;
          if (o.on) { const u = coc.uniforms; u.dep.value = main.depthTexture; u.nf.value.set(camera.near, camera.far); u.range.value.set(o.near, o.far); u.full.value = o.full; u.d.value.set(1 / w, 1 / h); pass(coc, main, e1); bokeh.uniforms.rad.value.set(o.r * h / w, o.r); pass(bokeh, e1, e2); fin.uniforms.dof.value = e2.texture; }
        }
        fin.uniforms.soft.value = a.texture; fin.uniforms.glow.value = c.texture; pass(fin, main, null);
        this.tris = inf;
      },
    };
  };
})(window.GAME);
