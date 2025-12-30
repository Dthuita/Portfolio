import * as THREE from 'three/webgpu'
import {color, texture, attribute, uv, vec2, vec3, vec4, 
    pow, float, mix, step, floor, positionLocal, atan2, length, cos, sin} from 'three/tsl'
import { Wireframe } from 'three/examples/jsm/Addons.js'
import image from '../butterfly.jpg?url';
import image2 from '../dark.jpg?url'


const fragMaterial = (asciiText, ascii_length, scene) => {
    const loadedText = new THREE.TextureLoader().load(image2);
    console.log('ascii_text: ', asciiText)

    let material = new THREE.NodeMaterial({
        wireframe: true,
    })

    const synth = [
        color(0x8c1dff),
        color(0xf223ff),
        color(0xff2976),
        color(0xFF901f),
        color(0xFFd318),
    ]

    const positionMath = () => {
        let theta = atan2(attribute('aPosition').y, attribute('aPosition').x);
        let radius = pow(length(attribute('aPosition')), 0.5);
        let pos = vec3(
            radius.mul(cos(theta)),
            radius.mul(sin(theta)),
            0
        )

        return positionLocal.add(pos);
    }
    const fragment = () => { //function for ascii texture
        const uText = texture(scene, attribute('aPixelUV')); //dont understand what is this returning
        
        //brightness w/ correction 
        const gammaCorrection = pow(uText.r, 0.8).add(attribute('aRand').mul(0.02));
        const brightness = gammaCorrection;

        //ascii uv and texture(is this setup again??) setup
        const asciiUV = vec2(uv().x.div(ascii_length).add(floor(brightness.mul(ascii_length)).div(ascii_length)), uv().y);
        const asciiTexture = texture(asciiText, asciiUV); //TextureNode === vec4 ????


        //map brightness to synth palette
        //note use this rather than ifelse b/c 
        //1. all done in parallel so faster w/o if-else so its more GPU friendly
        //2. brightness is a node not a num value so step create boolean node  
        let finalColor = synth[0];
        finalColor =  mix(finalColor, synth[1], step(0.2, brightness));
        finalColor =  mix(finalColor, synth[2], step(0.4, brightness));
        finalColor =  mix(finalColor, synth[3], step(0.6, brightness));
        finalColor =  mix(finalColor, synth[4], step(0.8, brightness));

        return asciiTexture.mul(finalColor); //texture(text, attribute('aPixelUV'));
    }
    
    material.colorNode = fragment();
    material.positionNode = positionMath();
    return material;
}

export default fragMaterial;