// Level 1 only. Frame replacements keep the existing objects, anchors, hit
// reactions and attack timers. Never mutate an atlas owned by another scene.
Feather.courtArt = function(ctx) {
  const {s,p,chapter}=ctx, cam=s.cameras.main
  const art=Feather.art
  const source=k=>s.textures.get(k).getSourceImage()
  function canvas(name,w,h,paint){
    const key='royal-'+name
    if(!s.textures.exists(key)){
      const texture=s.textures.createCanvas(key,w,h)
      const c=texture.getContext()
      c.save()
      paint(c)
      c.restore()
      texture.refresh()
    }
    return key
  }
  const image=(x,y,key,d)=>art(s.add.image(x,y,key).setDepth(d))
  const reframe=(node,key)=>{
    if(!node?.scene)return
    const w=node.displayWidth,h=node.displayHeight
    art(node).setTexture(key).setDisplaySize(w,h)
  }
  const sky=source('east-sky')
  const hero=canvas('duck',191,167,c=>{
    c.translate(-137,-677)
    c.clip(new Path2D('M141 787 C134 770 153 751 170 739 Q197 715 214 703 Q236 676 263 680 Q284 680 298 699 C309 692 326 694 323 705 Q320 714 311 724 C337 758 326 797 306 819 Q285 844 233 841 Q165 842 141 787 Z'))
    c.drawImage(source('east-art'),0,0,1586,992)
  })
  const keepsakes=source('court-keepsakes')
  const wing=canvas('clockwork-wing',336,332,c=>c.drawImage(keepsakes,1482,22,672,664,0,0,336,332))
  const locksmith=canvas('pippit',272,360,c=>c.drawImage(keepsakes,85,0,544,720,0,0,272,360))
  const cake=canvas('cake',272,294,c=>c.drawImage(keepsakes,796,62,544,606,38,26,196,238))
  const relic=source('court-relics')
  function cut(name,x,y,w,h,path) {
    return canvas(name,w,h,c=>{
      c.translate(-x,-y)
      c.clip(new Path2D(path))
      c.drawImage(relic,0,0)
    })
  }
  const gate=cut('door',72,12,422,470,'M79 476L119 390 95 368 112 252 85 218 136 113 196 55 279 13 382 46 460 164 449 232 448 400 485 476 379 476 379 417 212 417 211 475Z')
  const lamp=cut('lamp',621,8,286,472,'M622 476L641 432 673 419 673 307 637 288 650 252 704 239 695 201 713 184 708 111 696 112 738 55 770 10 800 57 839 102 823 128 824 200 843 209 831 237 895 251 899 306 863 321 863 424 904 477Z')
  function medallion(name,x,y,r) {
    return canvas(name,r*2,r*2,c=>{
      c.beginPath();c.arc(r,r,r-1,0,Math.PI*2);c.clip()
      c.drawImage(relic,r-x,r-y)
    })
  }
  const gold=medallion('sun',1275,248,142)
  const tide=medallion('tide',767,744,166)
  const core=medallion('core',1274,747,171)
  const bomb=cut('bomb',106,528,307,411,'M125 835Q82 736 187 670L222 650 229 614 267 579 331 590 359 532 401 564 364 602 329 615 286 600 272 626 309 651 296 671 Q397 700 398 791 L405 827 Q368 934 248 936 Q149 918 125 835Z')
  const block=canvas('block',400,124,c=>c.drawImage(sky,1186,868,400,124,0,0,400,124))
  const pillar=canvas('pillar',100,360,c=>{
    c.drawImage(sky,1096,552,80,310,0,0,100,360)
    c.drawImage(sky,1096,552,80,50,0,313,100,47)
  })
  const spikes=canvas('teeth',252,144,c=>{
    c.drawImage(sky,1210,868,315,58,0,0,252,55)
    for(let i=0;i<6;i++){
      const x=i*42
      const g=c.createLinearGradient(x,0,x+42,0)
      ;['#31232b','#ac6131','#fff7c5','#df8f42','#492e36'].forEach((color,j)=>g.addColorStop(j/4,color))
      c.fillStyle=g;c.beginPath();c.moveTo(x+1,48);c.lineTo(x+41,48)
      c.lineTo(x+21,143);c.closePath();c.fill()
    }
  })
  // New art is mounted behind the route, never over the gameplay cameras.
  const deep=image(0,0,'court-depths',-15).setOrigin(0)
  let heights
  if(chapter){
    heights=image(0,0,'court-heights',-17).setOrigin(0)
    deep.setPosition(4300,333).setDisplaySize(1450,507)
    const edge=canvas('underpass',512,200,c=>{
      const shade=c.createLinearGradient(0,0,0,200)
      shade.addColorStop(0,'#030e21');shade.addColorStop(1,'#030e2100')
      c.fillStyle=shade;c.fillRect(0,0,512,200)
    })
    ctx.canopy=image(4300,333,edge,-14).setOrigin(0).setDisplaySize(1450,116)
  } else {
    deep.setDisplaySize(800,440)
    reframe(p.visual,hero)
    for(const g of p.ghosts.images)reframe(g,hero)
  }
  // Size transparent padding to each existing sprite's native draw box.
  if(chapter){
    const sheet=source('court-sentries')
    function robot(name,rect,box,flip=false) {
      return canvas(name,320,320,c=>{
        if(flip){c.translate(320,0);c.scale(-1,1)}
        c.drawImage(sheet,...rect,...box)
      })
    }
    const scout=robot('scout',[138,57,390,504],[70,48,180,211])
    const jumper=robot('jumper',[721,17,371,555],[48,3,224,238])
    const knight=robot('knight',[61,593,494,637],[2,1,316,318],true)
    const owl=robot('owl',[665,585,529,642],[67,67,186,186])
    const equip=e=>reframe(e.visual,e.pointed?knight:e.jumper?jumper:scout)
    for(const e of [s.enemy,...s.extraEnemies]) equip(e)
    const boss=s.boss
    if(!boss.finished) {
      reframe(boss.image,owl)
      boss.image.clearTint()
      const wings=[-1,1].map(dir=>image(0,0,wing,13).setDisplaySize(120,94)
        .setOrigin(dir<0 ? .83 : .17,.8).setFlipX(dir<0).setVisible(false))
      boss.drawWings=(time,fast)=>{
        const angle=DuckWeb.gentle?0:Math.sin(time*(fast ? .022 : .01))*.25
        wings.forEach((part,i)=>{
          const dir=i?1:-1
          part.setVisible(boss.image.visible).setAlpha(boss.image.alpha)
            .setPosition(boss.image.x+dir*40,boss.image.y+2).setRotation(dir*angle)
        })
      }
      boss.image.once('destroy',()=>wings.forEach(n=>{if(n.scene)n.destroy()}))
      reframe(boss.core,core)
    }
    const wave=boss.spawnWave.bind(boss)
    boss.spawnWave=(...args)=>{
      wave(...args)
      for(const m of boss.minions)if(!m.enemy.defeated)equip(m.enemy)
    }
    // Phase two can bypass the normal bomb timer. Reframe both paths.
    ctx.drawBombs=()=>{
      for(const b of boss.bombs) if(b.art?.scene && b.art.texture?.key!==bomb)reframe(b.art,bomb)
    }
    for(const node of s.children.list) {
      const key=node.texture?.key, frame=node.frame?.name
      if(key==='adventure-npcs' && frame==='pippit')reframe(node,locksmith)
      if(key==='cake')reframe(node,cake)
      if(key==='robot')reframe(node,node.x===0 && node.depth===0?owl:scout)
      if(key==='companions' && frame==='gate')reframe(node,gate)
      if(key==='companions' && frame==='light' || key==='rest-lantern') {
        reframe(node,lamp)
        node.setDisplaySize(46,76)
      }
      if(key==='lock-kit')reframe(node,frame==='door'?gate:tide)
      if(key==='ironwing-eye' && !node.body)reframe(node,node.depth===19?core:gold)
      if(key==='rock-pillar-kit')reframe(node,pillar)
      if(key==='spike-platform')reframe(node,spikes)
    }
    for(const n of s.pillar.art?.list||[])reframe(n,block)
    const medals=ctx.seals.map((seal,i)=>{
      seal.setVisible(false)
      return image(seal.x,seal.y,i%2?tide:gold,7).setDisplaySize(38,38)
    })
    ctx.drawMedals=()=>ctx.seals.forEach((seal,i)=>{
      medals[i].setPosition(seal.x,seal.y).setAlpha(seal.alpha)
    })
  }
  for(const node of s.children.list) {
    if(node.texture?.key==='bronze-wing')reframe(node,wing)
    if(node.texture?.key==='duckoman' && node.scrollFactorX===0)reframe(node,hero)
    if(node.texture?.key==='masonry' && node.visible) {
      if(chapter && node.depth===2 && node.y<360 && node.displayWidth>=100)node.setVisible(false)
      else if(node.frame.name==='column')reframe(node,pillar)
      else if(!chapter && node.displayWidth>400) {
        node.setVisible(false)
        for(let j=0;j<4;j++) image(160*j,360,block,2).setOrigin(0).setDisplaySize(160,56).setFlipX(j%2===1)
      } else reframe(node,block)
    }
  }
  const paint=()=>{
    if(!chapter){
      for(const piece of [s.relic?.art,s.relic?.shine])
        if(piece?.scene && piece.texture.key!==wing)reframe(piece,wing)
      // Hidden chamber has no EastBell overlay. Anchor the approved scale
      // to the same feet used by its animated face and shadow.
      if(!p.usingUltimate && p.visual.visible){
        const face=p.visual, factor=DUCKOMAN_SIZE.scale
        const foot=face.y+face.displayHeight*.391
        face.setDisplaySize(face.displayWidth*factor,face.displayHeight*factor)
        face.y=foot-face.displayHeight*.49
        ctx.eastDetails.eye.setVisible(false)
      }
      return
    }
    ctx.drawMedals()
    ctx.drawBombs()
    const view=cam.worldView
    const width=view.width+90, height=view.height+80
    const scale=Math.max(width/2172,height/724,.83)
    const w=2172*scale,h=724*scale
    const x=Math.min(1,Math.max(0,(view.x-2450)/8300))
    const y=Math.min(1,Math.max(0,(view.y+690)/800))
    heights.setDisplaySize(w,h).setPosition(view.x-35-(w-view.width-70)*x,view.y-18-(h-view.height-36)*y)
    const depth=Math.max(0,Math.min(1,(view.y+view.height-390)/160))
    deep.setAlpha(depth)
    ctx.canopy.setAlpha(depth)
  }
  s.events.on('postupdate',paint)
  s.events.once('shutdown',()=>s.events.off('postupdate',paint))
}
