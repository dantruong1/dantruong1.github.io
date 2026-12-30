import React, {useEffect,useRef,useState} from 'react';
import {Pause,Play,Volume2,VolumeX,Maximize2,Minimize2} from 'lucide-react';
import {paint} from './forest';

export default function ForestHeader({isPlaying,toggleLofi}){
 const root=useRef(null),image=useRef(null),surface=useRef(null);
 const [src,setSrc]=useState('');
 const [playing,setPlaying]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [visible,setVisible]=useState(true);
 const [wide,setWide]=useState(false);
 const [available,setAvailable]=useState(true);
 const resumeAfter=useRef(0);
 const elapsed=useRef(0),renderer=useRef(null);
 useEffect(()=>{
   const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));
   observer.observe(root.current);
   // Hold the last full-resolution frame through touchpad inertia and reversals.
   const scrolling=()=>{resumeAfter.current=performance.now()+160;};
   window.addEventListener('scroll',scrolling,{passive:true});
   const change=()=>setWide(document.fullscreenElement===root.current);
   const escape=e=>{if(e.key==='Escape')setWide(false);};
   document.addEventListener('fullscreenchange',change);
   document.addEventListener('keydown',escape);
   return ()=>{
    observer.disconnect();
    window.removeEventListener('scroll',scrolling);
    document.removeEventListener('fullscreenchange',change);
    document.removeEventListener('keydown',escape);
   };
 },[]);
 useEffect(()=>{
   if(!src)return;
   const canvas=surface.current;
   const drawing=paint(canvas,image.current);
   renderer.current=drawing;
   canvas.style.opacity='0';
   setAvailable(Boolean(drawing));
   const lost=()=>{canvas.style.opacity='0';setAvailable(false);};
   canvas.addEventListener('webglcontextlost',lost);
   return ()=>{canvas.removeEventListener('webglcontextlost',lost);drawing?.dispose();};
 },[src]);
 useEffect(()=>{
   const drawing=renderer.current;
   if(!drawing||!visible||!available)return;
   let frame,last=performance.now();
   function draw(){
     const canvas=surface.current;
     if(!canvas)return;
     drawing.draw(elapsed.current);
     if(canvas.style.opacity!=='1')canvas.style.opacity='1';
   }
   function tick(now){
    if(now<resumeAfter.current){
     last=now;
    }else if(now-last>=1000/25){
     elapsed.current+=Math.min(100,now-last)/1000;last=now;draw();
    }
    frame=requestAnimationFrame(tick);
   }
   // Re-entering the viewport should reuse the canvas unless its size changed.
   const canvas=surface.current;
   const resize=new ResizeObserver(()=>{
     const w=canvas.clientWidth,h=canvas.clientHeight;
     const density=Math.min(devicePixelRatio,3840/w,2160/h);
     if(canvas.style.opacity!=='1'||canvas.width!==Math.round(w*density)||canvas.height!==Math.round(h*density))draw();
   });
   resize.observe(canvas);
   if(playing)frame=requestAnimationFrame(tick);
   return ()=>{cancelAnimationFrame(frame);resize.disconnect();};
 },[src,playing,visible,available,wide]);
 async function expand(){
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(wide)setWide(false);
   else if(root.current.requestFullscreen){
     try{await root.current.requestFullscreen();}catch{setWide(true);}
   }else setWide(true);
 }
 const controls=[
  ...(available?[[playing?'Pause animation':'Play animation',playing?Pause:Play,()=>setPlaying(v=>!v)]]:[]),
  [isPlaying?'Pause forest lo-fi':'Play forest lo-fi',isPlaying?Volume2:VolumeX,toggleLofi],
  [wide?'Exit fullscreen':'View fullscreen',wide?Minimize2:Maximize2,expand]
 ];
 return <section aria-label="Forest workspace" ref={root}
   className={wide?'fixed inset-0 z-[1000] flex items-center justify-center bg-black':'relative mb-6 overflow-hidden rounded-cozy-lg shadow-cozy'}>
  <div className={wide?'relative aspect-video w-full max-w-[177.77vh]':'relative aspect-video sm:aspect-[2.7] lg:aspect-[3.55] bg-[#253320]'}>
   <img ref={image} src="images/cozy/forest.webp" srcSet="images/cozy/forest.webp 1440w, images/cozy/forest-4k.webp 3840w"
     sizes={wide?'3840px':'(max-width: 639px) 100vw, (min-width: 1360px) 1296px, 100vw'}
     onLoad={e=>setSrc(e.currentTarget.currentSrc)} alt="A sunlit desk overlooking the forest, with a programmer wearing headphones" className="absolute inset-0 h-full w-full object-cover"/>
   <canvas ref={surface} aria-hidden="true" className="absolute inset-0 w-full h-full opacity-0 pointer-events-none"/>
  </div>
  <div className="absolute bottom-2 right-2 sm:bottom-4 sm:right-4 flex rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md p-0.5">
   {controls.map(([title,Icon,action])=><button key={title.split(' ').pop()} type="button" onClick={action} aria-label={title} title={title} className="grid place-items-center rounded-full w-10 h-10 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white">
    <Icon size={17} strokeWidth={1.8}/>
   </button>)}
  </div>
 </section>;
}
