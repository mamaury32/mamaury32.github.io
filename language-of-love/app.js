const canvas = document.querySelector("#rose");
const stage = document.querySelector("#stage");

const phrases = [
  "I love you", "Te amo", "Je t’aime", "Ti amo", "Eu te amo", "Ich liebe dich", "Ik hou van jou", "Jag älskar dig",
  "Jeg elsker dig", "Rakastan sinua", "Kocham cię", "Miluji tě", "Я тебя люблю", "Я тебе кохаю", "Σ’ αγαπώ",
  "Seni seviyorum", "أحبك", "אני אוהב אותך", "دوستت دارم", "मैं तुमसे प्यार करता हूँ", "আমি তোমাকে ভালোবাসি",
  "愛してる", "사랑해", "我爱你", "ฉันรักคุณ", "Anh yêu em", "Aku cinta kamu", "Mahal kita", "Nakupenda",
  "Te quiero", "Aishiteru", "Ti tengu caru"
];
const palette = ["#f99acb", "#f7b7d7", "#e981b9", "#ffd0e5", "#d76f9e", "#f6a8d0"];
const petalLayers = [
  { count: 9, radius: 1.02, width: .34, lift: -.03, droop: .16, color: 0, rows: 17, columns: 17 },
  { count: 8, radius: .84, width: .34, lift: .04, droop: .10, color: 1, rows: 15, columns: 15 },
  { count: 7, radius: .64, width: .31, lift: .14, droop: .06, color: 2, rows: 12, columns: 13 },
  { count: 6, radius: .45, width: .27, lift: .24, droop: .025, color: 3, rows: 10, columns: 11 },
  { count: 5, radius: .27, width: .22, lift: .32, droop: 0, color: 4, rows: 8, columns: 9 }
];

let width = 0;
let height = 0;
let pixelRatio = 1;
let points = [];
let azimuth = -.45;
let elevation = .92;
let distance = 3.25;
let pointerDown = false;
const activePointers = new Map();
let pinchStartSpan = 0;
let pinchStartDistance = distance;
let touchStartSpan = 0;
let touchStartDistance = distance;
let lastX = 0;
let lastY = 0;
let lastTime = performance.now();
let seed = 74217;

const gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "high-performance" });
if (!gl) {
  throw new Error("This browser does not support WebGL.");
}

function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addFlowerPoints() {
  points = [];
  petalLayers.forEach((layer, layerIndex) => {
    for (let petal = 0; petal < layer.count; petal += 1) {
      const angle = (Math.PI * 2 * petal) / layer.count + (layerIndex % 2) * .17;
      for (let row = 0; row < layer.rows; row += 1) {
        const u = (row + .5) / layer.rows;
        const petalWidth = layer.width * Math.sin(Math.PI * u) ** .72 * (.74 + .26 * u);
        for (let column = 0; column < layer.columns; column += 1) {
          const v = (column / (layer.columns - 1) * 2 - 1) * (.96 + random() * .035);
          const radius = layer.radius * u;
          const across = v * petalWidth;
          const x = radius * Math.cos(angle) - across * Math.sin(angle);
          const z = radius * Math.sin(angle) + across * Math.cos(angle);
          const cup = .10 * v * v;
          const curve = .16 * Math.sin(Math.PI * u) * (1 - Math.abs(v) * .12);
          const edge = .018 * Math.sin(u * 8 + petal * 1.3) * Math.abs(v);
          const y = layer.lift + cup + curve - layer.droop * u * u + edge;
          points.push({ x, z, y, text: Math.floor(random() * phrases.length), color: (layer.color + Math.floor(random() * 2)) % palette.length, kind: "petal", angle, alpha: .68 + random() * .28 });
        }
      }
    }
  });

  // A restrained fringe softens the petal edges without scattering the whole bloom.
  for (let index = 0; index < 150; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = .99 + random() * .08;
    points.push({ x: Math.cos(angle) * radius, z: Math.sin(angle) * radius * .52, y: -.02 + random() * .10, text: Math.floor(random() * phrases.length), color: Math.floor(random() * 3), kind: "edge", angle, alpha: .24 + random() * .22 });
  }

  // Neat, overlapping rings of text make the stem lush instead of a bare strip.
  for (let row = 0; row < 112; row += 1) {
    const y = -.015 - row / 111 * 1.24;
    const taper = .009 + .018 * (1 - row / 111);
    for (let side = 0; side < 8; side += 1) {
      const angle = side / 8 * Math.PI * 2;
      const bend = -.035 * Math.sin(row / 111 * 2.1);
      points.push({ x: bend + Math.cos(angle) * taper, z: Math.sin(angle) * taper, y: y + (random() - .5) * .006, text: Math.floor(random() * phrases.length), color: side % 4 === 0 ? 5 : 1, kind: "stem", angle, alpha: .74 + random() * .22 });
    }
  }

  // Even rows of words follow the curved surface of each leaf.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 13; row += 1) {
      const u = (row + .5) / 13;
      for (let column = 0; column < 7; column += 1) {
        const v = (column / 6 * 2 - 1) * .88;
        const width = .055 * Math.sin(Math.PI * u);
        points.push({ x: side * (.04 + .43 * u), z: v * width + side * .06 * u, y: -.47 + .12 * Math.sin(Math.PI * u) - .08 * u + .018 * (1 - Math.abs(v)), text: Math.floor(random() * phrases.length), color: column % 3 === 0 ? 5 : 1, kind: "leaf", angle: side * .12, alpha: .73 + random() * .22 });
      }
    }
  }
}

