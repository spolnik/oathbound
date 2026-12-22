import * as T from "three";

// A low bank of windblown mist wraps the edge of the clearing. A pair of
// offset noise layers drifts independently while the camera follows the party.
export function fieldWeather(scene: T.Scene, place: string, edge: number) {
  const seconds = { value: 0 };
  const cold = place === "keep" || place === "ice",
    petals = place === "lethwyn",
    leaves = place === "wood" || place === "road" || place === "eternal",
    spirits = place === "crypt",
    fire = !cold && !petals && !leaves && !spirits;
  const geometry = new T.PlaneGeometry(34, 34);
  const fog = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      name: "cave-mist",
      uniforms: {
        seconds,
        glow: { value: new T.Color(edge).lerp(new T.Color(0xacc5cf), 0.23) },
        strength: {
          value: spirits ? 0.34 : cold ? 0.29 : leaves ? 0.125 : 0.16,
        },
      },
      vertexShader: `varying vec2 world;
      void main(){
       world=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
    varying vec2 world;
    uniform vec3 glow;
    uniform float seconds,strength;
    float rand(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.11369,.13787));
      v+=dot(v,v.yzx+19.19);
      return fract((v.x+v.y)*v.z);
    }
    float layer(vec2 p){
      vec2 k=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(rand(k),rand(k+vec2(1,0)),u.x),mix(rand(k+vec2(0,1)),rand(k+1.),u.x),u.y);
    }
    void main(){
      float r=length(world*vec2(.79,1.14));
      float side=smoothstep(2.15,5.94,r)*(1.-smoothstep(8.,12.,r));
      if(side<.001)discard;
      vec2 p=world*vec2(.66,1.48)-seconds*vec2(.18,.034);
      float a=layer(p+layer(p*.58+seconds*.055)*1.6);
      float bank=.59*a+.25*layer(p*2.15-a+seconds*.19)+.16*layer(p*5.2);
      gl_FragColor=vec4(glow,side*strength*smoothstep(.22,.85,bank));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  fog.rotation.x = -Math.PI / 2;
  fog.position.y = 0.36;
  scene.add(fog);

  // Windblown petals tumble. Ice crystals fall. Cinders lift in the plume.
  // Stable ids make redraws deterministic and avoid CPU per-particle updates.
  const count = cold ? 640 : spirits ? 88 : fire ? 315 : 125;
  const stream = new T.BufferGeometry();
  stream.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * count }, (_, i) => (i % 3 === 0 ? i / 3 : 0)),
      3,
    ),
  );
  const motes = new T.Points(
    stream,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: leaves || petals ? T.NormalBlending : T.AdditiveBlending,
      name: "cave-motes",
      uniforms: {
        seconds,
        tint: {
          value: new T.Color(
            petals ? 0xffb5c9 : leaves ? 0xefaa50 : cold ? 0xe9fbff : edge,
          ),
        },
        speed: { value: cold ? 0.24 : fire ? 0.32 : spirits ? 0.08 : 0.14 },
        radius: {
          value: cold ? 3.9 : petals || leaves ? 6.6 : spirits ? 7.4 : 3.8,
        },
        lift: { value: fire || spirits ? 1 : 0 },
        wind: { value: place === "keep" ? 5.6 : fire ? 1.2 : 2.6 },
        leaf: { value: leaves || petals ? 1 : 0 },
      },
      vertexShader: `
    uniform float seconds,wind,speed,lift,radius;
    varying float alpha,phase;
    float rand(float x){return fract(sin(x*34.743)*12132.356);}
    void main(){
      float id=position.x;
      float t=fract(rand(id)+speed*seconds*(.49+.72*rand(id+57.1)));
      phase=seconds*3.1+id*15.;
      float y=mix(1.-t,t,lift)*6.;
      float x=(rand(id+3.)-.5)*18.+wind*(t-.5)+.28*sin(id+5.*t);
      float z=(rand(id+11.)-.5)*15.+.53*sin(id+6.*t);
      float edge=smoothstep(1.7,6.,length(vec2(x*.74,z)));
      alpha=(.24+.64*edge)*sin(t*3.14159)*(.78+.22*sin(phase));
      gl_PointSize=radius*(.37+.82*rand(id+29.33));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
    }`,
      fragmentShader: `
    uniform float leaf;
    uniform vec3 tint;
    varying float alpha,phase;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      if(leaf>.5){
        float s=sin(phase),c=cos(phase);
        p=mat2(c,s,-s,c)*p;
        p.x*=1.24+abs(s)*1.82;
      }
      float f=1.-smoothstep(.26,1.,length(p));
      gl_FragColor=vec4(tint,alpha*f);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);
  return (time: number) => {
    seconds.value = time;
  };
}
