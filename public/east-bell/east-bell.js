// First court through the east lantern. Coordinates in the illustrator's 1586 x 992 frame.
// World physics, the choice sequence and the camera remain the source of motion.
window.EastBell = function (ctx, scene) {
  const {s, p, eastDetails, motion} = ctx
  const {chicks, age, following} = scene
  const W = 1586, H = 992, X = 640/W, Y = 400/H
  const art = s.textures.get('east-art').getSourceImage()
  const clean = s.textures.get('east-clean').getSourceImage()
  const {sin, cos, min, max, abs, exp} = Math
  const clamp = u => min(1,max(0,u))
  function ramp(a,b,v) {
    const u = clamp((v-a)/(b-a))
    return u*u*(3-2*u)
  }
  const floor = x => 841*Y + (360-841*Y)*ramp(546,640,x)
  // A single monotone map for feet, companions and dash trails. These three
  // anchors correspond to the two one-way surfaces and the paving below them.
  function surface(x,y) {
    const high = 414*Y, low = 535*Y
    const base = floor(x)
    let v
    if (y < 205) v = high + y-205
    else if (y < 282) v = high + (low-high)*(y-205)/77
    else if (y < 360) v = low + (base-low)*(y-282)/78
    else v = base + y-360
    // Release the last offset as the back of a jumping sprite clears the lip.
    return v + (y-v)*ramp(640,677,x)
  }

  // Cache every stencil once, outside the animation loop and across retries.
  function texture(id,w,h,paint) {
    const key='east-bell-'+id
    if (!s.textures.exists(key)) {
      const tex=s.textures.createCanvas(key,w,h)
      const c=tex.getContext()
      c.save()
      paint(c)
      c.restore()
      tex.refresh()
    }
    return key
  }
  function image(key,depth) {
    return Feather.art(s.add.image(0,0,key).setDepth(depth))
  }
  function soften(c,w,h,dx,dy) {
    c.save()
    c.globalCompositeOperation='destination-in'
    for (const [x,y,d] of [[w,0,dx],[0,h,dy]]) {
      const g=c.createLinearGradient(0,0,x,y)
      g.addColorStop(0,'transparent')
      g.addColorStop(d/(x+y),'black')
      g.addColorStop(1-d/(x+y),'black')
      g.addColorStop(1,'transparent')
      c.fillStyle=g
      c.fillRect(0,0,w,h)
    }
    c.restore()
  }
  // The same empty scenery used by the stonework. The character painting
  // stays out of this layer so the birds and swinging bell only draw once.
  Feather.art(s.add.rectangle(0,-900,640,1500,0x07111f,1).setOrigin(0).setDepth(2.1))
  image('east-clean',2.11).setOrigin(0).setDisplaySize(640,400)

  // The existing paving slopes down at the exit. Carry the scenery down
  // to that edge so the straight floor in the illustration cannot show above it.
  const joinX=Math.floor(546/X), joinY=632
  const join=texture('scenery-join',W-joinX,268,c=>{
    const sx=clean.width/W, sy=clean.height/H
    for (let x=joinX;x<W;x++) {
      const drop=(floor(x*X)-841*Y)/Y
      c.drawImage(clean,x*sx,joinY*sy,sx,(841-joinY)*sy,
        x-joinX,0,1,841-joinY+drop)
    }
  })
  image(join,2.12).setOrigin(0).setPosition(joinX*X,joinY*Y).setScale(X,Y)

  // The extended painting meets the old top at row 246, the bell lip at
  // row 552, and the end of the stonework at column 1177. Keep these points
  // in world space so the two layers travel together when the camera rises.
  const skyArt=s.textures.get('east-sky').getSourceImage()
  const edge=1177, horizon=246, lip=552, pathY=868
  const skyScale=414*Y/(lip-horizon)
  const bottom=Math.round(horizon+360/skyScale)
  const sky=texture('canopy',W,bottom,c=>{
    const sy=skyArt.height/H
    c.drawImage(skyArt,0,0,skyArt.width,lip*sy,0,0,W,lip)
    c.drawImage(skyArt,0,lip*sy,skyArt.width,(pathY-lip)*sy,0,lip,W,bottom-lip)
    // Only the sky and the open air east of the pillar are new. Blend
    // around the corner without drawing a second arch or changing the floor.
    c.globalCompositeOperation='destination-out'
    const margin=36, x=edge-margin, y=horizon+margin
    function fade(g,left,top,width,height) {
      g.addColorStop(0,'black')
      g.addColorStop(1,'transparent')
      c.fillStyle=g
      c.fillRect(left,top,width,height)
    }
    c.fillStyle='black'
    c.fillRect(0,y,x,bottom-y)
    fade(c.createLinearGradient(0,y,0,horizon),0,horizon,x,margin)
    fade(c.createLinearGradient(x,0,edge,0),x,y,margin,bottom-y)
    fade(c.createRadialGradient(x,y,0,x,y,margin),x,horizon,margin,margin)
    fade(c.createLinearGradient(W,0,edge+150,0),edge+150,0,W-edge-150,bottom)
    // Fade the uppermost branches into night beyond the normal jump range.
    c.globalCompositeOperation='source-atop'
    const night=c.createLinearGradient(0,0,0,84)
    night.addColorStop(0,'#07111f')
    night.addColorStop(1,'rgba(7,17,31,0)')
    c.fillStyle=night
    c.fillRect(0,0,W,84)
  })
  image(sky,2.13).setOrigin(0).setPosition(0,-horizon*skyScale).setScale(640/edge,skyScale)

  // Below the close-up, let the masonry recede into shadow.
  const base=texture('base',W,96,c=>{
    c.drawImage(clean,0,clean.height-1,clean.width,1,0,0,W,96)
    const shade=c.createLinearGradient(0,0,0,96)
    shade.addColorStop(0,'rgba(7,17,31,0)')
    shade.addColorStop(1,'#07111f')
    c.fillStyle=shade
    c.fillRect(0,0,W,96)
  })
  image(base,2.11).setOrigin(0).setPosition(0,400).setDisplaySize(640,64)

  // The painting contained the playable surfaces too. Draw only their
  // foreground outlines and the bracket that holds the swinging bell.
  function foreground(id,x,y,w,h,path) {
    const key=texture(id,w,h,c=>{
      c.translate(-x,-y)
      c.clip(new Path2D(path))
      c.drawImage(clean,0,0,W,H)
    })
    image(key,2.15).setOrigin(0).setPosition(x*X,y*Y).setScale(X,Y)
  }
  foreground('first-step',486,530,531,67,
    'M489 547 Q489 534 507 534 L997 534 Q1013 534 1013 544 L1012 562 L996 569 L990 592 L511 592 L505 567 L489 562 Z')
  foreground('bell-step',1064,410,522,72,
    'M1067 427 L1090 414 L1586 414 V478 H1091 L1084 450 L1067 446 Z')
  foreground('bell-frame',1252,122,254,294,
    'M1260 414 L1270 372 L1281 370 L1281 250 L1266 244 L1263 218 L1287 213 Q1305 161 1364 139 L1379 127 L1395 138 Q1459 162 1474 214 L1495 219 L1493 246 L1482 250 L1482 370 L1493 375 L1501 414 L1426 414 L1438 369 L1444 367 L1444 249 L1433 241 L1433 220 Q1419 187 1388 179 L1393 195 L1381 201 L1367 197 L1369 178 Q1331 190 1311 218 L1318 220 L1314 245 L1306 250 L1306 369 L1318 373 L1327 414 Z')
  const paving=texture('paving',W,220,c=>{
    c.drawImage(clean,0,-838,W,H)
    for (let x=Math.floor(546/X);x<W;x++) {
      const drop=(floor(x*X)-841*Y)/Y
      c.clearRect(x,0,1,220)
      c.drawImage(clean,x*clean.width/W,838*clean.height/H,clean.width/W,
        (H-838)*clean.height/H,x,drop,1,H-838)
    }
  })
  image(paving,2.16).setOrigin(0).setPosition(0,838*Y).setScale(X,Y)

  // The valley sits behind the gate, flyover, hazard warnings and people.
  // Its western edge is under the existing tapered canopy. The eastern sky
  // dissolves beyond the lantern, before the next climbing section.
  const roadEnd=2880
  const steps=ctx.ledges.filter(a=>a.height===24 && a.x>640)
  const overShaft=x=>!s.enteredSecret && x>1528 && x<1620
  const panorama=s.textures.get('east-valley').getSourceImage()
  const farLeft=640, farWidth=roadEnd-farLeft
  const valley=[]
  for(let i=0;i<2;i++) {
    const key=texture('valley-'+i,1120,840,c=>{
      c.translate(-1120*i,0)
      c.drawImage(panorama,0,0,farWidth,724)
      const night=c.createLinearGradient(0,0,0,840)
      night.addColorStop(0,'#07111f')
      night.addColorStop(.23,'rgba(7,17,31,0)')
      night.addColorStop(.64,'rgba(7,17,31,.08)')
      night.addColorStop(.86,'#081c32')
      night.addColorStop(1,'#07111f')
      c.fillStyle=night
      c.fillRect(0,0,farWidth,840)
      c.globalCompositeOperation='destination-in'
      for(const [x,y,dx,dy] of [[farWidth,0,-218,0],[0,0,0,85],[0,840,0,-85]]) {
        const fade=c.createLinearGradient(x,y,x+dx,y+dy)
        fade.addColorStop(0,'transparent')
        fade.addColorStop(1,'black')
        c.fillStyle=fade
        c.fillRect(0,0,farWidth,840)
      }
    })
    valley.push(image(key,-6).setOrigin(0).setPosition(farLeft+1120*i,-300))
  }

  // Reflect the ends of the painted stone strip at tile boundaries.
  // Split the paving around the actual opening rather than painting over it.
  const stones=texture('road-stone',800,124,c=>{
    for(let side=0;side<2;side++) {
      c.save()
      if(side) { c.translate(800,0); c.scale(-1,1) }
      c.drawImage(skyArt,1186*skyArt.width/W,868*skyArt.height/H,
        400*skyArt.width/W,124*skyArt.height/H,0,0,400,124)
      c.restore()
    }
  })
  function pave(from,to) {
    for(let x=from;x<to;x+=320) {
      const width=min(320,to-x)
      const key=x+width===roadEnd ? texture('road-end',Math.round(width*2.5),124,c=>{
        const fade=c.createLinearGradient(0,0,width*2.5,0)
        fade.addColorStop(0,'black')
        fade.addColorStop(1,'transparent')
        c.drawImage(s.textures.get(stones).getSourceImage(),0,0)
        c.globalCompositeOperation='destination-in'
        c.fillStyle=fade
        c.fillRect(0,0,width*2.5,124)
      }):stones
      image(key,2.17).setOrigin(0).setPosition(x,360).setScale(.4,.45)
        .setCrop(0,0,Math.round(width*2.5),124)
    }
  }
  pave(640,1528)
  if(s.enteredSecret) pave(1528,1620)
  pave(1620,roadEnd)
  // Wind-blown layers are independent of the stone and collision geometry.
  const haze=texture('valley-mist',512,96,c=>{
    for(let i=0;i<15;i++) {
      c.save()
      c.translate(98+(i*151)%316,37+(i*41)%25)
      c.scale(85+i%4*5,16+i%7*3)
      const fog=c.createRadialGradient(0,0,0,0,0,1)
      fog.addColorStop(0,'#96dfff36')
      fog.addColorStop(1,'#68bfff00')
      c.fillStyle=fog
      c.fillRect(-1,-1,2,2)
      c.restore()
    }
  })
  const wisps=Array.from({length:9},(_,i)=>{
    const x=812+i*232, y=215+i*47%122
    const node=image(haze,-1.5).setDisplaySize(345+i%3*46,55+i%4*9)
    return {x,y,node}
  })
  // Each terrace has a distinct profile. Sample the painted arches, ivy
  // and broken stone directly from the bell illustration at load time.
  const profiles=[
    [2,53,0, .25], [1,62,1,-.31], [3,49,2,.17], [2,44,3,-.18],
    [3,59,0,-.38], [1,42,3,.29], [2,68,1,-.12]
  ]
  function terrace(a,i) {
    i=i%profiles.length
    const [arches,depth,style]=profiles[i]
    const w=a.width*2,h=depth*2
    const key=texture('terrace-'+i+'-'+w,w,h,c=>{
      const sample=(x,y,sw,sh,l,t,dw,dh)=>{
        c.drawImage(skyArt,x*skyArt.width/W,y*skyArt.height/H,
          sw*skyArt.width/W,sh*skyArt.height/H,l,t,dw,dh)
      }
      const bay=(w-24)/arches
      for(let j=0;j<arches;j++) {
        c.save()
        c.translate(12+bay*j,22)
        const foot=h-22-(style===3?j*12:0)
        const arch=new Path2D()
        arch.moveTo(0,0);arch.lineTo(bay,0)
        arch.lineTo(bay,foot);arch.lineTo(bay-9,foot-5)
        arch.bezierCurveTo(bay-12,foot*.53,bay*.77,foot*.32,bay/2,foot*.24)
        arch.bezierCurveTo(bay*.23,foot*.32,12,foot*.53,9,foot-5)
        arch.lineTo(0,foot);arch.closePath()
        c.clip(arch)
        sample(j%2?952:860,585,93,90,0,0,bay,foot)
        const shade=c.createLinearGradient(0,0,0,foot)
        shade.addColorStop(0,'#05111c00')
        shade.addColorStop(1,'#061c36ab')
        c.fillStyle=shade
        c.fillRect(0,0,bay,foot)
        c.restore()
      }
      c.save()
      c.beginPath()
      c.moveTo(0,9);c.lineTo(7,3);c.lineTo(w-6,3);c.lineTo(w,8)
      c.lineTo(w-3,25);c.lineTo(w-16,28);c.lineTo(w-22,36)
      c.lineTo(17,36);c.lineTo(12,27);c.lineTo(1,23);c.closePath();c.clip()
      if(i%2){c.translate(w,0);c.scale(-1,1)}
      if(style===1) sample(803,550,352,48,0,0,w,36)
      else if(style===3) sample(1190,866,382,44,0,0,w,36)
      else sample(370+i*6,638,330,46,0,0,w,36)
      c.restore()
      if(i===2 || i===6) {
        const gold=c.createLinearGradient(0,0,w,0)
        gold.addColorStop(0,'#875934')
        gold.addColorStop(.5,'#ffe5a1')
        gold.addColorStop(1,'#ba7837')
        c.fillStyle=gold
        c.fillRect(12,22,w-24,2)
        for(const x of [20,w/2,w-20]) {
          c.save();c.translate(x,23);c.rotate(Math.PI/4)
          c.fillRect(-6,-6,12,12);c.fillStyle='#17466a';c.fillRect(-3,-3,6,6);c.restore()
          c.fillStyle=gold
        }
      }
    })
    const stone=image(key,2.19).setOrigin(.5,3/h).setPosition(a.x,a.y-12).setScale(.5)
    if(a.y>400)stone.setTint(0x79dfef)
    else if(a.x>8800)stone.setTint(0xffdaaf)
  }
  steps.forEach(terrace)

  // Only the open route shows the recessed shaft. The sealed route already
  // has a physical floor and receives the same continuous paving as the road.
  if(!s.enteredSecret) {
    const mouth=texture('shaft-mouth',230,500,c=>{
      const deep=c.createLinearGradient(0,0,0,500)
      deep.addColorStop(0,'#123955')
      deep.addColorStop(.22,'#061a31')
      deep.addColorStop(.86,'#010913')
      deep.addColorStop(1,'#061121')
      c.fillStyle=deep;c.fillRect(0,0,230,500)
      for(const side of [0,1]) {
        c.save()
        if(side){c.translate(230,0);c.scale(-1,1)}
        for(let k=0;k<6;k++) {
          const w=36-k*4
          c.drawImage(skyArt,1109*skyArt.width/W,679*skyArt.height/H,
            51*skyArt.width/W,116*skyArt.height/H,0,k*86,w,87)
          c.fillStyle='rgba(1,11,24,'+(.16+k*.14)+')'
          c.fillRect(0,k*86,w,87)
        }
        c.drawImage(skyArt,1094*skyArt.width/W,551*skyArt.height/H,
          70*skyArt.width/W,45*skyArt.height/H,0,0,53,34)
        c.restore()
      }
      const glow=c.createRadialGradient(115,90,0,115,90,105)
      glow.addColorStop(0,'#44dfff52');glow.addColorStop(1,'#40bfff00')
      c.fillStyle=glow;c.fillRect(0,0,230,204)
      c.lineWidth=4
      for(let i=0;i<3;i++) {
        c.strokeStyle=['#ffdf91','#a1dabe','#60a8b2'][i]
        c.beginPath();c.moveTo(96,22+i*20);c.lineTo(115,34+i*20)
        c.lineTo(134,22+i*20);c.stroke()
      }
    })
    image(mouth,2.18).setOrigin(0).setPosition(1528,360).setScale(.4)
  }
  // Wind in the first courtyard. Each pose is drawn from rooted curves
  // once, so motion never moves the painted stone, the camera or a collider.
  function makeBreeze() {
    const frames=40
    const atlas=texture('breeze',1024,1024,c=>{
      function paint(path,fill) {
        c.fillStyle=fill
        c.fill(path)
      }
      function leaf(x,y,angle,length,turn,light) {
        c.save()
        c.translate(x,y)
        c.rotate(angle)
        c.scale(turn*length/40,length/40)
        const blade=new Path2D('M0 0 Q-10 11 -5 23 Q-2 31 0 40 Q1 33 5 25 Q11 13 0 0Z')
        const body=c.createLinearGradient(-6,0,6,0)
        body.addColorStop(0,'#142e31')
        body.addColorStop(.46,light?'#6e7732':'#405433')
        body.addColorStop(.52,light?'#c4a43b':'#84913c')
        body.addColorStop(1,light?'#8e8835':'#465932')
        c.strokeStyle='#102b32'
        c.lineWidth=1.7
        c.stroke(blade)
        paint(blade,body)
        paint(new Path2D('M1 2 Q10 14 4 25 Q7 15 1 2'),light?'#ffdb71':'#a1a852')
        paint(new Path2D('M0 1 Q-2 12 0 34 Q-1 12 1 3'),'#273b2c')
        c.restore()
      }
      for (let k=0;k<frames;k++) {
        const wind=2*k/(frames-1)-1
        const col=(k%10)*100, row=Math.floor(k/10)
        c.save()
        c.translate(col+50,row*190+3)
        const bend=u=>wind*22*u*u+2.6*sin(u*5)
        const height=144-3*wind*wind
        c.beginPath()
        c.moveTo(0,0)
        for(let j=1;j<=20;j++) c.lineTo(bend(j/20),height*j/20)
        c.lineWidth=1.8
        c.strokeStyle='#243832'
        c.stroke()
        c.lineWidth=.6
        c.strokeStyle='#998043'
        c.stroke()
        for(let j=10;j>=0;j--){
          const u=j/10, side=j===10?0:j%2?-1:1
          const angle=side*(.43-.14*u)-wind*(.12+.18*u)
          const turn=.84+.15*cos(wind*2+j*2.5)
          leaf(bend(u),height*u,angle,37+4*sin(j*4),turn,side<0||j===10)
        }
        c.restore()
        // Each blade bends from its own fixed root. The short blades
        // resist the breeze more than the longer ones.
        c.save()
        c.translate(col+50,760+row*58+54)
        for (let j=0;j<9;j++) {
          const side=(j%2?1:-1)*(1-j/9)
          const root=side*7, len=24+15*sin(j*1.87+1)
          const lean=side*24+wind*len*.39
          const tip=root+lean, high=-len+Math.abs(lean)*.24
          const mid=root+lean*.29, midY=-len*.9
          const blade=new Path2D()
          blade.moveTo(root-2,0)
          blade.quadraticCurveTo(mid-3,midY,tip,high)
          blade.quadraticCurveTo(mid+2,midY+1,root+2,0)
          const color=c.createLinearGradient(0,0,0,high)
          color.addColorStop(0,'#233b33')
          color.addColorStop(.55,j%2?'#657638':'#909039')
          color.addColorStop(1,j%3?'#f2c756':'#c5bf63')
          paint(blade,color)
          c.strokeStyle='rgba(255,221,120,.79)'
          c.lineWidth=.85
          c.beginPath()
          c.moveTo(root,0)
          c.quadraticCurveTo(mid+1,midY,tip,high)
          c.stroke()
        }
        c.restore()
      }
      for(let j=0;j<2;j++){
        const x=20+j*36, glow=c.createRadialGradient(x,1008,0,x,1008,15)
        glow.addColorStop(0,'#fffde2')
        glow.addColorStop(.085,j?'#cef3ff':'#ffe298')
        glow.addColorStop(.18,j?'#9cdaff90':'#ffbe4a9c')
        glow.addColorStop(.48,j?'#8ddaff30':'#ffb22e33')
        glow.addColorStop(1,'rgba(180,200,255,0)')
        c.fillStyle=glow
        c.fillRect(x-15,993,30,30)
      }
    })
    const sheet=s.textures.get(atlas)
    if (!sheet.has('sprig0')) {
      for(let k=0;k<frames;k++) {
        const x=k%10*100, row=Math.floor(k/10)
        sheet.add('sprig'+k,0,x,190*row,100,190)
        sheet.add('grass'+k,0,x,760+58*row,100,58)
      }
      sheet.add('gold',0,4,992,32,32)
      sheet.add('blue',0,40,992,32,32)
    }
    const plants=[]
    function plant(kind,x,y,size,tint) {
      const hanging=kind==='sprig'
      const node=image(atlas,2.32).setFrame(kind+'20')
        .setOrigin(.5,hanging?3/190:54/58)
        .setPosition(x*X,y*Y).setScale(X*size,Y*size).setTint(tint)
      plants.push({node,kind,phase:x*.047+y*.029})
    }
    // Stems start inside the existing willow, trailing ivy and grassy joints.
    for(const [x,y,size,tint] of [
      [369,139,1.1,0x8bb2d0],[407,111,.91,0x98b5b4],
      [452,142,1.04,0xfff8d2],[480,99,.79,0xe9ebcf],
      [532,63,.81,0x79a2bd],[594,64,.93,0xfff6cb],[738,49,.51,0xfff5ba],
      [577,582,.72,0xb1c7ba],[911,568,.47,0xb7c8b7],[1175,466,.72,0xb6c7b0]
    ]) plant('sprig',x,y,size,tint)
    for(const [x,y,size] of [
      [104,836,.66],[546,534,.53],[586,534,.69],[858,534,.64],[945,534,.83],
      [1176,414,.53],[1226,412,.61],[1294,410,.66],[1458,410,.74],
      [1384,838,.88],[1421,844,.49]
    ]) plant('grass',x,y,size,0xfff9da)

    steps.forEach((a,i)=>{
      i=i%profiles.length
      const top=a.y-12, offset=a.width*profiles[i][3]
      plant('grass',(a.x+offset)/X,top/Y,.48+i%3*.12,0xf6edbe)
      if(i!==2) plant('sprig',(a.x-offset)/X,(top+14)/Y,.32+i%4*.08,0x92bdae)
      if(i===4 || i===6) plant('grass',a.x/X,top/Y,.44,0xe4ce96)
    })
    if(!s.enteredSecret) {
      plant('sprig',1534/X,368/Y,.42,0x8ca896)
      plant('sprig',1613/X,369/Y,.68,0x86afae)
    }
    for(const x of [678,808,1141,1193,1487,1657,1943,2138,2292,2412,2678,2701]) {
      plant('grass',x/X,360/Y,.45+(x%7)*.064,0xf2ecbe)
    }
    for(const x of [908,1945,2612]) {
      for(const dx of [-28,8,34]) plant('sprig',(x+dx)/X,(69+dx*.24)/Y,.78+dx*.005,0x9dbcc1)
    }
    // The lantern warms the stones only once this checkpoint has been saved.
    const pool=image(atlas,2.5).setFrame('gold').setBlendMode('ADD')
      .setPosition(2630,364).setDisplaySize(190,29)
    const glow=image(atlas,4.1).setFrame('gold').setBlendMode('ADD')
      .setPosition(2630,323).setDisplaySize(98,98)
    const wake=Feather.art(s.add.graphics().setDepth(2.55))
    let savedAt=s.checkpointX>=2630 ? -5000 : null
    function lantern(time) {
      const quiet=DuckWeb.gentle, lit=s.checkpointX>=2630
      if(lit && savedAt===null) savedAt=time
      const age=lit ? time-savedAt : 0
      const flame=quiet?1:.93+.045*sin(time*.005)+.025*sin(time*.011)
      const warmth=lit ? (quiet?1:.4+.6*ramp(0,520,age)) : .26
      glow.setAlpha(s.choiceMode?0:warmth*flame*.68)
      pool.setAlpha(warmth*flame*.92)
      wake.clear()
      if(s.cameras.main.scrollX<1840 || s.cameras.main.scrollX>2820)return
      const t=quiet?0:time*.002
      for(let j=0;j<5;j++) {
        const y=361+j*1.8, x=2630+sin(j*32+t)*6, w=17-j*2+3*sin(j+2*t)
        wake.lineStyle(.8,0xffdb87,warmth*(.65-.09*j)).lineBetween(x-w,y,x+w,y)
      }
      if(lit && !quiet && age<1050) {
        const u=age/1050
        wake.lineStyle(1.3,0xffdf8b,.85*(1-u)).strokeEllipse(2630,363,20+150*u,3+16*u)
      }
    }
    // A fixed pool puts most motes in the moonbeam, with a few warmer
    // ones rising from the lit stone by the bell. All coordinates are local.
    const motes=Array.from({length:30},(_,i)=>{
      const gold=i%3===0 || i>=22
      const node=image(atlas,2.46).setFrame(gold?'gold':'blue').setBlendMode('ADD')
      const size=4.8+(i*17%9)*.65
      node.setDisplaySize(size,size)
      return {node,offset:(i*.618034)%1,period:5.6+(i*13%17)*.36,
        x:i>=22?484+i*37%112:90+i*173%365, y:i>=22?167:65+i*113%254,
        rise:i>=22?69:60+i*7%84, strength:gold ? .89 : .58}
    })
    for(let i=0;i<82;i++) {
      const byLamp=i>=72
      const x=byLamp?2582+i*37%95:668+i*307%2085
      const gold=byLamp || i%4===0
      const node=image(atlas,2.46).setFrame(gold?'gold':'blue').setBlendMode('ADD')
      const size=5+i*13%7
      node.setDisplaySize(size,size)
      motes.push({node,x,y:byLamp?357:38+i*89%320,offset:i*.618034%1,
        period:4.9+i*19%37*.12,rise:byLamp?92:55+i*11%91,strength:byLamp ? .88 : gold ? .78 : .55})
    }
    return time=>{
      lantern(time)
      const view=s.cameras.main.worldView
      const moving=!DuckWeb.gentle
      const sec=time*.001
      // Move both panorama halves by the same amount. Taper to zero
      // at the two boundaries so the camera cannot uncover a seam.
      const center=view.x+view.width/2
      const travel=moving ? ramp(950,1440,center)*(1-ramp(2270,2820,center)) : 0
      const drift=Math.round((center-1720)*.074*travel)
      for(let i=0;i<valley.length;i++) valley[i].x=farLeft+1120*i+drift
      for(const {node,x,y} of wisps) {
        node.visible= x>view.left-300 && x<view.right+300
        if(!node.visible)continue
        const wind=moving ? 26*sin(sec*.18+x)+(center-x)*.125 : 0
        node.setPosition(x+wind,y+(moving?5*sin(sec*.33+x):0)).setAlpha(.51)
      }
      for(const {node,kind,phase} of plants){
        node.visible=moving && node.x>view.left-60 && node.x<view.right+60
        if(!node.visible) continue
        const u=sec-node.x*.004
        const gust=.56*sin(u*1.41)+.28*sin(u*2.35+.5)+.16*sin(sec*3.6+phase)
        const wind=kind==='grass' ? .83*gust+.17*sin(sec*4.1+phase):gust
        const frame=kind+Math.round(clamp(.5+.5*wind)*(frames-1))
        if(node.frame.name!==frame) node.setFrame(frame,false,false)
      }
      for(const m of motes){
        m.node.visible=moving && m.x>view.left-45 && m.x<view.right+45
        if(!m.node.visible) continue
        const u=(sec/m.period+m.offset)%1
        const x=m.x+23*(u-.5)+6*sin(sec*.89+m.offset*25)
        const y=m.y-u*m.rise+2.3*sin(sec*1.32+m.x)
        m.node.setPosition(x,y).setAlpha(m.strength*sin(Math.PI*u)**2*(.8+.2*sin(sec*3+m.x)))
      }
    }
  }
  const breeze=makeBreeze()

  function cut(id,x,y,w,h,path) {
    return texture(id,w,h,c=>{
      c.translate(-x,-y)
      c.clip(new Path2D(path))
      c.drawImage(art,0,0,W,H)
    })
  }
  const metal = cut('brass',1318,188,120,155,
    'M1370 194 Q1379 187 1386 194 L1385 201 Q1395 204 1393 215 Q1411 219 1414 241 Q1415 276 1429 295 L1435 309 Q1434 315 1392 317 Q1393 327 1384 330 Q1385 341 1378 340 Q1371 340 1372 330 Q1363 328 1365 317 Q1325 316 1321 309 L1326 296 Q1341 275 1343 241 Q1346 220 1364 215 Q1363 205 1372 201 Z')
  const bell=image(metal,2.6).setOrigin(.5,5/155).setPosition(1378*X,193*Y).setScale(X,Y)

  const shapes=[
    [137,677,191,167,
     'M141 787 C134 770 153 751 170 739 Q197 715 214 703 Q236 676 263 680 Q284 680 298 699 C309 692 326 694 323 705 Q320 714 311 724 C337 758 326 797 306 819 Q285 844 233 841 Q165 842 141 787 Z'],
    [364,733,95,112,
     'M390 756 Q393 748 402 744 L410 738 L416 736 L429 740 L425 742 L438 750 L435 751 Q446 762 440 784 L439 787 L456 781 L452 788 L457 787 L450 795 L454 794 L444 801 L438 806 L446 808 L452 805 L446 814 L449 813 Q441 824 431 828 L433 836 L441 840 L435 841 L421 842 L421 839 L430 837 L427 830 Q416 833 407 830 L404 841 L385 842 L390 839 L400 837 L402 829 Q388 825 384 812 L374 807 L377 806 L367 798 L372 798 L367 789 L376 792 L376 786 L383 794 L389 782 L386 777 Q379 778 375 774 L385 770 Q375 757 378 749 L390 758 Z'],
    [498,756,69,89,
     'M516 778 Q519 770 530 766 L537 759 L548 763 L545 764 L555 768 L552 769 L561 781 L559 782 L562 793 L559 790 L555 806 L563 804 L559 811 L565 809 L559 817 L563 817 L554 826 L547 831 L549 837 L555 841 L536 841 L545 837 L542 832 L529 833 L526 841 L510 842 L523 837 L524 832 Q513 830 510 819 L501 814 L505 813 L500 806 L508 808 L512 803 Q507 798 508 786 Q504 780 505 774 L515 780 Z'],
    [605,734,89,111,
     'M625 759 L634 748 L643 744 L654 737 L651 741 L665 738 L660 742 L671 745 L667 746 L679 760 L676 760 L680 768 L677 768 Q680 777 674 789 L690 784 L685 793 L689 791 L682 800 L680 805 L691 800 L686 809 L690 808 Q685 818 671 827 L669 837 L678 840 L658 842 L665 837 L663 830 Q655 832 643 830 L639 840 L622 842 L626 839 L635 837 L639 828 Q626 824 622 813 L611 806 L615 805 L608 798 L612 798 L608 788 L617 792 L624 790 Q619 783 621 770 L615 757 L627 762 Z']
  ]
  const birds=shapes.map(([x,y,w,h,path],i)=>cut('bird'+i,x,y,w,h,path))
  // Dialogue frames keep the original painted outlines and feet. The near
  // wing pivots at its shoulder, and the lower bill hinges under the smile.
  function portrait(i) {
    const [left,top,width,height,outline]=shapes[i]
    const [ex,ey,r,wx,wy,wingPath,torso]=[
      [408,762,7,422,799,
       'M417 796 Q420 790 437 787 L456 781 L452 788 L457 787 L450 795 L454 794 L444 801 Q422 816 417 796Z',
       'M413 792 Q435 781 441 795 L441 809 L420 814 Z'],
      [529,782,6,539,813,
       'M536 812 Q541 806 554 807 L563 804 L559 811 L565 809 L559 817 L563 817 Q548 827 536 812Z',
       'M536 809 L550 804 L556 819 L545 823 L536 816 Z'],
      [646,766,6.5,657,800,
       'M654 798 Q658 790 674 789 L690 784 L685 793 L689 791 L682 800 Q659 817 654 798 Z',
       'M651 794 L670 784 L678 801 L675 810 L660 811 Z']
    ][i-1]
    const fw=width+16, fh=height+12
    const key=texture('talk-'+i,fw*8,fh*6,c=>{
      const wing=new Path2D(wingPath), shape=new Path2D(outline)
      const down=new Path2D(torso)
      function fill(path,color) {
        c.fillStyle=color
        c.fill(typeof path==='string'?new Path2D(path):path)
      }
      function oval(x,y,w,h,color) {
        c.beginPath()
        c.ellipse(x,y,w,h,0,0,Math.PI*2)
        c.fillStyle=color
        c.fill()
      }
      // The painted upper bills already follow the angle and light on
      // each face. Keep those pixels. Only the lower jaw moves in speech.
      function bill(gap) {
        if(i===1) {
          // Clover's source pose is an open call. Rebuild the small curl
          // of cheek behind the jaw so closing it leaves no blue notch.
          c.save()
          c.globalCompositeOperation='destination-out'
          fill('M373 752 L378 755 Q384 765 395 769 Q394 776 381 778 L373 778 Z','black')
          c.restore()
          const cheek=c.createLinearGradient(381,770,398,775)
          cheek.addColorStop(0,'#a55a20')
          cheek.addColorStop(.48,'#ce7621')
          cheek.addColorStop(1,'#ec9626')
          fill('M385 762 Q389 766 396 768 Q397 776 382 779 Q379 772 385 762Z',cheek)
        } else if(gap===0) {
          // Bean and Sunny are already at rest in the illustration.
          return
        }
        const [tipX,tipY,hingeX,hingeY,reach,thickness]=[
          [378,755,395,769,10,4.4],
          [506,778,518,785,5,2.8],
          [616,761,632,769,6.2,3.2]
        ][i-1]
        const length=hingeX-tipX, rise=hingeY-tipY
        // A shared hinge and the same curved edge bound the inside and
        // outside of the lower bill at every degree of opening.
        const angle=gap*reach/length
        const x=hingeX-length*cos(angle)-rise*sin(angle)
        const y=hingeY+length*sin(angle)-rise*cos(angle)
        const mx=(x+hingeX)/2-1, my=(y+hingeY)/2+thickness
        const inside=new Path2D()
        inside.moveTo(tipX,tipY)
        inside.quadraticCurveTo((tipX+hingeX)/2-1,(tipY+hingeY)/2+thickness,hingeX,hingeY)
        inside.quadraticCurveTo(mx,my,x,y)
        inside.closePath()
        if(gap>0) {
          fill(inside,'#541e0c')
          c.save()
          c.clip(inside)
          oval(mx,my-thickness*.53,length*.29,thickness*.49,'#c15532')
          c.restore()
        }
        const jaw=new Path2D()
        jaw.moveTo(x,y)
        jaw.quadraticCurveTo(mx,my,hingeX,hingeY)
        jaw.bezierCurveTo(hingeX-1,hingeY+thickness,mx-3,my+thickness,x,y)
        const warm=c.createLinearGradient(mx,my-thickness*.52,mx,my+thickness*.7)
        warm.addColorStop(0,'#ffb83c')
        warm.addColorStop(.5,'#ed7612')
        warm.addColorStop(1,'#aa3d08')
        fill(jaw,warm)
        c.lineWidth=.7
        c.strokeStyle='#8c360d'
        c.stroke(jaw)
      }
      // Draw just this bird's source rectangle, including the rotating wing.
      function plumage(path) {
        c.save()
        c.clip(path)
        c.drawImage(art,0,0,W,H)
        c.restore()
      }
      for(let row=0;row<6;row++) for(let col=0;col<8;col++){
        c.save()
        c.translate(col*fw+8-left,row*fh+6-top)
        c.beginPath()
        c.rect(left-8,top-6,fw,fh)
        c.clip()
        plumage(shape)
        c.globalCompositeOperation='destination-out'
        fill(wing,'black')
        c.globalCompositeOperation='source-over'
        const fluff=c.createLinearGradient(wx,wy-11,wx+3,wy+11)
        fluff.addColorStop(0,'#ffca54')
        fluff.addColorStop(.55,'#e89632')
        fluff.addColorStop(1,'#a65d22')
        c.save()
        c.clip(shape)
        fill(down,fluff)
        c.restore()
        c.save()
        c.translate(wx,wy)
        c.rotate(.19-row*.15)
        c.translate(-wx,-wy)
        c.shadowColor='#652d1077'
        c.shadowBlur=2
        c.shadowOffsetY=1.5
        plumage(wing)
        c.restore()
        const shut=col>=4, gap=(col%4)/3
        if(shut || i===3) {
          const skin=c.createRadialGradient(ex,ey,2,ex,ey,r+4)
          skin.addColorStop(0,'#ffcc55')
          skin.addColorStop(.74,'#ffca51')
          skin.addColorStop(1,'#ffc64a00')
          oval(ex,ey,r+4,r+4,skin)
          if(shut){
            c.beginPath()
            c.moveTo(ex-r,ey+1)
            c.quadraticCurveTo(ex,ey+(i===3?-7:6),ex+r,ey)
            c.strokeStyle='#512809'
            c.lineCap='round'
            c.lineWidth=2.5
            c.stroke()
          } else {
            oval(ex,ey,r,r+1,'#663d19')
            oval(ex,ey+.5,r-.5,r,'#fff1c7')
            oval(ex-2,ey,r*.68,r*.85,'#211611')
            oval(ex-3,ey-2.6,1.65,1.8,'white')
          }
        }
        bill(gap)
        c.restore()
      }
    })
    const sheet=s.textures.get(key)
    if(!sheet.has('act0')) for(let k=0;k<48;k++)
      sheet.add('act'+k,0,(k%8)*fw,Math.floor(k/8)*fh,fw,fh)
    return key
  }

  const portraits=[]
  function expression(actor,i,act) {
    const {body,mirror}=actor
    if (!act) {
      if(body.texture.key!==birds[i]) {
        body.setTexture(birds[i])
        mirror.setTexture(birds[i])
      }
      return
    }
    const key=portraits[i] || (portraits[i]=portrait(i))
    const frame='act'+(8*Math.round(5*clamp(act.wing))+(act.closed?4:0)+Math.round(3*clamp(act.bill)))
    if(body.texture.key!==key || body.frame.name!==frame) {
      body.setTexture(key,frame)
      mirror.setTexture(key,frame)
    }
  }
  const pools=[
    [122,842,238,33],[363,842,110,31],[482,842,103,31],[598,842,111,31]
  ].map(([x,y,w,h],i)=>texture('water'+i,w,h,c=>{
    c.drawImage(art,-x,-y,W,H)
    soften(c,w,h,w*.22,5)
  }))
  const shade=texture('contact',160,28,c=>{
    c.scale(80,14)
    const g=c.createRadialGradient(1,1,0,1,1,1)
    g.addColorStop(0,'rgba(14,9,9,.9)')
    g.addColorStop(.47,'rgba(18,12,12,.61)')
    g.addColorStop(1,'rgba(9,20,32,0)')
    c.fillStyle=g
    c.fillRect(0,0,2,2)
  })

  // The original actors retain all their data, including visibility and pose.
  // Gate 1 uses one painted rig before and after the lantern.
  function replaceDraw(original, replacement) {
    const draw=original.willRender
    original.willRender=function(camera) {
      return !replacement.visible && draw.call(this,camera)
    }
  }
  const shimmer=Feather.art(s.add.graphics().setDepth(3.15))
  const lid=Feather.art(s.add.graphics().setDepth(40.25))
  const actors=[p.visual,...chicks].map((source,i)=>{
    const body=image(birds[i],source.depth).setVisible(false)
    const glint=image(pools[i],2.7).setOrigin(.5,0)
    const mirror=image(birds[i],2.9).setFlipY(true).setOrigin(.5,0)
    const contact=image(shade,3.2)
    replaceDraw(source,body)
    return {source,body,glint,mirror,contact}
  })
  replaceDraw(eastDetails.eye,actors[0].body)
  replaceDraw(eastDetails.shadow,actors[0].body)
  const ghosts=p.ghosts.images.map(source=>{
    const ghost=image(birds[0],source.depth).setVisible(false)
    replaceDraw(source,ghost)
    return {source,ghost}
  })

  function reflect(a,i,x,y,feet,scale,alpha,t) {
    const {body,glint,mirror,contact}=a
    const ground=floor(x)
    const width=shapes[i][2]*X*scale
    const above=max(0,ground-y)
    const wet=overShaft(x) ? 0 : (1-ramp(558,625,x)+ramp(640,677,x))*(1-ramp(2660,roadEnd,x))
    const strength=alpha*(1-ramp(0,91,above))*wet*(1-ramp(362,375,feet))
    const flicker=DuckWeb.gentle ? 1 : .965+.035*sin(t*.003+i*1.73)
    const dir=body.flipX?-1:1
    const pos=x+dir*(i?0:3.6)
    glint.setVisible(strength>.001).setPosition(pos,ground+.15)
      .setScale(X*scale,Y).setFlipX(body.flipX).setAlpha(strength*flicker)
    mirror.setVisible(strength>.001).setPosition(x,ground+.4)
      .setDisplaySize(width,11.1*(1-above/2000)).setFlipX(body.flipX)
      .setAlpha(.17*strength*flicker)
    let lip=360
    if (x>=202 && x<=408 && feet<=285) lip=282
    if (x>=434 && x<=640 && feet<=208) lip=205
    if(x>640) for(const a of steps) {
      const top=a.y-12
      if(abs(x-a.x)<a.width/2 && feet<=top+3) lip=min(lip,top)
    }
    const pillar=s.pillar?.surface
    if(pillar && abs(x-pillar.x)<pillar.width/2 && feet<=pillar.y-pillar.height/2+3)
      lip=min(lip,pillar.y-pillar.height/2)
    const distance=overShaft(x)&&lip===360 ? Infinity : abs(surface(x,lip)-y)
    contact.setVisible(distance<44).setPosition(x,surface(x,lip)+.4)
      .setDisplaySize(width*.94,i?4.1:6.8)
      .setAlpha(alpha*(1-ramp(0,44,distance))*(i ? .8 : 1))
    if (strength<.01 || DuckWeb.gentle) return
    for (let j=0;j<3;j++) {
      const phase=t*.004+j*2.1+i*3.7
      const cx=x+dir*(i?0:16)+sin(phase)*width*.086
      const cy=ground+3.1+j*3.25
      const r=(i?2.4:4.8)*(1+.37*cos(phase))
      shimmer.lineStyle(.57,0xfff2b5,strength*(.3+.26*cos(phase)))
        .lineBetween(cx-r,cy,cx+r,cy-.18)
    }
  }
  // Use the shared size once, including the dash afterimage.
  const openingDuckScale=DUCKOMAN_SIZE.scale
  const firstX=[0,411*X,533*X,649*X]
  function drawActor(a,i,t) {
    const {source,body,glint,mirror,contact}=a
    const hero=i===0
    const story=hero && motion.story
    const onStage=source.visible && !(hero && p.usingUltimate)
    body.setVisible(onStage)
    if (!onStage) {
      glint.visible=mirror.visible=contact.visible=false
      return
    }
    const act=hero ? null : s.bellPerformance?.[i-1]
    if(!hero) expression(a,i,act)
    const rest=171+47*(i-1)
    const waiting=!hero && !following() && s.choiceMode!=='rescue'
    const settle=waiting ? 1 : hero || following() ? 0 : 1-ramp(0,38,rest-source.x)
    const near=1-ramp(80,122,p.sprite.x)
    const approach=min(5,max(0,p.sprite.x-80)*.17)
    const frameX=hero ? 13.7*near*(1-ramp(0,50,abs(p.sprite.y-340))) :
      (firstX[i]-rest+approach)*settle
    const toe=act ? (shapes[i][3]/2-2)*Y*sin(source.rotation) : 0
    const x=source.x+frameX+toe
    const feet=hero ? (story ? source.y+source.displayHeight*.44 : p.sprite.y+20) : source.y
    const step=hero&&!story ? source.y+source.displayHeight*.391-feet : 0
    const y=surface(x,feet)+step
    const followingScale=.79+.21*settle
    const sx=hero ? openingDuckScale*source.displayWidth/(shapes[0][2]*X) : followingScale
    const sy=hero ? openingDuckScale*source.displayHeight/(shapes[0][3]*Y) : followingScale
    const flip=hero ? source.flipX : act ? act.right : !waiting && !source.flipX
    const angle=source.rotation
    const alpha=source.alpha
    const h=shapes[i][3]*Y*sy, w=shapes[i][2]*X*sx
    const cy=y-(h/2-2*Y*sy)*cos(angle)
    if (act) {
      const camera=s.cameras.main, zoom=camera.zoom/s.hudCamera.zoom
      act.tag.style.left=((x-camera.scrollX)*zoom/640*100)+'%'
      act.tag.style.top=(((floor(x)-camera.scrollY)*zoom+35)/400*100)+'%'
    }
    if (body.depth!==source.depth) body.setDepth(source.depth)
    body.setPosition(x,cy).setScale(X*sx,Y*sy)
      .setFlipX(flip).setRotation(angle).setAlpha(alpha)
    if (hero && source.isTinted) body.setTint(source.tintTopLeft)
    else body.clearTint()
    // Keep the same painted rig through the rest of Gate 1. Only the
    // wet paving ends at the lantern. Dry ledges use the grounded shadow.
    if(x<roadEnd) reflect(a,i,x,y,feet,sx,alpha,t)
    else {
      glint.visible=mirror.visible=false
      contact.setVisible(hero && p.grounded && p.active).setPosition(x,feet+.4)
        .setDisplaySize(w*.94,6.8).setAlpha(alpha*.8)
    }
    if (hero) {
      const dx=x-p.sprite.x, dy=y-feet-step
      eastDetails.air.setPosition(dx,dy)
      if (p.isDashing) {
        for (const trail of [ctx.eastStreak,p.dashEffect]) {
          trail.setPosition(x,cy)
        }
      }
      if (motion.blink || story?.reach>.85) {
        const ex=(flip?-1:1)*w*(285-232.5)/191, ey=h*(707-760.5)/167
        lid.setPosition(x,cy).setRotation(angle).setDepth(body.depth+.25).setAlpha(alpha)
          .fillStyle(0xffca36,1).fillEllipse(ex,ey,6.8*sx,6.4*sy)
          .lineStyle(1.25,0x4e270e,1).beginPath().moveTo(ex-2.3,ey)
          .lineTo(ex,ey+.95).lineTo(ex+2.3,ey-.15).strokePath()
      }
    }
  }
  function draw() {
    const t=ctx.now()
    breeze(t)
    const elapsed=age()
    const sway=elapsed<2350 && !DuckWeb.gentle ? .205*sin(elapsed*.014)*exp(-elapsed/670) : 0
    bell.setRotation(sway)
    shimmer.clear()
    lid.clear()
    eastDetails.air.setPosition(0,0)
    for (let i=0;i<actors.length;i++) drawActor(actors[i],i,t)
    for (const {source,ghost} of ghosts) {
      ghost.visible=source.visible
      if (!ghost.visible) continue
      ghost.setPosition(source.x,surface(source.x,source.y+21.5)-openingDuckScale*32/1.1)
        .setDisplaySize(openingDuckScale*source.displayWidth,openingDuckScale*source.displayHeight)
        .setRotation(source.rotation).setFlipX(source.flipX)
        .setTint(source.tintTopLeft).setAlpha(source.alpha)
    }
  }
  s.events.on('postupdate',draw)
  s.events.once('shutdown',()=>s.events.off('postupdate',draw))
}
