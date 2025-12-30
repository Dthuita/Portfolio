// import * as THREE from 'three';
import { OrbitControls, ThreeMFLoader } from 'three/examples/jsm/Addons.js';
import * as THREE from 'three';
import vertexShader from './shader/vertex.glsl?raw'
import fragmentShader from './shader/fragment.glsl?raw'
import image from './resource/glitch.webp';

export default class Sketch{
    constructor(options){
        //container setup to connect to html
        this.container = options.dom;
        this.width = this.container.offsetWidth;
        this.height = this.container.offsetHeight;

        //setup camera
        this.cameraSetup();

        //NOTE: image must be imported for texture loader to work otherwise path CORS issue occurs 
        // const texture = new THREE.TextureLoader().load(image); 
        this.texture = this.canvasSetup();

        this.renderer = new THREE.WebGLRenderer({ antialias: false });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(this.width, this.height);
        this.renderer.setClearColor(0x000000, 1); //sets background color of scene
        this.renderer.domElement.setAttribute('id', 'myCanvas'); //removes scroll bars
        this.container.appendChild(this.renderer.domElement);

        //debugging
        this.renderer.debug.checkShaderErrors = true;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;


        //shader uniforms
        const shaderU = {
            tDiffuse: { value: this.texture },
            glitchIntensity: { value: 0.0 },
        }
        this.shaderUniforms = shaderU;

        // console.log('shaderuniforms: ', this.shaderUniforms);

        //mouse movement setup
        this.imageContainer = this.renderer.domElement;
        this.isHovered = false;
        this.hoverDuration = 0.0;
        this.iterations = 0;
        this.hoverCounter = 0;
        this.timeAccumulator = 0;
        this.wordDelay = 5000; // milliseconds

        // this.imageContainer.addEventListener("mouseover", () => {
        //     this.isHovered = true;
        //     console.log('hovered! ');
        // });
        // this.imageContainer.addEventListener("mouseout", () => {
        //     this.isHovered = false;
        //     this.iterations = 0.0;
        //     this.shaderUniforms.glitchIntensity.value = 0.0;
        //     this.hoverCounter += 1;
        // });

        this.addObjects(this.texture);
        this.addLights();
        this.setupResize();
        this.orbitContrlsSetup();

        this.material.uniforms.tDiffuse.value = this.texture;
        this.material.uniformsNeedUpdate = true;

        //this require for time to be used in animate function
        requestAnimationFrame(this.animate.bind(this));

        this.resize();
        
    }
    canvasSetup(){
        const dict = [
            "DAVID THUITA",
            "Software Engineer",
            "Full Stack Dev",
            "Hardware Engineer",
        ]
        this.dict = dict;

        //create canvas for texture generated at runtime
        const ctx = document.createElement('canvas').getContext('2d');
        this.ctx = ctx;


        //test to see if canvas is visible
        // document.body.appendChild(ctx.canvas);
        // ctx.canvas.style.position = 'absolute';
        // ctx.canvas.style.top = '100px';
        // ctx.canvas.style.left = '100px';

        ctx.canvas.setAttribute('id', 'meniyo');
        ctx.canvas.width = dict[1].length*64; //width based on longest word!!!
        ctx.canvas.height = 64;

        //background
        // ctx.fillStyle = 'rgba(226, 32, 32, 1)';
        // ctx.fillRect(0,0, ctx.canvas.width, ctx.canvas.height);

        //ascii chars
        ctx.fillStyle = '#fff';
        ctx.font = "bold 40px serif";
        ctx.textAlign = 'center';
        for(let i=0; i < dict[0].length; i++){
            ctx.filter = 'none';
            ctx.fillText(dict[0][i], (i * 40)+ 32, 45); //width based on font
        }


        const ascii_texture = new THREE.CanvasTexture(ctx.canvas);
        // ensure shader sampling works for non-power-of-two canvas
        
        ascii_texture.minFilter = THREE.LinearFilter;
        ascii_texture.magFilter = THREE.LinearFilter;
        ascii_texture.wrapS = THREE.ClampToEdgeWrapping;
        ascii_texture.wrapT = THREE.ClampToEdgeWrapping;
        ascii_texture.generateMipmaps = false;   // ⭐ THIS IS THE FIX
        ascii_texture.colorSpace = THREE.SRGBColorSpace;
        ascii_texture.needsUpdate = true;
        
        
        return ascii_texture;
    }
     hackerEffect(iterations){
        //may cause letter computational issuse because it runs even after words are formed
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+[]{}|;:',.<>/?`~";
        console.log('idk: ', this.hoverCounter % this.dict.length);
        let original = this.dict[this.hoverCounter % this.dict.length];
        
        //stop if all letters are revealed 
        // NOTE: do before canvas resize so words dont disappear
        if(iterations > original.length) {
            this.plane.material.uniforms.glitchIntensity.value = 0.0;
            return
        };
        

        //ALLOW GLITCH EFFECT WHILE CHANGING TEXT OCCURS
        this.plane.material.uniforms.glitchIntensity.value = Math.random() * 0.5;

        //set fixed size of longest word to avoid resizing issues -> avoid glsl offset error
        this.ctx.canvas.width = this.dict[1].length*64;
        this.ctx.canvas.height = 64;
        this.ctx.fillRect(0,0, this.ctx.canvas.width, this.ctx.canvas.height);

        
        //resize plane geometry to fit new texture size 
        // NOTE: cant or shouldn't resize geometry every frame as it causes performance issues
 

        for(let i=0; i < original.length; i++){
            //ascii chars
            this.ctx.fillStyle = '#fff';
            this.ctx.font = "bold 40px Impact";
            this.ctx.textAlign = 'center';
            let holder = '';

            for(let j=0; j < original.length; j++){
                holder += letters.charAt(Math.floor(Math.random() * this.dict[0].length));
                // console.log(' iterations: ', this.iterations);
                // console.log('orginal length: ', original.length-1);
                if(j <= Math.round(this.iterations)){ 
                    this.ctx.clearRect((j * 40)+18, 15, 30, 50); //clears to background color of canvas
                    this.ctx.fillText(original[j], (j * 40)+ 32, 45); //width based on font
                } else {
                    this.ctx.clearRect((j * 40)+18, 15, 30, 50); //clears to background color of canvas
                    this.ctx.fillText(holder[j], (j * 40)+ 32, 45); //width based on font
                }
            }
        }
        
    }
    cameraSetup(){
        //create camera
        this.camera = new THREE.PerspectiveCamera(
            75, window.innerWidth/window.innerHeight, 0.1, 1000
        );
        this.camera.position.set(0, 0, 5);

        //create scene
        this.scene = new THREE.Scene();
    }
    orbitContrlsSetup(){
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.time = 0;
    }    
    setupResize(){
        window.addEventListener("resize", this.resize.bind(this));
    }
    resize(){
        this.width = this.container.offsetWidth;
        this.height = this.container.offsetHeight;
        this.renderer.setSize(this.width, this.height);
        this.camera.aspect = this.width/this.height;
        this.camera.updateProjectionMatrix();
    }
    addObjects(texture){
        //create obj attributes
        // this.material = new THREE.MeshBasicMaterial({ map: texture });
        // console.log('shaderuniforms: ', this.shaderUniforms);

        this.material = new THREE.ShaderMaterial({
            uniforms: this.shaderUniforms,
            vertexShader,
            fragmentShader,
            transparent: true, ///SUPPERRR IMPORTANT FOR CANVAS TO NOT BE FUCKIN WHITE
        })
        this.geometry = new THREE.PlaneGeometry(12,1);
        
        //create obj w/ attr
        this.plane = new THREE.Mesh(this.geometry, this.material);
        //add obj to scene
        this.scene.add(this.plane);
    }    
    addLights(){
        //create lights
        const lights = [
            new THREE.AmbientLight(0xffffff, 0.5),
            new THREE.AmbientLight(0xffffff, 0.5)
        ]

        //mod positions
        // lights[1].position.set(0.5, 0, 0.866);

        //add lights to scene
        lights.forEach(l => this.scene.add(l));
    }

    async animate(time = 0){
        requestAnimationFrame(this.animate.bind(this));

        // time comes in milliseconds; convert to seconds
        const delta = time * 0.001; 

        // accumulate time
        console.log('delta: ', delta % 10);
        this.timeAccumulator += (delta % 10); // mod so time doesn't pass too fast as animation goes on

        // when enough time has passed, advance to next word
        console.log('acc: ', this.timeAccumulator,' wordDelay: ', this.wordDelay);
        if(this.timeAccumulator >= this.wordDelay){
            this.timeAccumulator = 0.0;         // reset timer
            this.iterations = 0.0;              // reset letter reveal
            this.hoverCounter += 1;//(this.hoverCounter + 1) % this.dict.length; // next word
            console.log(this.hoverCounter)
        }

        // run hackerEffect gradually
        this.iterations += 0.1;
        this.hackerEffect(this.iterations);

        // update texture
        this.texture.needsUpdate = true;

        // render
        this.renderer.render(this.scene, this.camera);
    }

}

const sk = new Sketch({
    dom: document.getElementById('container')
});



//NOTE: 
// CAN NOT use webgpu renderer with THREE.shaderMaterial()
// must use WebGLRenderer()