'use strict';
document.getElementById('year').textContent = new Date().getFullYear();
const sketches = [...document.querySelectorAll('[data-sketch]')];
const codeContent = document.getElementById('code-content');
const codeStatus = document.getElementById('code-status');
let codeToken = 0;
async function selectSketch(button) {
  const token = ++codeToken;
  sketches.forEach(item => { const active = item === button; item.classList.toggle('active', active); item.setAttribute('aria-selected', String(active)); item.tabIndex = active ? 0 : -1; });
  const name = button.dataset.sketch;
  document.getElementById('code-name').textContent = name + '.ino';
  document.getElementById('download-code').href = 'snake-robot/code/' + name + '.ino';
  codeStatus.textContent = '';
  codeContent.textContent = 'Loading sketch…';
  try { const response = await fetch('snake-robot/code/' + name + '.ino'); if (!response.ok) throw new Error('Sketch unavailable'); const source = await response.text(); if (token === codeToken) codeContent.textContent = source; }
  catch { if (token === codeToken) codeContent.textContent = 'Could not load this sketch. Use the download link above.'; }
}
sketches.forEach((button, index) => { button.addEventListener('click', () => selectSketch(button)); button.addEventListener('keydown', event => { if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return; event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? sketches.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + sketches.length) % sketches.length; sketches[next].focus(); selectSketch(sketches[next]); }); });
selectSketch(sketches[0]);
document.getElementById('copy-code').addEventListener('click', async () => { try { await navigator.clipboard.writeText(codeContent.textContent); codeStatus.textContent = 'Code copied.'; } catch { codeStatus.textContent = 'Select the code above to copy it.'; } });
const parts = [...document.querySelectorAll('[data-model]')];
const canvas = document.getElementById('stl-viewer');
const modelStatus = document.getElementById('model-status');
const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
let vertexBuffer = null, normalBuffer = null, count = 0, angleX = -.25, angleY = .4, zoom = 1, draw = () => {};
if (!gl) modelStatus.textContent = '3D viewer unavailable; download the STL files.';
else {
  const vert = 'attribute vec3 position; attribute vec3 normal; uniform mat3 rotation; uniform float aspect; uniform float zoom; varying float light; void main(){vec3 p=rotation*position; vec3 n=normalize(rotation*normal); light=0.4+0.6*max(0.0,dot(n,normalize(vec3(0.4,0.65,1.0)))); float distance=3.1/zoom-p.z; gl_Position=vec4(p.x*1.6/aspect,p.y*1.6,2.2-p.z,distance);}';
  const frag = 'precision mediump float; varying float light; void main(){gl_FragColor=vec4(vec3(0.27,0.49,0.22)*light+vec3(0.12,0.24,0.10),1.0);}';
  function shader(type, source) { const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s); if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  try {
    const program=gl.createProgram(); gl.attachShader(program,shader(gl.VERTEX_SHADER,vert)); gl.attachShader(program,shader(gl.FRAGMENT_SHADER,frag)); gl.linkProgram(program); if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)); gl.useProgram(program);
    const posLoc=gl.getAttribLocation(program,'position'), normalLoc=gl.getAttribLocation(program,'normal'), rotationLoc=gl.getUniformLocation(program,'rotation'), aspectLoc=gl.getUniformLocation(program,'aspect'), zoomLoc=gl.getUniformLocation(program,'zoom');
    gl.enable(gl.DEPTH_TEST); gl.clearColor(.925,.953,.914,1);
    draw = () => { const width=Math.max(1,Math.floor(canvas.clientWidth*devicePixelRatio)),height=Math.max(1,Math.floor(canvas.clientHeight*devicePixelRatio)); if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);} gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); if(!count)return; const cx=Math.cos(angleX),sx=Math.sin(angleX),cy=Math.cos(angleY),sy=Math.sin(angleY); gl.uniformMatrix3fv(rotationLoc,false,new Float32Array([cy,0,-sy, sx*sy,cx,sx*cy, cx*sy,-sx,cx*cy])); gl.uniform1f(aspectLoc,width/height);gl.uniform1f(zoomLoc,zoom);gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.enableVertexAttribArray(posLoc);gl.vertexAttribPointer(posLoc,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);gl.enableVertexAttribArray(normalLoc);gl.vertexAttribPointer(normalLoc,3,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,count); };
    window.addEventListener('resize',draw);
    let dragging=false,lastX=0,lastY=0;
    canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(!dragging)return;angleY+=(e.clientX-lastX)*.008;angleX+=(e.clientY-lastY)*.008;lastX=e.clientX;lastY=e.clientY;draw();});
    canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
    canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.min(2.2,Math.max(.65,zoom*(e.deltaY>0?.9:1.1)));draw();},{passive:false});
    canvas.tabIndex=0;canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')angleY-=.15;else if(e.key==='ArrowRight')angleY+=.15;else if(e.key==='ArrowUp')angleX-=.15;else if(e.key==='ArrowDown')angleX+=.15;else if(e.key==='+')zoom=Math.min(2.2,zoom*1.1);else if(e.key==='-')zoom=Math.max(.65,zoom*.9);else return;e.preventDefault();draw();});
    let modelToken=0;
    async function selectModel(button){const token=++modelToken;parts.forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});const name=button.dataset.model;document.getElementById('model-name').textContent=(name==='hinglock'?'HINGE LOCK':name.toUpperCase())+' / STL VIEWER';document.getElementById('model-download').href='snake-robot/models/'+name+'.stl';modelStatus.textContent='Loading model…';try{const response=await fetch('snake-robot/models/'+name+'.stl');if(!response.ok)throw new Error('File unavailable');const data=new DataView(await response.arrayBuffer());if(token!==modelToken)return;const triangles=data.getUint32(80,true);if(data.byteLength<84+triangles*50||triangles>100000)throw new Error('Invalid STL');const positions=new Float32Array(triangles*9),normals=new Float32Array(triangles*9);const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<triangles;i++){const base=84+i*50;for(let v=0;v<3;v++)for(let axis=0;axis<3;axis++){const val=data.getFloat32(base+12+v*12+axis*4,true);positions[i*9+v*3+axis]=val;min[axis]=Math.min(min[axis],val);max[axis]=Math.max(max[axis],val);normals[i*9+v*3+axis]=data.getFloat32(base+axis*4,true);}}const largest=Math.max(...max.map((v,i)=>v-min[i]));for(let i=0;i<positions.length;i++)positions[i]=(positions[i]-(min[i%3]+max[i%3])/2)/largest*2; if(vertexBuffer)gl.deleteBuffer(vertexBuffer);if(normalBuffer)gl.deleteBuffer(normalBuffer);vertexBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);gl.bufferData(gl.ARRAY_BUFFER,positions,gl.STATIC_DRAW);normalBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);gl.bufferData(gl.ARRAY_BUFFER,normals,gl.STATIC_DRAW);count=triangles*3;zoom=1;angleX=-.25;angleY=.4;modelStatus.textContent=triangles.toLocaleString()+' triangles';draw();}catch(error){modelStatus.textContent='Could not display model; download the STL instead.';count=0;draw();}}
    parts.forEach(button=>button.addEventListener('click',()=>selectModel(button)));selectModel(parts[0]);
  } catch { modelStatus.textContent='3D viewer unavailable; download the STL files.'; }
}
