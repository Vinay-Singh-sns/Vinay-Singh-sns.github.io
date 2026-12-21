'use strict';

const cadList = document.getElementById('cad-model-list');
const cadSearch = document.getElementById('cad-search');
const cadCount = document.getElementById('cad-count');
const cadFilters = [...document.querySelectorAll('[data-cad-filter]')];
const cadName = document.getElementById('cad-model-name');
const cadStatus = document.getElementById('cad-model-status');
const cadDetails = document.getElementById('cad-model-details');
const cadDownload = document.getElementById('cad-model-download');
const canvas = document.getElementById('stl-viewer');
let models = [];
let activeFilter = 'All';
let selectedFile = '';
let loadToken = 0;

const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
let vertexBuffer, normalBuffer, vertexCount = 0;
let angleX = -.25, angleY = .4, zoom = 1;
let draw = () => {};
let viewerReady = false;

if (gl) {
  try {
    const vert = 'attribute vec3 position; attribute vec3 normal; uniform mat3 rotation; uniform float aspect; uniform float zoom; varying float light; void main(){vec3 p=rotation*position; vec3 n=normalize(rotation*normal); light=0.4+0.6*max(0.0,dot(n,normalize(vec3(0.4,0.65,1.0)))); float distance=3.1/zoom-p.z; gl_Position=vec4(p.x*1.6/aspect,p.y*1.6,2.2-p.z,distance);}';
    const frag = 'precision mediump float; varying float light; void main(){gl_FragColor=vec4(vec3(0.27,0.49,0.22)*light+vec3(0.12,0.24,0.10),1.0);}';
    function shader(type, source) {
      const result = gl.createShader(type);
      gl.shaderSource(result, source);
      gl.compileShader(result);
      if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
      return result;
    }
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vert));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const positionLocation = gl.getAttribLocation(program, 'position');
    const normalLocation = gl.getAttribLocation(program, 'normal');
    const rotationLocation = gl.getUniformLocation(program, 'rotation');
    const aspectLocation = gl.getUniformLocation(program, 'aspect');
    const zoomLocation = gl.getUniformLocation(program, 'zoom');
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(.925, .953, .914, 1);
    draw = () => {
      const width = Math.max(1, Math.floor(canvas.clientWidth * devicePixelRatio));
      const height = Math.max(1, Math.floor(canvas.clientHeight * devicePixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!vertexCount) return;
      const cx = Math.cos(angleX), sx = Math.sin(angleX);
      const cy = Math.cos(angleY), sy = Math.sin(angleY);
      gl.uniformMatrix3fv(rotationLocation, false, new Float32Array([cy, 0, -sy, sx * sy, cx, sx * cy, cx * sy, -sx, cx * cy]));
      gl.uniform1f(aspectLocation, width / height);
      gl.uniform1f(zoomLocation, zoom);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
      gl.enableVertexAttribArray(normalLocation);
      gl.vertexAttribPointer(normalLocation, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, vertexCount);
    };
    viewerReady = true;
    window.addEventListener('resize', draw);
    let dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', event => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (!dragging) return;
      angleY += (event.clientX - lastX) * .008;
      angleX += (event.clientY - lastY) * .008;
      lastX = event.clientX;
      lastY = event.clientY;
      draw();
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('pointercancel', () => { dragging = false; });
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      zoom = Math.min(2.2, Math.max(.65, zoom * (event.deltaY > 0 ? .9 : 1.1)));
      draw();
    }, { passive: false });
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') angleY -= .15;
      else if (event.key === 'ArrowRight') angleY += .15;
      else if (event.key === 'ArrowUp') angleX -= .15;
      else if (event.key === 'ArrowDown') angleX += .15;
      else if (event.key === '+') zoom = Math.min(2.2, zoom * 1.1);
      else if (event.key === '-') zoom = Math.max(.65, zoom * .9);
      else return;
      event.preventDefault();
      draw();
    });
  } catch {
    cadStatus.textContent = '3D viewer unavailable; download the STL instead.';
  }
} else {
  cadStatus.textContent = '3D viewer unavailable; download the STL instead.';
}

