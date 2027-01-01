// Visual-only math. Points in TL,TR,BR,BL order. No video, audio, network or storage side effects.
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])
export function cardQuadValid(quad){
 if(!Array.isArray(quad)||quad.length!==4||!quad.every(point))return false
 const turns=quad.map((p,i)=>cross(p,quad[(i+1)%4],quad[(i+2)%4]))
 return turns.every(v=>v>1e-8)
}
export function cardHomography(width,height,quad){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!cardQuadValid(quad))return null
 const src=[[0,0],[width,0],[width,height],[0,height]],a=[]
 for(let i=0;i<4;i++){
  const [x,y]=src[i],[u,v]=quad[i]
  a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])
 }
 for(let col=0;col<8;col++){
  let best=col;for(let r=col+1;r<8;r++)if(Math.abs(a[r][col])>Math.abs(a[best][col]))best=r
  if(Math.abs(a[best][col])<1e-10)return null
  ;[a[col],a[best]]=[a[best],a[col]]
  const scale=a[col][col];for(let c=col;c<9;c++)a[col][c]/=scale
  for(let r=0;r<8;r++)if(r!==col){const v=a[r][col];for(let c=col;c<9;c++)a[r][c]-=v*a[col][c]}
 }
 const h=a.map(r=>r[8]).concat(1)
 return h.every(Number.isFinite)&&src.every(([x,y])=>h[6]*x+h[7]*y+1>1e-6)?h:null
}
export function mapCardPoint(h,x,y){const d=h[6]*x+h[7]*y+h[8];return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]}
export function cardCssMatrix(h){if(!Array.isArray(h)||h.length!==9||!h.every(Number.isFinite))return null;return 'matrix3d('+[h[0],h[3],0,h[6],h[1],h[4],0,h[7],0,0,1,0,h[2],h[5],0,h[8]].join(',')+')'}
export function cardCoverQuad(quad,{sourceWidth,sourceHeight,viewportWidth,viewportHeight,positionX=.5,positionY=.5}={}){
 if(!cardQuadValid(quad)||quad.some(p=>p.some(v=>v<0||v>1))||![sourceWidth,sourceHeight,viewportWidth,viewportHeight].every(v=>Number.isFinite(v)&&v>0)||![positionX,positionY].every(v=>Number.isFinite(v)&&v>=0&&v<=1))return null
 const scale=Math.max(viewportWidth/sourceWidth,viewportHeight/sourceHeight),w=sourceWidth*scale,h=sourceHeight*scale
 return quad.map(([x,y])=>[x*w+(viewportWidth-w)*positionX,y*h+(viewportHeight-h)*positionY])
}
export function cardTrackAt(track,time){
 if(!Array.isArray(track)||!track.length||!Number.isFinite(time)||track.some((k,i)=>!k||!Number.isFinite(k.t)||k.t<0||i>0&&k.t<=track[i-1].t||typeof k.visible!=='boolean'||k.visible&&(!cardQuadValid(k.quad)||k.quad.some(p=>p.some(v=>v<0||v>1)))))return null
 if(time<track[0].t||time>track.at(-1).t)return null
 const i=track.findIndex(k=>k.t>=time),b=track[i]
 if(b.t===time)return b.visible?b.quad:null
 const a=track[i-1];if(!a.visible||!b.visible)return null
 const f=(time-a.t)/(b.t-a.t),q=a.quad.map((p,j)=>p.map((v,k)=>v+(b.quad[j][k]-v)*f))
 return cardQuadValid(q)?q:null
}
