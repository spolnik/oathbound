import type { MeshStandardMaterial } from "three";

// Hammer marks and flecks of tarnish stay in object space as the fragments
// turn and fly apart. Restrict the extra shader work to the close-up relic.
export function patina(m: MeshStandardMaterial) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 vMetal;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vMetal = position;",
      );
    shader.fragmentShader =
      `
      varying vec3 vMetal;
      float fleck(vec3 v) {
        v = fract(v * vec3(.1031,.11369,.13787));
        v += dot(v,v.yzx + 19.19);
        return fract((v.x+v.y)*v.z);
      }
      float grain(vec3 p) {
        vec3 q = floor(p);
        vec3 a = fract(p);
        a = a*a*(3.-2.*a);
        vec3 x = vec3(1.,0.,0.), y=x.yxz, z=x.yzx;
        return mix(
          mix(mix(fleck(q), fleck(q+x), a.x), mix(fleck(q+y),fleck(q+x+y),a.x),a.y),
          mix(mix(fleck(q+z),fleck(q+x+z),a.x),mix(fleck(q+y+z),fleck(q+x+y+z),a.x),a.y),a.z);
      }
    ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
        #include <color_fragment>
        float pits=grain(vMetal*465.);
        float wear=.48*grain(vMetal*41.)+.26*grain(vMetal*167.)+.26*pits;
        diffuseColor.rgb *= mix(vec3(.47,.37,.31), vec3(1.08,1.065,1.04),smoothstep(.12,.79,wear));
        diffuseColor.rgb *= .83+.17*smoothstep(.15,.39,pits);
      `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.27*(.55-wear),.2,.82);
      `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
        #include <normal_fragment_maps>
        normal=normalize(normal+vec3(dFdx(pits),dFdy(pits),0.)*.037);
      `,
        );
  };
}
