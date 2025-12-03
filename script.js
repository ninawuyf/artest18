document.addEventListener("DOMContentLoaded", async () => {
  const container = document.querySelector(".mindar-container");
  const mindarThree = new window.MINDAR.IMAGE.MindARThree({
    container: container,
    imageTargetSrc: "targets.mind",
  });

  const { renderer, scene, camera } = mindarThree;
  const anchor = mindarThree.addAnchor(0);

  /* -------------------- 高清渲染设置 -------------------- */
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  /* -------------------- 载入 Sprite -------------------- */
  const loader = new THREE.TextureLoader();
  const sprite1 = await loader.loadAsync("sprite_part_1.png");
  const sprite2 = await loader.loadAsync("sprite_part_2.png");

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  [sprite1, sprite2].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;

    // 让 sprite 变清晰
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.anisotropy = maxAniso;
  });

  /* -------------------- 动画参数 -------------------- */
  const framesPerPart = 75;
  const totalFrames = 150;
  const frameWidth = 1 / framesPerPart;
  const fps = 30;

  let frame = 0;
  let playing = false;
  let lastTime = 0;

  /* -------------------- 材质 + 平面设置 -------------------- */
  const material = new THREE.MeshBasicMaterial({
    map: sprite1,
    transparent: true
  });

  // ※ 缩小，避免巨大模糊
  const geometry = new THREE.PlaneGeometry(0.6, 1.2);
  const plane = new THREE.Mesh(geometry, material);
  anchor.group.add(plane);

  /* -------------------- 触发识别 -------------------- */
  anchor.onTargetFound = () => {
    playing = true;
    frame = 0;
    lastTime = 0;
    updateTexture(0);  // 强制第一帧开始
  };

  anchor.onTargetLost = () => {
    playing = false;
    // 不隐藏，停住即可
  };

  /* -------------------- 更新贴图帧 -------------------- */
  function updateTexture(f) {
    const part = f < framesPerPart ? sprite1 : sprite2;
    const index = f < framesPerPart ? f : f - framesPerPart;

    material.map = part;
    part.offset.set(index * frameWidth, 0);
    part.repeat.set(frameWidth, 1);
    part.needsUpdate = true;
  }

  /* -------------------- 启动 AR -------------------- */
  await mindarThree.start();

  /* -------------------- 主循环（播放 + 渲染） -------------------- */
  renderer.setAnimationLoop((time) => {
    if (playing) {
      if (!lastTime) lastTime = time;
      if (time - lastTime > 1000 / fps) {
        frame = (frame + 1) % totalFrames;
        updateTexture(frame);
        lastTime = time;
      }
    }

    // ※ 替代 lookAt，更稳、更不抖动
    plane.quaternion.copy(camera.quaternion);

    renderer.render(scene, camera);
  });
});