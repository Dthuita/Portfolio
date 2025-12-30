// import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import * as THREE from 'three/webgpu';


export default class Sketch{
    constructor(options){
        //container setup to connect to html
        this.container = options.dom;
        this.width = this.container.offsetWidth;
        this.height = this.container.offsetHeight;

        //setup camera
        this.cameraSetup();

        this.renderer = new THREE.WebGPURenderer({ antialias: false });

        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(this.width, this.height);
        this.renderer.setClearColor(0x000000, 1); //sets background color of scene
        this.container.appendChild(this.renderer.domElement);

        this.addObjects();
        this.addLights();
        this.setupResize();
        this.orbitContrlsSetup();
        this.animate();
        this.resize();
        
    }
    cameraSetup(){
        //create camera
        this.camera = new THREE.PerspectiveCamera(
            75, window.innerWidth/window.innerHeight, 0.1, 1000
        );
        this.camera.position.set(0,0,2);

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
    addObjects(){
        //create obj attributes
        this.material = new THREE.MeshBasicMaterial({
            wireframe: true
        });
        this.material.colorNode = 0x444444;
        this.geometry = new THREE.PlaneGeometry(1,1,1,1);
        
        //create obj w/ attr
        this.plane =  new THREE.Mesh(this.geometry, this.material);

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
        lights[1].position.set(0.5, 0, 0.866);

        //add lights to scene
        lights.forEach(l => this.scene.add(l));
    }

    async animate(){
        await this.renderer.init()

        this.time += 0.05; 
        
        requestAnimationFrame(this.animate.bind(this))
        console.log('scene: ', this.scene);
        this.renderer.render(this.scene, this.camera);
    }
}

const sk = new Sketch({
    dom: document.getElementById('container')
});