function hexColor(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255];
}

function createShader(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

function createProgram(vertexSource, fragmentSource) {
  const program = gl.createProgram();
  gl.attachShader(program, createShader(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

const glyphProgram = createProgram(
  `attribute vec3 aPosition;
   attribute vec2 aUv;
   attribute vec2 aShape;
   attribute vec3 aColor;
   attribute float aAlpha;
   uniform mat4 uView;
   uniform mat4 uProjection;
   varying vec2 vUv;
   varying vec2 vShape;
   varying vec3 vColor;
   varying float vAlpha;
   void main() {
     gl_Position = uProjection * uView * vec4(aPosition, 1.0);
     vUv = aUv;
     vShape = aShape;
     vColor = aColor;
     vAlpha = aAlpha;
   }`,
  `precision mediump float;
   uniform sampler2D uAtlas;
   uniform float uShowText;
   varying vec2 vUv;
   varying vec2 vShape;
   varying vec3 vColor;
   varying float vAlpha;
   void main() {
     if (uShowText > 0.5) {
       float glyph = texture2D(uAtlas, vUv).a;
       if (glyph < 0.10) discard;
       gl_FragColor = vec4(vColor, glyph * vAlpha);
     } else {
       float edge = length((vShape - 0.5) * vec2(1.0, 1.4));
       float dotAlpha = 1.0 - smoothstep(0.27, 0.51, edge);
       if (dotAlpha < 0.02) discard;
       gl_FragColor = vec4(vColor, dotAlpha * 0.62 * vAlpha);
     }
   }`
);

const solidProgram = createProgram(
  `attribute vec3 aPosition;
   attribute vec3 aColor;
   uniform mat4 uView;
   uniform mat4 uProjection;
   varying vec3 vColor;
   void main() {
     gl_Position = uProjection * uView * vec4(aPosition, 1.0);
     vColor = aColor;
   }`,
  `precision mediump float;
   varying vec3 vColor;
   void main() { gl_FragColor = vec4(vColor, 0.32); }`
);

function buildAtlas() {
  const cellWidth = 128;
  const cellHeight = 40;
  const columns = 8;
  const rows = Math.ceil(phrases.length / columns);
  const atlas = document.createElement("canvas");
  atlas.width = columns * cellWidth;
  atlas.height = rows * cellHeight;
  const ctx = atlas.getContext("2d");
  ctx.clearRect(0, 0, atlas.width, atlas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  phrases.forEach((phrase, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    let fontSize = 14;
    ctx.font = `${fontSize}px monospace`;
    while (ctx.measureText(phrase).width > cellWidth - 12 && fontSize > 8) {
      fontSize -= 1;
      ctx.font = `${fontSize}px monospace`;
    }
    ctx.fillStyle = "#fff";
    ctx.fillText(phrase, col * cellWidth + cellWidth / 2, row * cellHeight + cellHeight / 2, cellWidth - 12);
  });

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { texture, cellWidth, cellHeight, columns, rows, atlasWidth: atlas.width, atlasHeight: atlas.height };
}

function buildGlyphBuffers(atlasInfo) {
  const positions = [];
  const uvs = [];
  const shapes = [];
  const colors = [];
  const alphas = [];
  const phraseColors = palette.map(hexColor);

  for (const point of points) {
    const phrase = phrases[point.text];
    const col = point.text % atlasInfo.columns;
    const row = Math.floor(point.text / atlasInfo.columns);
    const u0 = (col * atlasInfo.cellWidth + 3) / atlasInfo.atlasWidth;
    const u1 = ((col + 1) * atlasInfo.cellWidth - 3) / atlasInfo.atlasWidth;
    const vTop = (row * atlasInfo.cellHeight + 3) / atlasInfo.atlasHeight;
    const vBottom = ((row + 1) * atlasInfo.cellHeight - 3) / atlasInfo.atlasHeight;
    const isStem = point.kind === "stem";
    const glyphWidth = isStem
      ? Math.max(.052, Math.min(.105, phrase.length * .0048))
      : Math.max(.09, Math.min(.20, phrase.length * .0066));
    const glyphHeight = glyphWidth * (isStem ? .36 : .31);
    const angle = point.angle;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const corners = [
      [-glyphWidth / 2, -glyphHeight / 2, u0, vBottom, 0, 0],
      [ glyphWidth / 2, -glyphHeight / 2, u1, vBottom, 1, 0],
      [-glyphWidth / 2,  glyphHeight / 2, u0, vTop,    0, 1],
      [ glyphWidth / 2,  glyphHeight / 2, u1, vTop,    1, 1]
    ];
    const vertexOrder = [0, 1, 2, 2, 1, 3];
    const rgb = point.kind === "stem" || point.kind === "leaf" ? hexColor(point.color === 5 ? "#a8f0c0" : "#57d092") : phraseColors[point.color];
    for (const vertexIndex of vertexOrder) {
      const [dx, dz, u, v, shapeX, shapeY] = corners[vertexIndex];
      if (isStem) positions.push(point.x + dx * c, point.y + dz, point.z + dx * s);
      else positions.push(point.x + dx * c - dz * s, point.y, point.z + dx * s + dz * c);
      uvs.push(u, v);
      shapes.push(shapeX, shapeY);
      colors.push(rgb[0], rgb[1], rgb[2]);
      alphas.push(point.alpha);
    }
  }

  const buffer = (data) => {
    const result = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, result);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return result;
  };
  return { positions: buffer(positions), uvs: buffer(uvs), shapes: buffer(shapes), colors: buffer(colors), alphas: buffer(alphas), count: positions.length / 3 };
}

function buildStemBuffers() {
  const positions = [];
  const colors = [];
  const green = hexColor("#55b982");
  const pale = hexColor("#83d5a0");
  const addQuad = (corners, color) => {
    for (const index of [0, 1, 2, 2, 1, 3]) {
      positions.push(...corners[index]);
      colors.push(...color);
    }
  };

  for (let index = 0; index < 26; index += 1) {
    const t0 = index / 26;
    const t1 = (index + 1) / 26;
    const y0 = .02 - 1.28 * t0;
    const y1 = .02 - 1.28 * t1;
    const x0 = -.045 * Math.sin(t0 * 2.1);
    const x1 = -.045 * Math.sin(t1 * 2.1);
    const w0 = .009 * (1 - t0 * .35);
    const w1 = .009 * (1 - t1 * .35);
    addQuad([[x0 - w0, y0, 0], [x0 + w0, y0, 0], [x1 - w1, y1, 0], [x1 + w1, y1, 0]], green);
  }

  for (const side of [-1, 1]) {
    for (let index = 0; index < 18; index += 1) {
      const t0 = index / 18;
      const t1 = (index + 1) / 18;
      const center = (t) => [side * (.04 + .43 * t), -.47 + .11 * Math.sin(Math.PI * t) - .08 * t, side * .06 * t];
      const [x0, y0, z0] = center(t0);
      const [x1, y1, z1] = center(t1);
      const half0 = .026 * Math.sin(Math.PI * t0);
      const half1 = .026 * Math.sin(Math.PI * t1);
      addQuad([[x0, y0 - half0, z0], [x0, y0 + half0, z0], [x1, y1 - half1, z1], [x1, y1 + half1, z1]], index % 4 === 0 ? pale : green);
    }
  }

  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
  const colorBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
  return { positions: positionBuffer, colors: colorBuffer, count: positions.length / 3 };
}

function setAttribute(program, name, buffer, size) {
  const location = gl.getAttribLocation(program, name);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(location);
  gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
}

function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0
  ]);
}

function lookAt(eye, center) {
  const normalize = (vector) => {
    const length = Math.hypot(...vector) || 1;
    return vector.map((value) => value / length);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = normalize([eye[0] - center[0], eye[1] - center[1], eye[2] - center[2]]);
  const x = normalize(cross([0, 1, 0], z));
  const y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1
  ]);
}

