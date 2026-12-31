// A small readout for faults that only show up on one device. Loaded by ?check.
export function report({ THREE, renderer, scene, camera, composer, at }) {
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;left:8px;right:8px;top:70px;z-index:9;margin:0;padding:10px;font:12px/1.4 monospace;color:#fff;background:rgba(0,0,0,.75);white-space:pre-wrap;pointer-events:none';
    document.body.append(box);
    const gl = renderer.getContext();
    const errors = [];
    window.addEventListener('error', (e) => errors.push(e.message));
    renderer.domElement.addEventListener('webglcontextlost', () => errors.push('graphics lost'));
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const [w, h] = [96, 200];
    const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    const pixels = new Uint16Array(w * h * 4);

    function look() {
        const glError = gl.getError();
        renderer.setRenderTarget(target);
        renderer.render(scene, camera);
        renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
        renderer.setRenderTarget(null);
        let broken = 0;
        let dark = 0;
        for (let i = 0; i < pixels.length; i += 4) {
            if ([0, 1, 2].some((j) => (pixels[i + j] & 0x7c00) === 0x7c00)) broken++;
            else if (!pixels[i] && !pixels[i + 1] && !pixels[i + 2]) dark++;
        }
        box.textContent = [
            `position ${at().toFixed(3)}`,
            `bad pixels ${broken}, empty pixels ${dark} of ${w * h}`,
            `graphics error ${glError}, then ${gl.getError()}`,
            `screen ${innerWidth}x${innerHeight} at ${devicePixelRatio}, drawn ${composer.readBuffer.width}x${composer.readBuffer.height}, smoothing ${composer.readBuffer.samples}`,
            `shapes ${renderer.info.memory.geometries}, pictures ${renderer.info.memory.textures}`,
            info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '',
            navigator.userAgent,
            ...errors.slice(-4)
        ].join('\n');
    }
    setInterval(look, 1500);
}
