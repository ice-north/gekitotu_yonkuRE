// game/view/post.js - 仕上げ：明るい所のにじみ（ブルーム）、画面の上下のぼかし（ミニチュア写真の見え方）、色の調整
(function (G) {
  G.makePost = function (R, look) {      // look="pixel" … ドット絵の色をそのまま残す仕上げ（バトルモード）
    const T = THREE, opt = { type: T.HalfFloatType, depthBuffer: false }, cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scn = new T.Scene();
    const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), a = new T.WebGLRenderTarget(4, 4, opt), b = new T.WebGLRenderTarget(4, 4, opt), c = new T.WebGLRenderTarget(4, 4, opt), d = new T.WebGLRenderTarget(4, 4, opt);
    const V = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
    const mk = (fs, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: "varying vec2 v; uniform sampler2D t;" + fs, uniforms: Object.assign({ t: { value: null } }, u), depthTest: false, depthWrite: false });
    const copy = mk("uniform float k; void main(){ vec3 c = min(texture2D(t, v).rgb, vec3(12.)); if (k > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(k, k + .9, l); } gl_FragColor = vec4(c, 1.); }", { k: { value: 0 } });
    const blur = mk("uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * .1964; c += (texture2D(t, v + d * 1.41).rgb + texture2D(t, v - d * 1.41).rgb) * .2969; c += (texture2D(t, v + d * 3.29).rgb + texture2D(t, v - d * 3.29).rgb) * .0945; c += (texture2D(t, v + d * 5.2).rgb + texture2D(t, v - d * 5.2).rgb) * .0104; gl_FragColor = vec4(c, 1.); }", { d: { value: new T.Vector2() } });
    const fin = mk(`uniform sampler2D soft, glow; uniform float tilt, focus, boost;
      vec3 aces(vec3 x){ x *= .82; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
      void main(){
        float m = smoothstep(${look === "pixel" ? ".2, .5" : ".3, .56"}, abs(v.y - focus)) * tilt; vec2 q = v - .5;
        vec3 c = texture2D(t, v).rgb;
        if (boost > .01) { c.r = mix(c.r, texture2D(t, v - q * .012 * boost).r, .8); c.b = mix(c.b, texture2D(t, v + q * .012 * boost).b, .8); }
        c = mix(c, texture2D(soft, v).rgb, m) + texture2D(glow, v).rgb * ${look === "pixel" ? ".42" : ".55"};
        ${look === "pixel" ? "c = c / (1. + max(c - .8, 0.) * .55); c = clamp(c, 0., 1.);" : "c = aces(c);"} float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, ${look === "pixel" ? "1.14" : "1.02"});
        c = mix(c * vec3(.97, .99, 1.05) + .012, c * vec3(1.02, 1.005, .97), smoothstep(.1, .8, l));
        c *= 1. - dot(q, q) * .55;
        gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.);
      }`, { soft: { value: null }, glow: { value: null }, tilt: { value: 0.6 }, focus: { value: 0.46 }, boost: { value: 0 } });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), copy); quad.frustumCulled = false; scn.add(quad);
    const pass = (m, src, dst) => { quad.material = m; m.uniforms.t.value = src.texture; R.setRenderTarget(dst); R.render(scn, cam); };
    let w = 4, h = 4;
    return {
      fin,
      size(W, H) { w = W; h = H; main.setSize(W, H); for (const x of [a, b]) x.setSize(W >> 1, H >> 1); for (const x of [c, d]) x.setSize(W >> 2, H >> 2); },
      render(scene, camera) {
        R.setRenderTarget(main); R.render(scene, camera);
        const inf = R.info.render.triangles;
        copy.uniforms.k.value = 0; pass(copy, main, a);
        for (const r of [1, 1.8]) { blur.uniforms.d.value.set(2 * r / w, 0); pass(blur, a, b); blur.uniforms.d.value.set(0, 2 * r / h); pass(blur, b, a); }
        copy.uniforms.k.value = 1.05; pass(copy, main, c);
        for (const r of [1, 2.2]) { blur.uniforms.d.value.set(4 * r / w, 0); pass(blur, c, d); blur.uniforms.d.value.set(0, 4 * r / h); pass(blur, d, c); }
        fin.uniforms.soft.value = a.texture; fin.uniforms.glow.value = c.texture; pass(fin, main, null);
        this.tris = inf;
      },
    };
  };
})(window.GAME);
