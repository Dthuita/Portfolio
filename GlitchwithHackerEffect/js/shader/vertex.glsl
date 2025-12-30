precision mediump float;

//Note: don't forget semicolon at end of lines in GLSL
varying vec2 vUv; //send vertex var to fragment

void main(){
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}