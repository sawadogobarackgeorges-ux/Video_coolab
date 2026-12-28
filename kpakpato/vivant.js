/* Donne vie à une image de Barack sans la redessiner : de petites zones (têtes, linge, feuilles) bougent doucement.
   Points : { x, y, r, dx, dy, w, p } en pixels de l'image (centre, rayon, déplacement, vitesse, décalage). */
const FIXE = matchMedia('(prefers-reduced-motion:reduce)').matches, MAXI = 20;
function vivant(image, L, H, points) { // pose une toile juste au-dessus de l'image ; renvoie null si l'appareil ne sait pas faire (l'image reste)
  if (FIXE) return null; const c = document.createElement('canvas'); c.className = 'fond vie-image';
  const gl = c.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return null;
  const S = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; }, P = gl.createProgram();
  gl.attachShader(P, S(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}'));
  gl.attachShader(P, S(gl.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D i;uniform vec2 t;uniform vec3 z[${MAXI}];uniform vec2 d[${MAXI}];void main(){vec2 p=v*t,q=p;for(int k=0;k<${MAXI};k++){vec2 e=(p-z[k].xy)/z[k].z;q-=d[k]*exp(-dot(e,e)*1.6);}gl_FragColor=texture2D(i,q/t);}`));
  gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null; gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(P, n), uz = U('z'), ud = U('d'), Z = new Float32Array(MAXI * 3).fill(1), D = new Float32Array(MAXI * 2); let pret = false, mort = false;
  const charger = () => {
    if (mort) return; try { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image); } catch (e) { return; }
    for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    gl.uniform2f(U('t'), L, H); pret = true;
  };
  image.complete && image.naturalWidth ? charger() : image.addEventListener('load', charger, { once: true });
  c.addEventListener('webglcontextlost', () => { mort = true; c.remove(); });
  return {
    toile: c, points,
    dessiner(t) {
      if (!pret || mort) return; if (!c.isConnected) image.after(c);
      const m = Math.min(devicePixelRatio || 1, 2), l = Math.min(image.naturalWidth, Math.round(c.clientWidth * m)) || 1, h = Math.round(l * H / L); if (c.width !== l || c.height !== h) { c.width = l; c.height = h; gl.viewport(0, 0, l, h); }
      points.slice(0, MAXI).forEach((p, k) => { const s = Math.sin(t * p.w + p.p); Z.set([p.x, p.y, p.r], k * 3); D.set([p.dx * s, p.dy * (p.saut ? Math.abs(s) : s)], k * 2); });
      gl.uniform3fv(uz, Z); gl.uniform2fv(ud, D); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    finir() { mort = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
