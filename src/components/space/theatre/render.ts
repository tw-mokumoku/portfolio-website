import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const assets = "/space/theatre/";

// Soft contact shadows on the desk and a translucent halo around the lantern.
function radial() {
  const surface = document.createElement("canvas");
  surface.width = surface.height = 128;
  const brush = surface.getContext("2d")!;
  const ramp = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  ramp.addColorStop(0, "#fff");
  ramp.addColorStop(0.35, "#ffffff90");
  ramp.addColorStop(0.65, "#ffffff30");
  ramp.addColorStop(1, "#ffffff00");
  brush.fillStyle = ramp;
  brush.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(surface);
}

export async function prepare(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const images = new THREE.TextureLoader();
  const [{ scene: model }, paper, grain] = await Promise.all([
    new GLTFLoader().loadAsync(assets + "workshop.glb"),
    images.loadAsync(assets + "washi.webp"),
    images.loadAsync(assets + "walnut.webp"),
  ]);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.flipY = false;
  grain.colorSpace = paper.colorSpace = THREE.SRGBColorSpace;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-5.8, 5.8, 5, -5, 0.1, 70);
  scene.add(model);

  function finish(name: string, color: number, specular = 0x222222, shininess = 25) {
    const part = model.getObjectByName(name) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhongMaterial>;
    part.material.dispose();
    part.material = new THREE.MeshPhongMaterial({ color, specular, shininess, side: THREE.DoubleSide });
    return part;
  }
  finish("Walnut", 0xb89e93, 0x513025, 22).material.map = grain;
  finish("Lacquer", 0x2d1010, 0x803822, 38);
  finish("Brass", 0x985326, 0xffb852, 44);
  finish("Gold", 0xedab54, 0xffdf92, 32);
  finish("Porcelain", 0x155862, 0xa2cecb, 46);
  finish("Bamboo", 0x935121);
  finish("Bristles", 0xc1a175);
  finish("Paper", 0xdcae78);
  finish("Indigo", 0x173765);
  finish("Cinnabar", 0xbb2f10);
  finish("Lamp", 0xffbb58).material.emissive.set(0xff9c27);
  const cat = finish("Cat", 0x995119, 0xffc66b, 20);
  cat.position.set(0, -0.97, 3.42);
  cat.scale.setScalar(0.84);

  const screen = new THREE.Mesh(new THREE.CircleGeometry(2.61, 128),
    new THREE.MeshBasicMaterial({ map: paper, vertexColors: true }));
  const colors = [1, 1, 1];
  for (let i = 1; i < screen.geometry.attributes.position.count; i++) colors.push(1, 0.81, 0.54);
  screen.geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  screen.position.set(0, 0.66, -1.39);
  scene.add(screen);

  // Orthographic projection of the same solid. Flatten *after* rotating it,
  // so the two intersecting profiles appear at opposite ends of the dial.
  const projection = new THREE.Group();
  const shadow = new THREE.Mesh(cat.geometry,
    new THREE.MeshBasicMaterial({ color: 0x241a17, side: THREE.DoubleSide }));
  projection.add(shadow);
  projection.scale.set(1.39, 1.39, 0.002);
  scene.add(projection);

  const soft = radial();
  function pool(x: number, z: number, width: number, depth: number, y = -2.17) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
      new THREE.MeshBasicMaterial({ map: soft, color: 0x0b0303, transparent: true, depthWrite: false }));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, y, z);
    scene.add(patch);
  }
  pool(0, 3.42, 5.7, 5.4);
  pool(0, 3.42, 2.5, 2.4, -1.8);
  pool(-3.16, 1.36, 2.2, 1.9);
  pool(3.15, 1.45, 3.1, 3.1);
  pool(3.12, 3.92, 4.3, 2);
  pool(-3.15, 3.56, 4.7, 3.2);
  pool(0, -1.25, 9, 4.6);

  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: soft, color: 0xff9d31, transparent: true, opacity: 0.65,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  glow.scale.set(3.6, 3.8, 1);
  glow.position.set(3.15, -0.9, 2.2);
  const lantern = new THREE.PointLight(0xff9632, 4.8, 6);
  lantern.position.set(3.15, -1, 1.45);
  const key = new THREE.PointLight(0xffc380, 12, 10);
  const rim = new THREE.DirectionalLight(0xffdea6, 2.1);
  rim.position.set(-4, 6, -4);
  const fill = new THREE.DirectionalLight(0xb5dafe, 1.35);
  fill.position.set(-4, 4, 3);
  const edge = new THREE.DirectionalLight(0xffbf6f, 1.8);
  edge.position.set(5, 0.5, -3);
  scene.add(glow, lantern, key, rim, fill, edge, new THREE.HemisphereLight(0xffe4cc, 0x9b6366, 0.87));

  return {
    draw(angle: number, x: number, y: number) {
      const height = Math.min(1230, Math.round(canvas.clientHeight * Math.min(2, devicePixelRatio)));
      if (height && height !== canvas.height) renderer.setSize(Math.round(height * 1.16), height, false);
      shadow.rotation.y = THREE.MathUtils.degToRad(angle - 90);
      cat.rotation.y = shadow.rotation.y - 0.4;
      projection.position.set(-x * 0.19, 0.68 + y * 0.14, -1.34);
      camera.position.set(0.55 * x, 3.8 - 0.32 * y, 20);
      camera.lookAt(0, 0, 0);
      key.position.set(1.65 * x, 1.4 - 1.35 * y, 5.8);
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse(object => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Sprite) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
      for (const texture of [paper, grain, soft]) texture.dispose();
      renderer.dispose();
    },
  };
}
