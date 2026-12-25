// Draw at the actual banner ratio so the sun and trees keep their proportions.
function printLandscape(canvas, month, dark) {
  let seed = 18934 + month;
  const random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
  const ratio = Math.min(devicePixelRatio, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  const g = canvas.getContext('2d', {willReadFrequently:true});
  const w = rect.width * 200 / rect.height;
  g.scale(canvas.width / w, canvas.height / 200);
  const gradient = (y, end, a, b) => {
    const grad = g.createLinearGradient(0,y,0,end);
    grad.addColorStop(0,a); grad.addColorStop(1,b);
    return grad;
  };
  const fill = (color,x,y,dx,dy) => {g.fillStyle=color;g.fillRect(x,y,dx,dy)};
  const path = (color, points) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x,y]) => g.lineTo(x,y));
    g.closePath();g.fill();
  };
  const tone = (day, night) => dark ? night : day;
  fill(gradient(0,145,tone('#f1eadb','#101d36'),tone('#fcede0','#687aa1')),0,0,w,200);
  const sx = w * .695, sy = 81, horizon = 142;
  if (dark) {
    // Keep the same mountain and tree silhouettes when the theme changes.
    const terrainSeed = seed;
    for(let i=0;i<w*.13;i++) {
      const x=random()*w, y=random()*98, radius=.3+random()**4;
      g.fillStyle='#e6f0ffa8';
      g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill();
    }
    seed = terrainSeed;
    const glow=g.createRadialGradient(sx,sy,33,sx,sy,115);
    glow.addColorStop(0,'#ffedc740');glow.addColorStop(1,'#ffedc700');
    fill(glow,0,0,w,200);
  }
  g.fillStyle = dark ? gradient(44,115,'#fff8dd','#f1d4a9') : gradient(32,126,'#ec5032','#f88a53');
  g.beginPath();g.arc(sx,sy,dark?37:49,0,Math.PI*2);g.fill();
  for (let n=0;n<50;n++) {
    const y = 54+random()*70;
    fill(tone('#fff4dc55','#ceddf519'),random()*w,y,random()*180,random()*1.6);
  }
  function pine(x,y,h,color) {
    const t=x+(random()-.5)*.07*h;
    fill(color,x-h*.012,y-h*.78,h*.024,h*.8);
    for(let i=0; i<9;i++){
      const l=i*.085, a=(.024+l*.134)*h;
      const mid=x+(t-x)*(1-l), top=y-(1-l)*h;
      path(color,[[mid,top],[mid-a*(.55+random()*.65),top+h*.2],
        [mid-a*.3,top+h*.17],[mid,top+h*.23],[mid+a*.35,top+h*.17],
        [mid+a*(.55+random()*.65),top+h*.2]]);
    }
  }
  function ridge(profile, color, rough, trees=0) {
    const edge=[];
    let j=1;
    const phase = random()*100;
    for(let x=profile[0][0]*w; x<=profile.at(-1)[0]*w; x+=.85){
      while(x>profile[j][0]*w && j<profile.length-1) j++;
      const [a,b]=profile[j-1], [c,d]=profile[j];
      const f=(x/w-a)/(c-a);
      const p=x+phase;
      const y=b+(d-b)*f+rough*(Math.sin(p*.065)*2+Math.cos(p*.18)*1.2+Math.sin(p*.41)*.7+(random()-.5)*2);
      edge.push([x,y]);
      if(trees && random()<.55)pine(x,y+2,trees*(.25+random()*.8),color);
    }
    path(color,[...edge,[edge.at(-1)[0],202],[edge[0][0],202]]);
  }
  ridge([[0,127],[.29,99],[.36,112],[.46,63],[.49,76],[.52,69],[.59,114],[.63,93],[.69,131],[.76,98],[.82,67],[.88,96],[1.01,34]],gradient(60,143,tone('#c2c7b8','#41587d'),tone('#ebe0c6','#7b8da4')),1.25);
  ridge([[0,119],[.38,121],[.44,102],[.5,119],[.57,86],[.615,110],[.63,107],[.685,139],[.73,128],[.815,76],[.84,81],[.91,46],[1.01,70]],gradient(70,145,tone('#88a6a1','#2b4165'),tone('#c4cbb9','#516c8b')),1);
  ridge([[0,140],[.31,93],[.36,106],[.4,96],[.49,134],[.534,117],[.55,121],[.6,144],[.71,146],[.77,115],[.795,121],[.86,90],[.89,97],[.94,62],[1.01,30]],gradient(80,147,tone('#517c7b','#1c324e'),tone('#a3b5a7','#344e6b')),.7,4);
  fill(gradient(horizon,200,tone('#e2dcca','#536e8a'),tone('#9cbbb6','#162e43')),0,horizon,w,60);
  for(let i=0;i<w*1.4;i++){
    const y=random()*60;
    fill(random()>.45?tone('#fff5dd80','#adcaec4d'):tone('#517b7c47','#08192a55'),random()*w,horizon+y,random()*45,random()*1.15);
  }
  for(let i=0;i<120;i++){
    const y=random()*60;
    fill(random()>.65?tone('#ffa16299','#e2bb8b80'):tone('#fff0c6bb','#fff3cf8a'),sx+(random()-.5)*(35+y*.96)-12,horizon+y,random()*31,random()*1.3);
  }
  function shore(profile, color, trees, base) {
    g.save();g.beginPath();g.rect(0,0,w,base);g.clip();
    ridge(profile,color,.45,trees);
    g.restore();
    for(let i=0;i<240;i++) {
      fill(color+'63', w*(profile[0][0]+random()*(profile.at(-1)[0]-profile[0][0]))-15,base+random()**3*9,random()*31,.8);
    }
  }
  shore([[.79,157],[.86,130],[.895,119],[.94,95],[1.01,84]],tone('#376466','#142942'),11,156);
  shore([[0,144],[.33,136],[.395,115],[.46,139],[.51,143],[.535,155],[.61,164]],tone('#48716c','#1a3047'),10,163);
  shore([[.845,187],[.89,170],[.935,158],[.97,139],[1.01,132]],tone('#183f41','#0c1a2c'),18,185);
  for(let i=0;i<45;i++) {
    const f=random();
    pine(w*(.875+f*.13),182-f*40, (18+random()*92)*(f+.12), tone('#183f41','#0c1a2c'));
  }
  pine(w*.96,162,132,tone('#163b3d','#0c1828'));
  pine(w*.946,163,91,tone('#173c3e','#0b1828'));
  ridge([[0,210],[.35,210],[.43,189],[.5,195],[.54,205],[.81,210],[.9,195],[.96,180],[1.01,174]],tone('#15393a','#0a1723'),.6,4);
  // A small sailboat and wake
  const bx=w*.753;
  fill(tone('#344d4a','#111a25'),bx,132,1,36);
  path(tone('#fffae9','#d2dae1'),[[bx-1,134],[bx-1,165],[bx-16,165]]);
  path(tone('#fff4db','#c0cddc'),[[bx+2,141],[bx+2,165],[bx+12,165]]);
  path(tone('#273f3e','#0d1925'),[[bx-18,167],[bx+16,167],[bx+11,171],[bx-13,171]]);
  fill(tone('#fff2dbaa','#c5d3e666'),bx-18,171,67,1);
  for(const [x,y,s] of [[.553,45,1],[.573,33,.76],[.592,43,.56],[.61,29,.48],[.565,56,.44]]){
    g.save();g.translate(w*x,y);g.scale(s,s);
    g.fillStyle=tone('#314442','#111e33');g.fill(new Path2D('M-10 -4 Q-3 -4 0 0 Q4 -5 11 -5 Q4 -3 0 3 Q-3 -1 -10 -4'));g.restore();
  }
  const mist=g.createLinearGradient(w*.19,0,w*.545,0);
  mist.addColorStop(0,tone('#f8f4ea','#17222e'));mist.addColorStop(.34,tone('#f8f4eaf5','#17222ef5'));mist.addColorStop(1,tone('#f8f4ea00','#17222e00'));
  fill(mist,0,0,w,200);
  const image=g.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<image.data.length;i+=4) {
    const noise=(random()+random()-1)*(6+11*Math.min(1,(i/4%canvas.width)/canvas.width*1.6));
    for(let j=0;j<3;j++)image.data[i+j]+=noise;
  }
  g.putImageData(image,0,0);
}
