// import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import * as THREE from 'three/webgpu';
import fragMaterial from './fragMaterial';

const range = (min, max) => (Math.random() * (max - min) + min) 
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

        this.anotherScene(); //must come before addObject for renderTarget to be init
        this.addObjects();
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
        this.camera.position.set(0,0,7);

        //create scene
        this.scene = new THREE.Scene();
    }
    orbitContrlsSetup(){
        this.controls = new OrbitControls(this.camera2, this.renderer.domElement);
        this.time = 0;
    }    
    anotherScene(){
        //create camera
        this.camera2 = new THREE.PerspectiveCamera(
            70, window.innerWidth/window.innerHeight, 0.1, 1000
        );
        this.camera2.position.set(0,0,8);
        this.camera2.lookAt(0,0,0);

        //webgpu render
        this.renderTarget = new THREE.RenderTarget(this.width, this.height);

        //create scene
        this.scene2 = new THREE.Scene();

        //add helper
        // this.scene2.add(new THREE.AxesHelper(5));

        //create boxes
        let num = 50;
        this.cubes = [];
        for(let i=0; i < num; i++){
            let size = range(.4, .9);
            let box = new THREE.Mesh(
                new THREE.BoxGeometry(size, size, size), 
                new THREE.MeshPhysicalMaterial(),
            )
            box.position.set(range(-5, 5), range(-5, 5), range(-5, 5));
            box.rotation.set(range(0, Math.PI), range(0, Math.PI), range(0, Math.PI));

            this.cubes.push(box);
            this.scene2.add(box);
        }
        this.addLights(this.scene2);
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
    createAscii(){
        const dict = ".-':_,^=;><+!rc*/z?sLTv)J7(|Fi{C}fI31tlu[neoZ5Yxjya]2ESwqkP6h9d4VpOGbUAKXHm8RD#$Bg0MNWQ%&@▒▓█"
        // const dict = " .-':_,^=;><+!rc*/z?=+%O#@░▒▓█";
        console.log(dict.length);
        this.dict_len = dict.length;

        //create canvas for texture generated at runtime
        const ctx = document.createElement('canvas').getContext('2d');

        //test to see if canvas is visible
        // document.body.appendChild(ctx.canvas);
        // ctx.canvas.style.position = 'absolute';
        // ctx.canvas.style.top = '100px';

        ctx.canvas.setAttribute('id', 'meniyo');
        ctx.canvas.width = this.dict_len*64;
        ctx.canvas.height = 64;

        //background
        ctx.fillStyle = 'rgba(20, 5, 5, 0)';
        ctx.fillRect(0,0, ctx.canvas.width, ctx.canvas.height);

        //ascii chars
        ctx.fillStyle = '#fff';
        ctx.font = "bold 40px Menlo";
        ctx.textAlign = 'center';
        for(let i=0; i < this.dict_len; i++){
            
            //bloom effect (brighter pixels have blur)
            if(i > this.dict_len/2){
                for(let j=0; j < 2; j++){
                    ctx.filter = `blur(${j*2}px)`;
                    ctx.fillText(dict[i], (i * 64)+ 32, 45); //width based on font
                }
            }
            ctx.filter = 'none';
            ctx.fillText(dict[i], (i * 64)+ 32, 45); //width based on font
        }


        const ascii_texture = new THREE.CanvasTexture(ctx.canvas);
        ascii_texture.needsUpdate = true;
        return ascii_texture;
    }
    addObjects(){
        //vars
        let cols = 50, rows = 50, size = 0.1; // more cols & rows = higher resolution & bigger image

        //create obj attributes
        this.material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            wireframe: true
        });
        this.material = fragMaterial(
            this.createAscii(),
            this.dict_len,
            this.renderTarget.texture,
        );
        this.geometry = new THREE.PlaneGeometry(size,size,1,1);
        
        //create obj w/ attr
        this.planeGrid =  new THREE.InstancedMesh(this.geometry, this.material, cols*rows);

        //set positions of each node/plane & get uv position
        let uv = new Float32Array(cols*rows*2);
        let random = new Float32Array(cols*rows);
        this.positions = new Float32Array(cols*rows*3);

        for(let i=0; i < cols; i++){
            for(let j=0; j < rows; j++){
                let index = i * cols + j;

                //uv positions 
                uv[index*2] = i / (rows-1);
                uv[index*2 + 1] = j / (cols-1);

                //randoms
                random[index] = Math.random();

                //positions
                this.positions[index*3] = (i*size)-((cols-1)*size/2);
                this.positions[index*3+1] = (j*size)-((rows-1)*size/2);
                this.positions[index*3+2] = 0;
                

                //positions of nodes
                let m = new THREE.Matrix4();
                m.setPosition( this.positions[index*3], this.positions[index*3+1], this.positions[index*3+2])
                this.planeGrid.setMatrixAt(index, m);
            }
        }
        this.planeGrid.instanceMatrix.needsUpdate = true;

        //set attributes to send to fragMaterial
        this.geometry.setAttribute('aPixelUV', new THREE.InstancedBufferAttribute(uv, 2));
        this.geometry.setAttribute('aPosition', new THREE.InstancedBufferAttribute(this.positions, 3))
        this.geometry.setAttribute('aRand', new THREE.InstancedBufferAttribute(random, 1));

        //add obj to scene
        this.scene.add(this.planeGrid);
    }    
    addLights(scene){
        //create lights
        const lights = [
            new THREE.AmbientLight(0xffffff, .5),
            new THREE.DirectionalLight(0xffffff, 1.5)
        ]

        //mod positions
        lights[1].position.set(0.5, 0, 0.866);
        lights[1].castShadow = true;


        //add lights to scene
        lights.forEach(l => scene.add(l));
    }

    async animate(){
        await this.renderer.init()

        this.time += 0.005; 

        //rotations of cubes
        this.cubes.forEach((c,i)=> {
            c.rotation.x = Math.sin(this.time*c.position.x);
            c.rotation.y = Math.sin(this.time*c.position.y);
            c.rotation.z = Math.sin(this.time*c.position.z);
            c.position.y = Math.sin(this.time+i)*3;
        })

        //cubes falling
        // this.cubes.forEach(c => {
        //     c.position.z = Math.sin(this.time*c.position.z*0.04)+3;
        // })
        
        requestAnimationFrame(this.animate.bind(this))
        this.renderer.setRenderTarget(this.renderTarget);
        this.renderer.render(this.scene2, this.camera2);
        this.renderer.setRenderTarget(null);
        this.renderer.render(this.scene, this.camera); //may need renderAsync soon -> NVM deprecated
    }
}

const sk = new Sketch({
    dom: document.getElementById('container')
});