function cameraMatrices() {
  const target = [0, -.34, 0];
  const cosElevation = Math.cos(elevation);
  const eye = [
    target[0] + distance * cosElevation * Math.sin(azimuth),
    target[1] + distance * Math.sin(elevation),
    target[2] + distance * cosElevation * Math.cos(azimuth)
  ];
  const aspect = width / Math.max(height, 1);
  const fov = aspect < 1 ? 70 : 48;
  return { view: lookAt(eye, target), projection: perspective(fov * Math.PI / 180, aspect, .1, 60) };
}

function resize() {
  const box = stage.getBoundingClientRect();
  width = box.width;
  height = box.height;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.max(1, Math.round(width * pixelRatio));
  canvas.height = Math.max(1, Math.round(height * pixelRatio));
  gl.viewport(0, 0, canvas.width, canvas.height);
}

function draw(now) {
  const dt = Math.min(.05, (now - lastTime) / 1000);
  lastTime = now;
  if (activePointers.size === 0) azimuth += dt * .12;

  const { view, projection } = cameraMatrices();
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  gl.useProgram(solidProgram);
  setAttribute(solidProgram, "aPosition", stemBuffers.positions, 3);
  setAttribute(solidProgram, "aColor", stemBuffers.colors, 3);
  gl.uniformMatrix4fv(stemUniforms.view, false, view);
  gl.uniformMatrix4fv(stemUniforms.projection, false, projection);
  gl.drawArrays(gl.TRIANGLES, 0, stemBuffers.count);

  gl.useProgram(glyphProgram);
  setAttribute(glyphProgram, "aPosition", glyphBuffers.positions, 3);
  setAttribute(glyphProgram, "aUv", glyphBuffers.uvs, 2);
  setAttribute(glyphProgram, "aShape", glyphBuffers.shapes, 2);
  setAttribute(glyphProgram, "aColor", glyphBuffers.colors, 3);
  setAttribute(glyphProgram, "aAlpha", glyphBuffers.alphas, 1);
  gl.uniformMatrix4fv(glyphUniforms.view, false, view);
  gl.uniformMatrix4fv(glyphUniforms.projection, false, projection);
  gl.uniform1f(glyphUniforms.showText, 1);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, atlasInfo.texture);
  gl.uniform1i(glyphUniforms.atlas, 0);
  gl.drawArrays(gl.TRIANGLES, 0, glyphBuffers.count);
  requestAnimationFrame(draw);
}

