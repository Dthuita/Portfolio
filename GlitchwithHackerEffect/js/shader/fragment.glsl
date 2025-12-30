precision mediump float;

varying vec2 vUv;
uniform sampler2D tDiffuse;
uniform float glitchIntensity;

const vec3 synth[5] = vec3[5](
    vec3(0.549, 0.114, 1.0),
    vec3(0.949, 0.137, 1.0),
    vec3(1.0,   0.161, 0.463),
    vec3(1.0,   0.565, 0.122),
    vec3(1.0,   0.827, 0.094)
);
void main(){
    vec2 uv = vUv;
    vec4 baseState = texture2D(tDiffuse, uv);

    if (glitchIntensity > 0.0) {
        float segment = floor(uv.y * 30.0); 
        float randomValue = fract(sin(segment * 12345.6789 + glitchIntensity) * 43758.5453); 
        vec2 offset = vec2(randomValue * 0.08, 0.0) * glitchIntensity;

        vec4 rightGlitch = texture2D(tDiffuse, uv + offset);
        vec4 leftGlitch = texture2D(tDiffuse, uv - offset);
        vec4 centerGlitch = texture2D(tDiffuse, uv);

        if (mod(segment, 3.0) == 0.0) {
            gl_FragColor = rightGlitch;
        } else if (mod(segment, 3.0) == 1.0) {
            gl_FragColor = leftGlitch;
        } else {
            gl_FragColor = centerGlitch;
        }
    } else {
        gl_FragColor = baseState; // * vec4(synth[int(mod(glitchIntensity, 5.0))], 1.0); 
    }
}