import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Texture, Vector2, WebGLRenderer } from "three";

// Render only the landscape through the shader. Portraits, faces and letters
// stay sharp, and a missing or lost WebGL context falls back to the painting.
export function createValley() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false,
    failIfMajorPerformanceCaveat: true });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const texture = new Texture();
  const uniforms = {
    painting: { value: texture }, time: { value: 0 }, focus: { value: new Vector2() },
    fire: { value: new Vector2() }, extent: { value: new Vector2() }, intensity: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 point;
      void main() {
        point = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform sampler2D painting;
      uniform float time, intensity;
      uniform vec2 focus, fire, extent;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.54);
      }
      void main() {
        vec2 st = point;
        // Keep the cliff tops fixed under the actors while far ridges drift.
        float depth = smoothstep(.43,.68,st.y);
        st += focus * depth * (1. - abs(2.*st - 1.));
        vec2 pos = (point - fire) * extent;
        float heat = intensity * (1. - smoothstep(.1,.56,length(pos*vec2(1.55,.73))));
        float wave = sin(pos.y*46. - time*9. + sin(pos.x*25. - time*3.));
        st.x += heat * (wave + sin(pos.y*84. - time*12.)) * .004;
        vec3 rgb = texture2D(painting,st).rgb;
        rgb += vec3(.19,.046,.002)*heat;
        // Advect tiny hot embers independently from the larger canvas sparks.
        vec2 grid = pos * 12. - vec2(.23,2.6)*time;
        vec2 cell = floor(grid);
        vec2 delta = fract(grid)-.5 + .28*sin(vec2(hash(cell)*90.,hash(cell.yx)*37.));
        float spark = 1. - smoothstep(.008,.048,length(delta*vec2(1.,.42)));
        rgb += heat * spark * vec3(1.,.77,.32);
        gl_FragColor = vec4(rgb,1.);
      }`,
  });
  const geometry = new PlaneGeometry(2, 2);
  scene.add(new Mesh(geometry, material));
  let source: HTMLImageElement | undefined;
  return {
    render(img: HTMLImageElement, time: number, pan: number, x: number, y: number,
      width: number, height: number, size: number, power: number) {
      if (context.isContextLost()) return img;
      if (source !== img) {
        source = img;
        renderer.setSize(img.width, img.height, false);
        texture.image = img;
        texture.needsUpdate = true;
      }
      uniforms.time.value = time;
      uniforms.focus.value.set(pan * 0.028, Math.sin(time * 0.15) * 0.0035);
      uniforms.fire.value.set(x / width, 1 - y / height);
      uniforms.extent.value.set(width / size, height / size);
      uniforms.intensity.value = power;
      renderer.render(scene, camera);
      return canvas;
    },
    dispose() {
      geometry.dispose();
      texture.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