stage.addEventListener("pointerdown", (event) => {
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (activePointers.size === 1) {
    pointerDown = true;
    lastX = event.clientX;
    lastY = event.clientY;
  } else {
    pointerDown = false;
    const [first, second] = [...activePointers.values()];
    pinchStartSpan = Math.hypot(second.x - first.x, second.y - first.y);
    pinchStartDistance = distance;
  }
  stage.classList.add("is-dragging");
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener("pointermove", (event) => {
  if (!activePointers.has(event.pointerId)) return;
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (activePointers.size >= 2 && event.pointerType !== "touch") {
    const [first, second] = [...activePointers.values()];
    const span = Math.hypot(second.x - first.x, second.y - first.y);
    if (pinchStartSpan > 0) {
      distance = Math.max(1.05, Math.min(7.5, pinchStartDistance * pinchStartSpan / Math.max(span, 1)));
    }
    return;
  }
  if (!pointerDown) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  azimuth += dx * .008;
  elevation = Math.max(.18, Math.min(1.42, elevation + dy * .006));
  lastX = event.clientX;
  lastY = event.clientY;
});
function endPointer(event) {
  activePointers.delete(event.pointerId);
  if (activePointers.size === 1) {
    const remaining = activePointers.values().next().value;
    pointerDown = true;
    lastX = remaining.x;
    lastY = remaining.y;
    pinchStartSpan = 0;
  } else if (activePointers.size === 0) {
    pointerDown = false;
    pinchStartSpan = 0;
    stage.classList.remove("is-dragging");
  }
}
stage.addEventListener("pointerup", endPointer);
stage.addEventListener("pointercancel", endPointer);
stage.addEventListener("lostpointercapture", endPointer);
function touchSpan(touches) {
  const dx = touches[1].clientX - touches[0].clientX;
  const dy = touches[1].clientY - touches[0].clientY;
  return Math.hypot(dx, dy);
}
stage.addEventListener("touchstart", (event) => {
  if (event.touches.length === 2) {
    touchStartSpan = touchSpan(event.touches);
    touchStartDistance = distance;
  } else if (event.touches.length < 2) {
    touchStartSpan = 0;
  }
}, { passive: true });
stage.addEventListener("touchmove", (event) => {
  if (event.touches.length !== 2 || touchStartSpan === 0) return;
  event.preventDefault();
  const span = touchSpan(event.touches);
  distance = Math.max(1.05, Math.min(7.5, touchStartDistance * touchStartSpan / Math.max(span, 1)));
}, { passive: false });
stage.addEventListener("touchend", (event) => {
  if (event.touches.length < 2) touchStartSpan = 0;
});
stage.addEventListener("touchcancel", () => { touchStartSpan = 0; });
stage.addEventListener("wheel", (event) => {
  event.preventDefault();
  distance = Math.max(1.05, Math.min(7.5, distance * (event.deltaY < 0 ? .84 : 1.12)));
}, { passive: false });

stage.addEventListener("dblclick", () => {
  azimuth = -.45;
  elevation = .92;
  distance = 3.25;
});

addFlowerPoints();
const atlasInfo = buildAtlas();
const glyphBuffers = buildGlyphBuffers(atlasInfo);
const stemBuffers = buildStemBuffers();
const glyphUniforms = {
  view: gl.getUniformLocation(glyphProgram, "uView"),
  projection: gl.getUniformLocation(glyphProgram, "uProjection"),
  atlas: gl.getUniformLocation(glyphProgram, "uAtlas"),
  showText: gl.getUniformLocation(glyphProgram, "uShowText")
};
const stemUniforms = {
  view: gl.getUniformLocation(solidProgram, "uView"),
  projection: gl.getUniformLocation(solidProgram, "uProjection")
};

resize();
new ResizeObserver(resize).observe(stage);
window.addEventListener("resize", resize);
requestAnimationFrame(draw);

