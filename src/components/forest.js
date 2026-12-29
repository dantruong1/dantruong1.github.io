// Painting coordinates before the 16:9 crop. Each entry gives the twig's
// anchor, the crown bounds, and a local threshold for sunlit foliage.
const crowns = [
 [205,92,157,65,244,99,174],[219,136,157,106,264,147,158],
 [297,94,266,51,339,101,97],[305,167,276,151,341,180,155],
 [323,217,286,199,354,226,138],[386,141,354,115,398,156,166],
 [455,90,417,52,488,102,161],[508,88,489,64,549,99,130],
 [463,132,419,99,518,140,179],[487,184,434,151,518,202,174],
 [529,166,512,129,579,182,144],[621,152,579,137,646,178,144],
 [601,206,570,184,646,224,149],[685,153,663,116,720,165,143],
 [739,133,721,100,773,144,134],[804,94,780,60,866,111,113],
 [773,190,702,165,817,211,123],[849,192,817,161,874,211,112],
 [842,268,783,229,875,303,181],[926,206,896,151,959,222,160],
 [930,268,896,218,959,306,135],[65,374,38,305,90,384,152],
 [706,278,682,221,761,306,110],[187,397,154,379,210,435,149],
 [374,430,322,382,397,458,125],[566,68,548,40,633,94,130],
];

function layer(w,h,read=false){
 const element=document.createElement('canvas');
 element.width=w; element.height=h;
 return element.getContext('2d',{willReadFrequently:read});
}

// Lift connected leaf silhouettes once at source resolution. Fill only their
// footprints from nearby shaded pixels so a moving tip leaves no double image.
function separateLeaves(base,s){
 const sprites=[];
 for(const [ax,ay,left,top,right,bottom,cut] of crowns){
  const x=Math.round(left*s),y=Math.round((top-21.3)*s);
  const w=Math.floor((right-left)*s),h=Math.floor((bottom-top)*s);
  const block=base.getImageData(x,y,w,h), pixels=block.data;
  const mask=new Uint8Array(w*h),seen=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++){
   const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2];
   mask[i]=g>=cut && g-b>34 && g>=r-13 && r-b>12 ? 1:0;
  }
  const queue=new Int32Array(w*h);
  for(let start=0;start<mask.length;start++){
   if(!mask[start]||seen[start])continue;
   let n=1,l=w,r=0,u=h,d=0;
   seen[start]=1;queue[0]=start;
   for(let k=0;k<n;k++){
    const i=queue[k],a=i%w,b=Math.floor(i/w);
    l=Math.min(l,a);r=Math.max(r,a);u=Math.min(u,b);d=Math.max(d,b);
    for(const j of [i-1,i+1,i-w,i+w]){
     if(mask[j]&&!seen[j]&&Math.abs(j%w-a)<=1){queue[n++]=j;seen[j]=1;}
    }
   }
   if(l<1||u<1||r>=w-1||d>=h-1||n<7*s*s||n>450*s*s||r-l>41*s||d-u>27*s)continue;
   const sw=r-l+1,sh=d-u+1;
   const leaf=layer(sw,sh),rgba=leaf.createImageData(sw,sh);
   let closest=Infinity,px,py;
   for(let k=0;k<n;k++){
    const i=queue[k],a=i%w,b=Math.floor(i/w);
    const dist=(x+a-ax*s)**2+(y+b-(ay-21.3)*s)**2;
    if(dist<closest){closest=dist;px=a;py=b;}
    const offset=((b-u)*sw+a-l)*4;
    rgba.data.set(pixels.subarray(i*4,i*4+4),offset);
    let total=0,red=0,green=0,blue=0;
    for(const step of [-1,1,-w,w]){
     let j=i;
     while(mask[j] && j%w>0 && j%w<w-1 && j>=w && j<w*(h-1))j+=step;
     const weight=1/(1+Math.abs((i-j)/step));
     total+=weight;red+=pixels[4*j]*weight;green+=pixels[4*j+1]*weight;blue+=pixels[4*j+2]*weight;
    }
    pixels[4*i]=red/total;pixels[4*i+1]=green/total;pixels[4*i+2]=blue/total;
   }
   leaf.putImageData(rgba,0,0);
   sprites.push({img:leaf.canvas,x:(x+px)/s,y:(y+py)/s+21.3,
    dx:(l-px)/s,dy:(u-py)/s,w:sw/s,h:sh/s,phase:start*1.618,
    side:(l+r)/2<px?-1:1,coverage:n/(sw*sh)});
  }
  base.putImageData(block,x,y);
 }
 return sprites;
}

// Gusts travel across the windows. The same timing drives the light shafts.
function wind(t,x){
 const a=t-x*.004;
 return .48*Math.sin(1.54*a)+.32*Math.sin(2.77*a+.8)+.2*Math.sin(4.14*a+2);
}
const flights=[
 // start x, drift, depth limit, duration, initial progress, width
 [182,75,170,9,.32,10],[260,107,242,9.8,.75,13],[361,89,239,10.2,.11,9],
 [494,121,211,8.5,.63,12],[565,114,224,11,.26,10],[678,108,305,11.9,.84,14],
 [767,91,317,10.4,.47,11],[840,99,360,12,.05,13],[48,76,300,10,.7,10],
 [213,90,224,8.6,.53,14],[703,112,314,9.1,.19,12]
];

