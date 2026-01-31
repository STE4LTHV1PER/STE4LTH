import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.164.0/build/three.module.js';

const scene = new THREE.Scene();


const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 2, 5);


const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);


const loader = new THREE.TextureLoader();
async function ForceLoad(url, retries) {
 let attempts = 0;
 return new Promise((resolve, reject) => {
   const tryLoad = () => {
     attempts++;
     loader.load(url, resolve, undefined, () => {
       if (attempts < retries) tryLoad();
       else reject(new Error(`Failed to load texture: ${url}`));
     });
   };
   tryLoad();
 });
}


ForceLoad('textures/bg.jpg', 25).then(tex => {
 tex.colorSpace = THREE.SRGBColorSpace;
 scene.background = tex;
}).catch(console.error);


const STAR_COUNT = 600, STAR_RADIUS = 35, STAR_DESPAWN_RADIUS = 35;
const CONST_LINE_CHANCE = 0.02;
const LINE_LIFETIME = 3;


const StarMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffaa, emissiveIntensity: 5 });
const LineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff });


const stars = Array.from({ length: STAR_COUNT }, () => {
 const star = new THREE.Mesh(new THREE.IcosahedronGeometry(0.015, 1), StarMaterial);
 scene.add(star);
 return star;
});


const activeLines = [];


function randomStarPosition(cam, radius = STAR_RADIUS) {
 const theta = Math.random() * 2 * Math.PI;
 const phi = Math.acos(2 * Math.random() - 1);
 const r = Math.random() * radius;
 return new THREE.Vector3(
   cam.position.x + r * Math.sin(phi) * Math.cos(theta),
   cam.position.y + r * Math.sin(phi) * Math.sin(theta),
   cam.position.z + r * Math.cos(phi)
 );
}


stars.forEach(s => s.position.copy(randomStarPosition(camera)));


function updateStars(time) {
 for (let star of stars) {
   const dist = star.position.distanceTo(camera.position);
   if (dist > STAR_DESPAWN_RADIUS) {
     star.position.copy(randomStarPosition(camera));


     if (Math.random() < CONST_LINE_CHANCE) {
       const neighbors = stars
         .filter(s => s !== star && s.position.distanceTo(star.position) < 10)
         .sort((a, b) => a.position.distanceTo(star.position) - b.position.distanceTo(star.position))
         .slice(0, 3);
       const constellationStars = [star, ...neighbors];
       for (let i = 0; i < constellationStars.length - 1; i++) {
         const geom = new THREE.BufferGeometry().setFromPoints([
           constellationStars[i].position,
           constellationStars[i + 1].position
         ]);
         const line = new THREE.Line(geom, LineMaterial.clone());
         scene.add(line);
         activeLines.push({ line, birthTime: time / 1000 });
       }
     }
   }
 }


 for (let i = activeLines.length - 1; i >= 0; i--) {
   const { line, birthTime } = activeLines[i];
   const age = time / 1000 - birthTime;
   if (age > LINE_LIFETIME) {
     scene.remove(line);
     activeLines.splice(i, 1);
   } else {
     const alpha = 1 - age / LINE_LIFETIME;
     line.material.opacity = alpha;
     line.material.transparent = true;
   }
 }
}


const ambientLight = new THREE.AmbientLight(0xffffff, 5);
scene.add(ambientLight);


window.addEventListener("resize", () => {
 camera.aspect = window.innerWidth / window.innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(window.innerWidth, window.innerHeight);
});

let scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
let scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
window.addEventListener('scroll', () => {
 scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
 scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
});


let currentMP = new THREE.Vector2(0, 0)
window.addEventListener("mousemove", (event) => {
 currentMP.set(
   (event.clientX - window.innerWidth / 2) / (window.innerWidth / 2),
   (event.clientY - window.innerHeight / 2) / (window.innerHeight / 2)
 );
});


let startTime = null;
function animate(time) {

 if (!startTime) startTime = time;
 const elapsed = (time - startTime) / 1000;
 const bob = 0.1, speed = 0.5;

 camera.rotation.y = THREE.MathUtils.lerp(
   camera.rotation.y,
   (Math.sin(elapsed * speed) * bob) - currentMP.x * 0.025,
   0.1
 );
 camera.rotation.x = THREE.MathUtils.lerp(
   camera.rotation.x,
   (Math.cos(elapsed * speed) * bob) - currentMP.y * 0.025,
   0.1
 );

 camera.position.lerp(new THREE.Vector3(0, 0, scrollTop / scrollHeight * 100), .01);

 updateStars(time);

 renderer.render(scene, camera);
 requestAnimationFrame(animate);

}

requestAnimationFrame(animate);