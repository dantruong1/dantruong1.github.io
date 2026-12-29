// Coordinates follow the 960px reference painting before the 16:9 crop.
const fragment = `
precision highp float;
uniform sampler2D art;
uniform float t;
uniform vec2 span;
varying vec2 uv;
vec2 tex(vec2 p){return (p-vec2(0.,21.3))/vec2(960.,540.);}
float patch(vec2 p, float x,float y,float w,float h){
 return 1.-smoothstep(.38,1.,length((p-vec2(x,y))/vec2(w,h)));
}
void main(){
 vec2 p=(uv-.5)*span+vec2(480.,291.3);
 float x=p.x,y=p.y;
 float wind=sin(t*1.17+x*.017+y*.005)+.42*sin(t*2.28-y*.04+x*.008);
 float pots=patch(p,203.,240.,70.,82.)+patch(p,618.,283.,70.,46.)+
 patch(p,730.,350.,67.,34.)+patch(p,128.,437.,104.,70.)+patch(p,225.,470.,87.,66.)+
 patch(p,37.,161.,58.,170.)+patch(p,245.,332.,48.,64.);
 float rails=min(min(abs(x-99.),abs(x-144.)),min(abs(x-406.),min(abs(x-655.),abs(x-885.))));
 float top=1.-smoothstep(180.,212.,y);
 float side=smoothstep(100.,170.,abs(x-485.))*(1.-smoothstep(283.,348.,y));
 float forest=max(top,side)*smoothstep(7.,19.,rails)*smoothstep(35.,65.,y);
 float leaves=clamp(forest*.88+pots*1.9,0.,2.);
 vec2 q=p+leaves*vec2(wind+.37*sin(.104*y+t*2.1),.44*sin(t*1.8+x*.058+y*.025));
 // Scroll only the editor interior. Keep its title, sidebar and bezel still.
 if(x>343. && x<417. && y>262. && y<319.){
   float phase=t*.43;
   q.y=262.+mod(y-262.+57.*(phase-.68*sin(phase)),57.);
 }
 vec3 c=texture2D(art,tex(q)).rgb;
 float d=x-y*1.17;
 float flutter=sin(d*.045+t*.93+sin(y*.035+t*.56))*.5+.5*sin(d*.097-t*1.41+y*.027);
 float sunlight=patch(p,277.,112.,236.,171.)+patch(p,472.,150.,141.,111.);
 float shade=patch(p,843.,414.,176.,85.)+patch(p,468.,522.,391.,60.)+patch(p,797.,206.,206.,145.);
 float ray=exp(-abs(d-136.+7.*sin(t*.55))*.032)+exp(-abs(d-292.+4.*sin(t*.72))*.047);
 c*=1.+(shade*.15+forest*.09+pots*.08)*flutter+.055*sunlight*sin(t*.72);
 c+=vec3(1.,.85,.47)*sunlight*ray*(.06+.045*sin(t*.81)+.022*flutter);
 gl_FragColor=vec4(c,1.);
}`;

export function paint(canvas,image){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false});
 if(!gl) return null;
 const program=gl.createProgram();
 function attach(type,code){
   const s=gl.createShader(type);
   gl.shaderSource(s,code);
   gl.compileShader(s);
   gl.attachShader(program,s);
   gl.deleteShader(s);
 }
 attach(gl.VERTEX_SHADER,`attribute vec2 pos; varying vec2 uv;
 void main(){uv=vec2(.5)+pos*vec2(.5,-.5);gl_Position=vec4(pos,0.,1.);}`);
 attach(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null;}
 gl.useProgram(program);
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'pos');
 gl.enableVertexAttribArray(pos);
 gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const texture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,texture);
 for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
 const time=gl.getUniformLocation(program,'t');
 const span=gl.getUniformLocation(program,'span');
 return {
  draw(seconds){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const scale=Math.min(devicePixelRatio,3840/w,2160/h);
   if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
     canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   }
   gl.viewport(0,0,canvas.width,canvas.height);
   const fit=Math.max(w/960,h/540);
   gl.uniform2f(span,w/fit,h/fit);
   gl.uniform1f(time,seconds);
   gl.drawArrays(gl.TRIANGLES,0,3);
  },
  dispose(){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);}
 };
}

// A filtered noise bed and two narrow resonances make a soft wind whistle.
export function breeze(){
 const audio=new AudioContext();
 const noise=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate);
 const values=noise.getChannelData(0);
 for(let i=0;i<values.length;i++)values[i]=2*Math.random()-1;
 const source=audio.createBufferSource();
 source.buffer=noise;source.loop=true;
 const master=audio.createGain();
 master.gain.value=0;
 for(const [hz,q,volume] of [[280,.65,.58],[810,24,.09],[1250,33,.034]]){
  const filter=audio.createBiquadFilter(),level=audio.createGain();
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
  level.gain.value=volume;
  source.connect(filter).connect(level).connect(master);
  const wave=audio.createOscillator(),depth=audio.createGain();
  wave.frequency.value=.064+hz*.000052;depth.gain.value=hz*.16;
  wave.connect(depth).connect(filter.frequency);wave.start();
 }
 const swell=audio.createOscillator(),amount=audio.createGain();
 swell.frequency.value=.135;amount.gain.value=.09;
 const output=audio.createGain();
 master.connect(output).connect(audio.destination);
 output.gain.value=.21;swell.connect(amount).connect(output.gain);
 swell.start();source.start();master.gain.setTargetAtTime(1,audio.currentTime,.4);
 return {audio,stop(){master.gain.setTargetAtTime(0,audio.currentTime,.045);setTimeout(()=>audio.close(),240);}};
}