function falling(ctx,leaves,t){
 if(!leaves.length)return;
 ctx.save();
 ctx.beginPath();
 // Glass only. Leaves pass behind mullions and disappear above the indoor plants.
 for(const [x,w] of [[49,43],[108,29],[151,248],[414,233],[664,213],[894,66]])ctx.rect(x,42,w,334);
 ctx.clip();
 flights.forEach(([start,drift,end,duration,offset,size],i)=>{
  const f=(t/duration+offset)%1,phase=t*2.35+i*4.7;
  const x=start+drift*f+11*Math.sin(phase*.68)+3*wind(t,start);
  const y=48+(end-48)*f+3.2*Math.sin(phase*1.36);
  const leaf=leaves[i%leaves.length];
  ctx.save();
  ctx.globalAlpha=Math.min(1,f*10,(1-f)*7)*(.78+.14*Math.cos(phase));
  ctx.translate(x,y);
  ctx.rotate(.34+.88*Math.sin(phase*.68+1.5)+.31*Math.sin(phase));
  const height=size*leaf.h/leaf.w*(.34+.66*Math.abs(Math.cos(phase)));
  ctx.drawImage(leaf.img,-size/2,-height/2,size,height);
  ctx.restore();
 });
 ctx.restore();
}

function sun(ctx,t){
 ctx.save();
 ctx.globalCompositeOperation='screen';
 for(const [x,y,len,angle,width] of [[279,118,134,.86,16],[317,164,74,.83,9],[477,149,120,.74,12],[356,150,57,.69,5],[580,167,91,.72,12]]){
  const gust=wind(t,x);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(len,width);
  const light=ctx.createRadialGradient(0,0,0,0,0,1);
  light.addColorStop(0,'#ffe89c');light.addColorStop(1,'rgba(255,231,136,0)');
  ctx.globalAlpha=.115+.102*gust;
  ctx.fillStyle=light;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 ctx.restore();
 // Dappled shade on the existing sunlit bedding and floor.
 for(const [x,y,r] of [[787,404,44],[847,435,41],[918,407,33],[362,542,65],[570,534,81],[772,507,52]]){
  const gust=wind(t,x-230);
  ctx.save();ctx.translate(x+gust*4,y);ctx.rotate(-.22);ctx.scale(r,r*.36);
  const shade=ctx.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#24331a');shade.addColorStop(1,'rgba(36,51,26,0)');
  ctx.globalAlpha=.12+.1*gust;ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
}

export function paint(canvas,image){
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return null;
 // Decode the actual pixels, independent of srcset's density-adjusted naturalWidth.
 const s=image.currentSrc.includes('forest-4k')?4:1439/960;
 const base=layer(Math.round(960*s),Math.round(540*s),true);
 base.drawImage(image,0,0,base.canvas.width,base.canvas.height);
 const leaves=separateLeaves(base,s);
 const loose=leaves.filter(l=>l.w>7&&l.w<18&&l.h/l.w>.36&&l.h/l.w<.76&&l.coverage>.49);
 const still=layer(base.canvas.width,base.canvas.height);
 still.drawImage(base.canvas,0,0);
 base.canvas.width=0;
 return {
  draw(t){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   const density=Math.min(devicePixelRatio,3840/w,2160/h);
   if(canvas.width!==Math.round(w*density)||canvas.height!==Math.round(h*density)){
    canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
   }
   const fit=Math.max(canvas.width/960,canvas.height/540);
   ctx.setTransform(fit,0,0,fit,canvas.width/2-480*fit,canvas.height/2-291.3*fit);
   ctx.drawImage(still.canvas,0,21.3,960,540);
   for(const leaf of leaves){
    const gust=wind(t,leaf.x),flutter=Math.sin(t*4.5+leaf.phase);
    const angle=leaf.side*(.19*gust+.045*flutter*(.6+Math.abs(gust)));
    ctx.save();ctx.translate(leaf.x,leaf.y);ctx.rotate(angle);
    ctx.drawImage(leaf.img,leaf.dx,leaf.dy,leaf.w,leaf.h);ctx.restore();
   }
   falling(ctx,loose,t);
   sun(ctx,t);
   const phase=t*.43,offset=57*((phase-.68*Math.sin(phase))%1);
   for(const [src,dest,height] of [[offset,0,57-offset],[0,57-offset,offset]]){
    if(height>0)ctx.drawImage(still.canvas,343*s,(240.7+src)*s,74*s,height*s,343,262+dest,74,height);
   }
  },
  dispose(){still.canvas.width=0;for(const leaf of leaves)leaf.img.width=0;}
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
