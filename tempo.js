// Measure periodicity of note attacks, with separate low, middle and high bands.
function estimate(a,sr){
 const hz=200, hop=Math.round(sr/hz), length=Math.floor(a.length/hop)
 if(length<6*hz)return null
 let env=new Float64Array(length),lo=0,mid=0,previous=[0,0,0]
 const lowK=1-Math.exp(-2*Math.PI*160/sr),highK=1-Math.exp(-2*Math.PI*1700/sr)
 for(let i=0;i<length;i++){
  let e=[0,0,0]
  for(let j=i*hop;j<(i+1)*hop;j++){
   let x=a[j];lo+=lowK*(x-lo);mid+=highK*(x-mid)
   e[0]+=lo*lo;e[1]+=(mid-lo)**2;e[2]+=(x-mid)**2
  }
  for(let k=0;k<3;k++){
   let v=Math.log1p(1000*Math.sqrt(e[k]/hop))
   env[i]+=Math.max(0,v-previous[k]);previous[k]=v
  }
 }
 let y=new Float64Array(length),power=0
 for(let i=10;i<length-10;i++){
  let local=0
  for(let j=-10;j<=10;j++)local+=env[i+j]
  y[i]=Math.max(0,(env[i-1]+2*env[i]+env[i+1])/4-local/21)
  power+=y[i]*y[i]
 }
 if(power<.1)return null
 let scores=new Float64Array(905)
 for(let lag=48;lag<scores.length;lag++){
  let sum=0
  for(let i=lag;i<length;i++)sum+=y[i]*y[i-lag]
  scores[lag]=sum/power
 }
 const at=x=>{let i=Math.round(x),d=x-i;return scores[i]+.5*d*(scores[i+1]-scores[i-1]+d*(scores[i+1]+scores[i-1]-2*scores[i]))}
 let best=0,bpm=0
 for(let i=550;i<=2100;i++){
  let t=600*sr/hop/i
  let v=(at(t)+.55*at(t*2)+.32*at(t*3)+.22*at(t*4))*(1-.055*Math.abs(Math.log2(i/1150)))
  if(v>best){best=v;bpm=i/10}
 }
 if(bpm<=70&&at(20*sr/hop/bpm)>.84*at(60*sr/hop/bpm))bpm*=3
 if(bpm<=105&&at(30*sr/hop/bpm)>.88*at(60*sr/hop/bpm))bpm*=2
 if(best<.16)return null
 return Math.abs(bpm-Math.round(bpm))<.24?Math.round(bpm):bpm
}
if(typeof self!=='undefined')self.onmessage=({data})=>self.postMessage(estimate(data.a,data.sr))
else module.exports=estimate
