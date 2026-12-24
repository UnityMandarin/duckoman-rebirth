/* The two seals share the central crossing. Both routes are traversable before any upgrade. */
Feather.roads = function(ctx) {
  const {s,p,b,flags,remember,now} = ctx, art=Feather.art
  const high=()=>flags.has('court-wall'), low=()=>flags.has('court-canal')
  const ready=()=>high()&&low(), ember=()=>flags.has('court-ember')
  const gold=0xf2c778, blue=0x89e5e0, ink=0x0b1421
  const g = art(s.add.graphics().setDepth(1.6))
  function word(x,y,value,color='#ffdf9c',size=13) {
    return art(s.add.text(x,y,value,{fontFamily:'Georgia, serif',fontSize:size+'px',color,
      align:'center',stroke:'#06121e',strokeThickness:4,lineSpacing:4}).setOrigin(.5).setDepth(6))
  }
  function solid(x,top,w,h,through=false) {
    const block=s.add.rectangle(x,top+h/2,w,h,0,0)
    s.physics.add.existing(block,true)
    s.physics.add.collider(p.sprite,block,undefined,through?
      ()=>b.velocity.y>=0&&b.prev.y+b.height<=top+6:undefined)
    return block
  }
  const ledge=(x,y,w,tint)=>{
    solid(x,y,w,21,true)
    ctx.ledges.push({x,y:y+12,width:w,height:24})
    s.add.image(x,y,'masonry','trimmed').setOrigin(.5,0).setDisplaySize(w,30).setDepth(2)
      .setTint(tint===gold?0xffe7bc:0x95c1d1)
    g.fillStyle(tint,.78).fillRect(x-w/2,y-2,w,2)
    for (const side of [-1,1]) {
      const u=x+side*(w/2-9)
      g.lineStyle(1,tint,.56).lineBetween(u,y+17,u,y+41)
      g.fillStyle(tint,.9).fillTriangle(u-2,y+37,u+2,y+37,u,y+44)
    }
  }
  // Wings of the belfry return to the surface on either side of the same crossing.
  const steps=[[4320,207,124],[4480,121,138],[4665,36,134],[4835,-45,132],[5015,-132,216],
    [5220,-49,136],[5400,37,152],[5570,124,140]]
  for (const [x,y,w] of steps) ledge(x,y,w,gold)
  // A stone arch high above the road. The two shafts have solid walls for wall jumping.
  for(const x of [4390,4530,5510,5660]) {
    const outside=x===4390||x===5660
    const side=x===4390||x===5510?-1:1
    const h=outside?370:135
    solid(x+side*10,400,20,h)
    g.fillStyle(0x0c1927).fillRect(x+(side<0?-20:0),400,20,h)
    for(let j=409;j<400+h;j+=26)g.lineStyle(1,blue,.3).lineBetween(x,j,x+side*15,j)
    g.lineStyle(2,blue,.7).lineBetween(x,400,x,400+h)
  }
  for(const [x,y,w] of [[4461,450,112],[4454,540,107],[4550,631,133],[4745,684,138],
    [4920,610,134],[5090,605,148],[5270,677,137],[5445,633,127],[5597,541,111],[5584,450,121]])
    ledge(x,y,w,blue)
  solid(5025,744,1270,54)
  g.fillStyle(0x06111a,1).fillRect(4389,744,1272,110)
  g.fillStyle(0x22495e,.85).fillRect(4530,400,980,119)
  for (let i=0;i<10;i++) {
    const x=4580+i*98
    g.fillStyle(0x0a2030,.92).fillCircle(x,508,42).fillRect(x-42,508,84,23)
    g.lineStyle(2,blue,.24).strokeCircle(x,508,44)
  }
  for(let x=4390;x<5660;x+=64)
    s.add.image(x,744,'masonry','trimmed').setOrigin(0,0).setDisplaySize(Math.min(64,5660-x),33).setTint(0x7aacbf).setDepth(2)
  const water=s.add.graphics().setDepth(3)
  for (const x of [4460,5585]){
    const bridge=s.add.rectangle(x,380,x===4460?140:150,40,0,0)
    s.physics.add.existing(bridge,true)
    for (const other of [s.throwable,...s.extraEnemies])s.physics.add.collider(other.sprite,bridge)
    word(x,333,'↓  Canal','#a7f3ef')
  }
  word(4320,171,'↑  Belfry')
  word(5570,87,'Belfry  ↖')
  word(5015,-214,'The Silent Belfry','#ffe2a6',16)
  word(5008,557,'The Mirror Canal','#aceeeb',16)
  if(!s.enteredSecret)word(1574,305,'⋮','#ce9a60',20)
  if (s.enteredSecret) {
    s.add.image(1574,360,'masonry','trimmed').setOrigin(.5,0).setDisplaySize(92,56).setDepth(2)
  }
  // A second pair of lamps make a visual promise long before the locked door.
  function medallion(x,y,col,up) {
    const ring=s.add.graphics().setPosition(x,y).setDepth(7)
    ring.fillStyle(ink,.94).fillCircle(0,0,18).lineStyle(1.6,col,1).strokeCircle(0,0,18)
      .lineStyle(1,col,.45).strokeCircle(0,0,15)
    const d=up?-1:1
    for(const row of [-4,3])ring.lineStyle(2,col,1).lineBetween(-7,row-3*d,0,row+3*d)
      .lineBetween(0,row+3*d,7,row-3*d)
    return ring
  }
  const top=medallion(5015,-168,gold,true), canal=medallion(5005,707,blue,false)
  const sealA=medallion(8794,191,gold,true),sealB=medallion(8864,191,blue,false)
  ctx.seals=[top,canal,sealA,sealB]
  const gate=solid(8829,-800,30,1160)
  const lock=s.add.image(8829,360,'lock-kit','door').setOrigin(.5,1).setDisplaySize(118,221)
    .setDepth(4.5).setTint(0xc9ac76)
  const chain=s.add.graphics().setDepth(3)
  for(let y=-790;y<157;y+=19)chain.lineStyle(3,gold,.56).strokeEllipse(8829,y,10,23)
  const active=()=>!s.bossDefeated&&!ready()
  gate.body.enable=active()
  lock.visible=chain.visible=active()
  word(8680,250,'Two seals open the way.','#ebd9c1',12)
  const panel=word(320,302,'','#fff3ce',14).setDepth(57).setScrollFactor(0)
  const inputName=DuckWeb.mobile?'Tap Talk':'F'
  const clock = s.input.keyboard.addKey(70)
  let held=false, noticeUntil=0, zone=false, skipUntil=0
  const announce=(message)=>{
    s.mechanisms.say(message)
    noticeUntil=now()+2600
  }
  const chime = (x,y,col) => {
    const halo=s.add.circle(x,y,15,col,.13).setStrokeStyle(2,col).setDepth(14)
    s.tweens.add({targets:halo,scale:4,alpha:0,duration:630,onComplete:()=>halo.destroy()})
    ctx.sound?.(col===gold?740:495,1.24)
  }
  const equip=()=>{
    ctx.glideMs=low()&&!ember()?940:560
    ctx.gain=low()&&ember()?1.5:1
  }
  equip()
  const gain=p.chargeUltimate.bind(p)
  p.chargeUltimate = n=>gain(n<=10?n*ctx.gain:n)
  const teleport=(x,y)=>{
    p.abilities.cancelTransient()
    ctx.ledge=null
    ctx.buffer=0
    p.dashMomentum=0
    b.reset(x,y)
    b.setAllowGravity(true).setVelocity(0,0)
    s.cameras.main.centerOn(x,y)
    skipUntil=now()+650
    p.invulnerableUntil=now()+1100
  }
  const hint=word(321,83,'','#e9d19d',12).setScrollFactor(0).setDepth(56).setVisible(false)
  const pip=s.adventure.dialoguePeople.find(n=>n.key==='pippit')
  if(pip)pip.lines=[...pip.lines,
    'Pippit: IronWing’s door has two seals. One hangs above the bells. The other sank below the road.',
    'Duckoman: Up to the belfry. Down to the canal. Got it.']
  // The small cache beyond the first upper span remembers collection across retries.
  const cache=s.add.image(4690,-81,'ironwing-eye').setDisplaySize(21,21).setDepth(7)
  cache.visible=!flags.has('court-cache')
  const cue=art(s.add.graphics().setDepth(6))
  // The second lantern repeats the first scene's motif for the active route.
  const echo=art(s.add.graphics().setDepth(3))
  const blooms=[]
  for(let k=0;k<3;k++){
    const x=5666+k*18
    echo.lineStyle(1.2,0x7b9980).lineBetween(x,182,x-2,169+k*2)
    blooms.push(s.add.image(x-2,169+k*2,'companions','bloom').setDisplaySize(11,13).setDepth(5))
  }
  const echoes=Array.from({length:3},(_,i)=>s.add.image(5660+i*17,169,'ironwing-eye')
    .setDisplaySize(9,9).setDepth(5).setTint(0xffcf72))
  let memory=false
  ctx.memory=route=>{
    echo.visible=route==='buried'
    blooms.forEach(a=>a.visible=echo.visible)
    echoes.forEach(a=>a.visible=route==='safe')
    if(!memory&&route==='safe'&&Math.abs(b.center.x-5725)<115){
      memory=true
      ;[587,784,988].forEach((f,i)=>s.time.delayedCall(i*160,()=>ctx.sound(f,1.1)))
    }
  }
  ctx.memory('')
  ctx.journey=input=>{
    const t=now(), x=b.center.x,y=b.bottom
    const inside=x>4100&&x<5910
    if (inside!==zone) {
      zone=inside
      s.cameras.main.setBounds(0,-800,11520,inside?1600:1200)
    }
    const pressed=input.interactPressed||clock.isDown&&!held
    held=clock.isDown
    const use=pressed&&t>skipUntil&&!ctx.locked
    water.clear()
    if(inside){
      for(let k=0;k<49;k++){
        const u=4395+k*26, v=737+Math.sin(k*.45+t*.002)*2
        water.lineStyle(1.2,blue,.46).lineBetween(u,v,u+17,v-1)
        water.fillStyle(0x4fadc4,.17).fillRect(u,v,26,756-v)
      }
    }
    top.y=-168+Math.sin(t*.003)*4
    canal.y=707+Math.sin(t*.003)*4
    if(!ctx.locked && !high() && Math.hypot(x-5015,b.center.y-top.y)<48){
      remember('court-wall')
      chime(5015,-168,gold)
      announce('Belfry seal  ·  Press Jump against a wall to kick away.')
    }
    if(!ctx.locked && !low() && Math.hypot(x-5005,b.center.y-canal.y)<48) {
      remember('court-canal')
      equip()
      chime(5005,707,blue)
      announce('Canal seal  ·  Long glide equipped. Switch gifts here or at a lantern.')
      skipUntil=t+450
    }
    top.alpha=high()?.32:1
    canal.alpha=low()?.48:1
    sealA.alpha=high()?1:.32
    sealB.alpha=low()?1:.32
    if (gate.body.enable&&!active()) {
      gate.body.enable=false
      lock.visible=chain.visible=false
    }
    if(cache.visible&&!ctx.locked&&Math.hypot(x-cache.x,b.center.y-cache.y)<36){
      cache.visible=false
      p.chargeUltimate(40)
      remember('court-cache')
      chime(cache.x,cache.y,gold)
      announce('Hidden spark  ·  +40 Feather')
    }
    let message=''
    if(x>8580&&x<8829&&active()){
      message=inputName+'  ·  Return to '+(!high()?'the belfry':'the canal')
      if(use)teleport(!high()?4320:4460,!high()?184:416)
    } else if (low()&&((Math.abs(x-5005)<82&&y>675)||
      [[2630,360],[5725,183],[9040,360]].some(([u,v])=>Math.abs(x-u)<54&&Math.abs(y-v)<48))) {
      message=(ember()?'Feather gain +50%':'Long glide')+'   ·   '+inputName+'  Switch to '+(ember()?'long glide':'Feather gain +50%')
      if(use){
        if(ember())remember('court-canal',['court-ember'])
        else remember('court-ember')
        equip();chime(x,y-50,blue)
      }
    } else if(inside&&y>420&&(Math.abs(x-4460)<65||Math.abs(x-5585)<64)){
      message=high()?'Jump up the shaft  ·  Kick away from a wall':'Jump up the steps to return'
    }
    if(y>400 && inside && (x<4340||x>5710))teleport(4460,420)
    if(y>790)teleport(4460,420)
    ctx.routeAction=message.includes(inputName) && !ctx.locked && t>skipUntil
    panel.setVisible(!!message&&!ctx.locked&&t>skipUntil).setText(message)
    hint.setVisible(!ctx.locked&&x>4120&&x<8850&&t>noticeUntil&&t>s.mechanisms.captionUntil)
      .setText((high()?'◆':'◇')+'  Belfry     '+(low()?'◆':'◇')+'  Canal')
    cue.clear()
    if(x>4000 && x<5800 && !ready()){
      const u=!high()?4320:4460,v=!high()?201:376
      for(let j=0;j<6;j++)cue.fillStyle(!high()?gold:blue,.4+.35*Math.sin(t*.004-j))
        .fillCircle(u+j*10,v+j*(!high()?-7:7),2)
    }
  }
}