function renderList() {
  const query = cadSearch.value.trim().toLowerCase();
  const filtered = models.filter(model =>
    (activeFilter === 'All' || model.category === activeFilter) &&
    (model.name.toLowerCase().includes(query) || model.category.toLowerCase().includes(query))
  );
  cadList.replaceChildren();
  for (const model of filtered) {
    const row = document.createElement('div');
    row.className = 'cad-model-row';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cad-model-choice';
    button.classList.toggle('active', model.file === selectedFile);
    button.setAttribute('aria-pressed', String(model.file === selectedFile));
    const name = document.createElement('strong');
    name.textContent = model.name;
    const description = document.createElement('small');
    description.textContent = `${model.category} · ${model.triangles.toLocaleString()} triangles`;
    button.append(name, description);
    button.addEventListener('click', () => selectModel(model));
    const link = document.createElement('a');
    link.href = model.file;
    link.download = model.name;
    link.className = 'cad-file-link';
    link.textContent = '↓';
    link.setAttribute('aria-label', `Download ${model.name}`);
    row.append(button, link);
    cadList.append(row);
  }
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'cad-empty';
    empty.textContent = 'No matching models. Try a different search or filter.';
    cadList.append(empty);
  }
  cadCount.textContent = `${filtered.length} of ${models.length} models`;
}

async function selectModel(model) {
  selectedFile = model.file;
  cadName.textContent = model.name.toUpperCase();
  cadDetails.textContent = `${model.category} · ${model.triangles.toLocaleString()} triangles · ${(model.bytes / 1024).toFixed(0)} KB`;
  cadDownload.href = model.file;
  cadDownload.download = model.name;
  renderList();
  if (!gl || !viewerReady) return;
  const token = ++loadToken;
  cadStatus.textContent = 'Loading model…';
  try {
    const response = await fetch(model.file);
    if (!response.ok) throw new Error('Model unavailable');
    const data = new DataView(await response.arrayBuffer());
    if (token !== loadToken) return;
    if (data.byteLength < 84) throw new Error('Invalid STL');
    const triangles = data.getUint32(80, true);
    if (triangles > 100000 || data.byteLength < 84 + triangles * 50) throw new Error('Invalid STL');
    const positions = new Float32Array(triangles * 9);
    const normals = new Float32Array(triangles * 9);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < triangles; i++) {
      const base = 84 + i * 50;
      for (let vertex = 0; vertex < 3; vertex++) {
        for (let axis = 0; axis < 3; axis++) {
          const index = i * 9 + vertex * 3 + axis;
          const value = data.getFloat32(base + 12 + vertex * 12 + axis * 4, true);
          positions[index] = value;
          min[axis] = Math.min(min[axis], value);
          max[axis] = Math.max(max[axis], value);
          normals[index] = data.getFloat32(base + axis * 4, true);
        }
      }
    }
    const largest = Math.max(...max.map((value, index) => value - min[index]));
    if (!Number.isFinite(largest) || largest <= 0) throw new Error('Invalid dimensions');
    for (let i = 0; i < positions.length; i++) {
      positions[i] = (positions[i] - (min[i % 3] + max[i % 3]) / 2) / largest * 2;
    }
    if (vertexBuffer) gl.deleteBuffer(vertexBuffer);
    if (normalBuffer) gl.deleteBuffer(normalBuffer);
    vertexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    normalBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);
    vertexCount = triangles * 3;
    zoom = 1;
    angleX = -.25;
    angleY = .4;
    cadStatus.textContent = 'Ready to rotate';
    draw();
  } catch {
    if (token !== loadToken) return;
    vertexCount = 0;
    cadStatus.textContent = 'Could not display model; download the STL instead.';
    draw();
  }
}

cadSearch.addEventListener('input', renderList);
cadFilters.forEach(button => button.addEventListener('click', () => {
  activeFilter = button.dataset.cadFilter;
  cadFilters.forEach(item => {
    const active = item === button;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  renderList();
}));

fetch('vtol/cad/models.json').then(response => {
  if (!response.ok) throw new Error('Catalog unavailable');
  return response.json();
}).then(data => {
  models = data;
  const initial = models.find(model => model.name === 'Assem3.STL') || models[0];
  if (initial) selectModel(initial);
  else cadCount.textContent = 'No models available';
}).catch(() => {
  cadCount.textContent = 'Catalog unavailable';
  cadStatus.textContent = 'Download the full archive instead.';
});
