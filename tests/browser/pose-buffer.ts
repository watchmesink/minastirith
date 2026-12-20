import type { Page } from '@playwright/test';
import { poseGLSL,rigGLSL } from '../../src/renderer/pose';

// Read positions after the real vertex shader has posed the mesh. The
// readback and the comparisons remain in the disposable browser context.
export async function poseBuffer(page:Page,probe:number[],pigments?:number[],lips?:number[]){
  if(pigments&&pigments.length*7!==probe.length)throw Error('Missing pigment tags for the pose probe');
  if(lips&&lips.length*7!==probe.length*2)throw Error('Missing lip weights for the pose probe');
  return page.evaluateHandle(({rig,pose,probe,pigments,lips})=>{
    const gl=document.createElement('canvas').getContext('webgl2')!;
    const program=gl.createProgram()!;
    function compile(type:number,source:string){
      const shader=gl.createShader(type)!;
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)!);
      gl.attachShader(program,shader);
    }
    compile(gl.VERTEX_SHADER,`#version 300 es
      precision highp float;
      #define attribute in
      in vec3 position;
      uniform float instanceScale;
      uniform vec4 base;
      ${rig}
      out vec3 placed;
      void main(){
        mat4 instanceMatrix=mat4(instanceScale);
        instanceMatrix[0].xz=vec2(cos(base.w),-sin(base.w))*instanceScale;
        instanceMatrix[2].xz=vec2(sin(base.w),cos(base.w))*instanceScale;
        instanceMatrix[3]=vec4(base.xyz,1.);
        vec3 objectNormal=vec3(0.,1.,0.);
        ${pose}
        placed=joint.xyz+local+vec3(0.,bob,0.);
        gl_Position=vec4(placed,1.);
      }`);
    compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(1.);}');
    gl.transformFeedbackVaryings(program,['placed'],gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)!);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(probe),gl.STATIC_DRAW);
    for(const name of ['position','joint']){
      const i=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,name==='position'?3:4,gl.FLOAT,false,28,name==='position'?0:12);
    }
    if(pigments){
      const location=gl.getAttribLocation(program,'pigment');
      const colors=new Float32Array(pigments.length*4);
      pigments.forEach((v,i)=>{colors[i*4+3]=v;});
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,colors,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,4,gl.FLOAT,false,0,0);
    }
    if(lips){
      const location=gl.getAttribLocation(program,'lips');
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(lips),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
    }
    const out=new Float32Array(probe.length/7*3),buffer=gl.createBuffer();
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buffer);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.DYNAMIC_READ);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buffer);
    gl.enable(gl.RASTERIZER_DISCARD);
    const time=gl.getUniformLocation(program,'lifeTime');
    const scale=gl.getUniformLocation(program,'instanceScale');
    const root=gl.getUniformLocation(program,'base');
    const gait=gl.getAttribLocation(program,'gait'),costume=gl.getAttribLocation(program,'costume');
    const attention=gl.getAttribLocation(program,'attention');
    const hatBlock=gl.getAttribLocation(program,'hatBlock');
    return (t:number,phase:number,speed:number,stride:number,action:number,slope=0,instanceScale=1,
            focus:[number,number,number,number]=[0,0,0,0],base:[number,number,number,number]=[0,0,0,0],hat=0)=>{
      gl.uniform1f(scale,instanceScale);
      gl.uniform4f(root,...base);
      gl.vertexAttrib4f(gait,phase,speed,stride,action);
      gl.vertexAttrib4f(costume,1,1,1,slope);
      gl.vertexAttrib4f(attention,...focus);
      gl.vertexAttrib1f(hatBlock,hat);
      gl.uniform1f(time,t);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS,0,probe.length/7);
      gl.endTransformFeedback();
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
      if(gl.getError()!==gl.NO_ERROR)throw Error('Transform feedback failed');
      return out;
    };
  },{rig:rigGLSL,pose:poseGLSL,probe,pigments,lips});
}
