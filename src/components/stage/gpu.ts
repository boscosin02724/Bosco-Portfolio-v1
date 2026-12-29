/// <reference types="vite/client" />
import camera from "./camera.glsl?raw";

export type Surface = ReturnType<typeof createSurface>;
export type Shader = ReturnType<Surface["program"]>;

export function createSurface(gl: WebGL2RenderingContext) {
  const release: (() => void)[] = [];
  function program(vertex: string, fragment: string, common = "") {
    const handle = gl.createProgram()!;
    release.push(() => gl.deleteProgram(handle));
    const prefix = "#version 300 es\nprecision highp float;\nprecision highp int;\n" + camera + "\n" + common + "\n";
    function attach(type: number, source: string) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, prefix + source);
      gl.compileShader(shader);
      gl.attachShader(handle, shader);
      gl.deleteShader(shader);
      return shader;
    }
    const vert = attach(gl.VERTEX_SHADER, vertex);
    const frag = attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(handle);
    const locations = new Map<string, WebGLUniformLocation | null>();
    function uniform(name: string) {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(handle, name));
      return locations.get(name)!;
    }
    return {
      check() {
        if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
          throw new Error([gl.getShaderInfoLog(vert), gl.getShaderInfoLog(frag), gl.getProgramInfoLog(handle)].join("\n"));
        }
      },
      use() { gl.useProgram(handle); },
      set(name: string, x: number) { gl.uniform1f(uniform(name), x); },
      int(name: string, x: number) { gl.uniform1i(uniform(name), x); },
      pair(name: string, x: number, y: number) { gl.uniform2f(uniform(name), x, y); },
      rect(name: string, x: number, y: number, w: number, h: number) { gl.uniform4f(uniform(name), x, y, w, h); },
      vec3(name: string, color: number[]) { gl.uniform3fv(uniform(name), color); },
      sample(name: string, unit: number, texture: WebGLTexture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(uniform(name), unit);
      }
    };
  }

  function texture() {
    const id = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return id;
  }

  // Multisample only the primary draw target. Choose a shared sample count
  // for colour and depth, retaining the single-sample path for low-end GPUs.
  const counts = (type: number) => Array.from(
    gl.getInternalformatParameter(gl.RENDERBUFFER, type, gl.SAMPLES) as Int32Array
  );
  const depthSamples = counts(gl.DEPTH_COMPONENT16);
  const samples = counts(gl.RGBA8).filter(n => n>1 && n<=4 && depthSamples.includes(n)).sort()[0] ?? 0;

  function target(depth = false, antialias = false) {
    const id = gl.createFramebuffer()!;
    const color = texture();
    const z = depth ? gl.createRenderbuffer() : null;
    const render = antialias && samples ? gl.createFramebuffer()! : id;
    const msaa = render !== id ? gl.createRenderbuffer()! : null;
    if (msaa) release.push(() => { gl.deleteFramebuffer(render); gl.deleteRenderbuffer(msaa); });
    let width = 0, height = 0;
    release.push(() => { gl.deleteFramebuffer(id); gl.deleteTexture(color); gl.deleteRenderbuffer(z); });
    return {
      color,
      resize(w: number, h: number) {
        if (width === w && height === h) return;
        width = w;
        height = h;
        gl.bindFramebuffer(gl.FRAMEBUFFER, id);
        gl.bindTexture(gl.TEXTURE_2D, color);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
        if (msaa) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, render);
          gl.bindRenderbuffer(gl.RENDERBUFFER, msaa);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msaa);
        }
        if (z) {
          gl.bindRenderbuffer(gl.RENDERBUFFER, z);
          if (msaa) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT16, w, h);
          else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
        }
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Unable to create render target");
      },
      resolve() {
        if (!msaa) return;
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, render);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, id);
        gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      },
      bind() {
        gl.bindFramebuffer(gl.FRAMEBUFFER, render);
        gl.viewport(0, 0, width, height);
      }
    };
  }
  return { gl, program, texture, target, dispose: () => release.forEach(f => f()) };
}
