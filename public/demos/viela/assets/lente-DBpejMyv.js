import{$ as e,Ct as t,N as n,Tt as r,U as i,bt as a,d as o,dt as s,ft as c,n as l,nt as u}from"./three.module-D5Ef3wDy.js";import{n as d}from"./index-bubA39m2.js";var f=`
  precision highp float;
  uniform sampler2D tA;
  uniform sampler2D tB;
  uniform vec2 uTela;    // tamanho do canvas, em px do aparelho
  uniform vec4 uCaixaA;  // onde a foto A cai no canvas (x, y, largura, altura), como object-fit: cover
  uniform vec4 uCaixaB;
  uniform vec2 uCentro;  // centro da lente, a partir do canto de cima à esquerda
  uniform float uRaio;
  uniform float uG;      // crescimento: raio / raio que cobre a tela (0 a 1)
  uniform float uPx;     // px do aparelho por px de CSS

  // paleta de câmera térmica: do frio ao quente, com o verde e o branco no topo
  vec3 termica(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c = mix(vec3(0.02, 0.02, 0.2), vec3(0.42, 0.0, 0.78), smoothstep(0.0, 0.18, t));
    c = mix(c, vec3(0.95, 0.05, 0.22), smoothstep(0.15, 0.36, t));
    c = mix(c, vec3(1.0, 0.45, 0.0), smoothstep(0.34, 0.52, t));
    c = mix(c, vec3(1.0, 0.92, 0.1), smoothstep(0.5, 0.68, t));
    c = mix(c, vec3(0.2, 0.95, 0.38), smoothstep(0.66, 0.83, t));
    return mix(c, vec3(0.98, 1.0, 0.95), smoothstep(0.84, 1.0, t));
  }
  vec2 uvDe(vec4 caixa, vec2 p) { return clamp((p - caixa.xy) / caixa.zw, 0.0, 1.0); }
  // uma leitura por canal, afastadas ao longo do raio da lente
  vec3 ler(sampler2D t, vec4 caixa, vec2 p, vec2 dir, float ca) {
    return vec3(
      texture2D(t, uvDe(caixa, p + dir * ca)).r,
      texture2D(t, uvDe(caixa, p)).g,
      texture2D(t, uvDe(caixa, p - dir * ca)).b
    );
  }

  void main() {
    vec2 p = vec2(gl_FragCoord.x, uTela.y - gl_FragCoord.y);
    float r = uRaio;
    if (r < 0.5) { gl_FragColor = vec4(texture2D(tA, uvDe(uCaixaA, p)).rgb, 1.0); return; }
    if (uG >= 1.0) { gl_FragColor = vec4(texture2D(tB, uvDe(uCaixaB, p)).rgb, 1.0); return; }

    vec2 v = p - uCentro;
    float d = length(v);
    vec2 dir = d > 0.0001 ? v / d : vec2(0.0);
    float s = min(d / r, 1.0);
    float calma = 1.0 - smoothstep(0.5, 1.0, uG);  // 1 com a lente pequena, 0 quando ela já é a tela
    float perto = exp(-pow((d - r) / max(0.045 * r, 5.0 * uPx), 2.0)); // 1 em cima da borda

    // fora: a foto A, puxada para dentro numa faixa estreita em volta da borda
    float e = 0.07 * r + 8.0 * uPx;
    float k = 1.0 - smoothstep(r, r + e, d);
    vec2 pf = p - dir * e * 0.9 * k * k * (0.35 + 0.65 * calma);
    vec3 fora = ler(tA, uCaixaA, pf, dir, (2.0 + 10.0 * calma) * uPx * perto);

    // dentro: a foto B pela bola de vidro (ampliada no meio, apertada na borda)
    float amp = 0.34 * calma + 0.05 * (1.0 - uG);
    float f = s * (1.0 - amp * (1.0 - s * s)) + 0.16 * calma * pow(s, 7.0);
    vec2 pd = uCentro + dir * r * f;
    float ca = ((2.0 + 12.0 * calma) * perto + 7.0 * calma * s * s * s) * uPx;
    vec3 dentro = ler(tB, uCaixaB, pd, dir, ca);

    // faixa térmica: larga no começo, mais cheia de um lado (que gira enquanto a lente cresce), e some no fim
    float larg = r * mix(0.92, 0.1, smoothstep(0.0, 0.6, uG));
    float tw = smoothstep(r - larg, r, d);
    float ang = atan(v.y, v.x);
    float lado = 0.62 + 0.38 * cos(ang + 0.5 - uG * 2.6);
    float forca = pow(tw, 1.4) * lado * (1.0 - smoothstep(0.62, 0.98, uG));
    float t = dot(dentro, vec3(0.299, 0.587, 0.114)) * 0.7 + 0.24 * tw + 0.06 * sin(ang * 3.0 + uG * 9.0);
    vec3 th = termica(t);
    th *= 0.82 + 0.18 * smoothstep(0.0, 0.07, abs(fract(t * 7.0) - 0.5)); // curvas de nível
    dentro = mix(dentro, th, clamp(forca * 1.15, 0.0, 1.0));

    // a borda: corte de 2 px e um fio de luz
    vec3 cor = mix(dentro, fora, smoothstep(r - uPx, r + uPx, d));
    cor += vec3(1.0, 0.96, 0.9) * exp(-pow((d - r) / (1.6 * uPx), 2.0)) * (0.18 + 0.3 * calma);
    gl_FragColor = vec4(cor, 1.0);
  }`,p=`void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,m=async e=>{if(typeof createImageBitmap!=`function`)return e;try{let t=await(await fetch(e.currentSrc||e.src)).blob();return await createImageBitmap(t,{premultiplyAlpha:`none`,colorSpaceConversion:`none`})}catch{return createImageBitmap(e).catch(()=>e)}};function h(e,t,n,r,[i,a]){let o=t,s=t/r;s<n&&(s=n,o=n*r),e.set((t-o)*i,(n-s)*a,o,s)}function g({canvas:g,celular:_=!1,aoPerder:v}){let y;try{y=new l({canvas:g,antialias:!1,alpha:!1,depth:!1,stencil:!1,powerPreference:`high-performance`})}catch{return null}let b={tA:{value:null},tB:{value:null},uTela:{value:new t(1,1)},uCaixaA:{value:new r(0,0,1,1)},uCaixaB:{value:new r(0,0,1,1)},uCentro:{value:new t},uRaio:{value:0},uG:{value:0},uPx:{value:1}},x=new c({uniforms:b,vertexShader:p,fragmentShader:f,depthTest:!1,depthWrite:!1}),S=new s;S.add(new i(new u(2,2),x));let C=new e(-1,1,1,-1,0,1);y.debug.checkShaderErrors=!1;let w=y.compileAsync(S,C).catch(()=>{}),T=null,E=0,D=0,O=1,k=!0,A=0,j=e=>{let t=new a(e);return t.flipY=!1,t.wrapS=t.wrapT=o,t.minFilter=t.magFilter=n,t.generateMipmaps=!1,t.needsUpdate=!0,y.initTexture(t),e.close&&setTimeout(()=>e.close(),500),t},M=()=>{T&&(h(b.uCaixaA.value,E*O,D*O,T[0].aspecto,T[0].foco),h(b.uCaixaB.value,E*O,D*O,T[1].aspecto,T[1].foco))},N=e=>{e.preventDefault(),k=!1,v?.()};return g.addEventListener(`webglcontextlost`,N),{async carregar(e,{prazo:t=1500}={}){let n=++A,r=await Promise.all(e.map(e=>m(e.img)));if(!k||n!==A)return r.forEach(e=>e.close?.()),!1;await w;let i=[];for(let e of r){let a=await d(()=>k&&n===A?j(e):null,{prazo:t});if(!a)return r.forEach(e=>e.close?.()),i.forEach(e=>e.dispose()),!1;i.push(a)}return b.tA.value?.dispose(),b.tB.value?.dispose(),[b.tA.value,b.tB.value]=i,T=e.map(e=>({aspecto:e.img.naturalWidth/e.img.naturalHeight,foco:e.foco})),M(),!0},dimensionar(e,t){E=e,D=t,O=Math.min(window.devicePixelRatio||1,(typeof _==`function`?_():_)?1.5:2),y.setPixelRatio(O),y.setSize(e,t,!1),b.uTela.value.set(e*O,t*O),b.uPx.value=O,M()},desenhar({x:e,y:t,raio:n,g:r}){k&&T&&(b.uCentro.value.set(e*O,t*O),b.uRaio.value=n*O,b.uG.value=r,y.render(S,C))},destruir(){k=!1,g.removeEventListener(`webglcontextlost`,N),b.tA.value?.dispose(),b.tB.value?.dispose(),x.dispose(),y.dispose()}}}export{g as criarLente};