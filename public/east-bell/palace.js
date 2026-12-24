/* Foreground motes above the painted court. */
Feather.art = node => { node.courtArt = true; return node }
Feather.palace = function(ctx) {
  const {s,chapter,now} = ctx, art = Feather.art, cam = s.cameras.main
  const dust = art(s.add.graphics().setDepth(-5).setScrollFactor(.001,.001))
  function scroll() {
    const t=now(), x=cam.scrollX, y=cam.scrollY
    const still = DuckWeb.gentle
    dust.clear()
    if(still)return
    for(let i=1;i<=46;i++){
      const px = ((i*239-x*.63+Math.sin(i+t*.0004)*12)%970+970)%970-150
      const py = ((i*491-y*.54-t*(.003+i%4*.001))%680+680)%680-125
      dust.fillStyle(i%3?0xb6d6e1:0xffd286,.24+.18*Math.sin(t*.002+i)).fillCircle(px,py,i%3?.72:1.12)
    }
  }
  scroll()
  s.events.on('postupdate',scroll)
  s.events.once('shutdown',()=>s.events.off('postupdate',scroll))
}

// The original painted duck stays intact. Track weight, attention and the surface under him.
Feather.expression = function(ctx){
  const {s,p,b} = ctx, face=p.visual, art=Feather.art
  const eye = art(s.add.graphics().setDepth(face.depth+.2))
  const air = art(s.add.graphics().setDepth(face.depth-.2))
  const shadow = art(s.add.ellipse(0,0,45,7,0x020713,.48).setDepth(3.2))
  ctx.eastDetails = {eye, air, shadow}
  let spring=0,velocity=0,lean=0,peek=0,prior=0,previousVX=0,drag=0
  const {sin,cos,abs,min,max} = Math
  ctx.animate = (m,t)=>{
    const dt=min(.04,max(.001,(t-prior)/1000));prior=t
    const action=m.state, story=m.story, dir=face.flipX?-1:1
    const moving=action==='run'||action==='walk', glide=action==='glide'
    const dash=action==='dash', speed=b.velocity.x, fast=action==='run'
    const jump=action==='rise'||action==='kick', falling=action==='fall'
    const wave=m.phase, stride=moving?abs(sin(wave)):0
    const lift=stride*(fast?5.1:3.1)
    const tuck=action==='tuck', dead=m.death
    const target = m.landing*7+(tuck?7:0)+(dash?3.6:0)+(glide?2.8:0)+dead*6
      + (moving?cos(2*wave)*1.2:0) - (jump?2.1:falling?1.3:0)
    velocity+=((target-spring)*410-velocity*27)*dt
    spring+=velocity*dt
    drag=Feather.clamp(drag+(previousVX-speed)*.006,-2.5,2.5)*Math.exp(-dt*13)
    previousVX=speed
    const slope=dash?Math.atan2(b.velocity.y,Math.max(180,abs(speed))):0
    const targetLean = dir*(dash?slope+.09:jump?-.22:falling?.18:glide?-.12:
      action==='hurt'?-.31:action==='hang'?-.36:dead*.91+(moving ? sin(wave)*.095+.05 : sin(t*.0019)*.026))
    lean += (targetLean-lean)*(1-Math.exp(-dt*22))
    eye.clear();air.clear()
    const onGround = p.grounded && !story && p.active && !p.usingUltimate
    shadow.setVisible(onGround).setPosition(p.sprite.x,b.bottom+.7).setDisplaySize(41+spring-lift,5.7)
    if (!face.visible || p.usingUltimate) return
    if (!story) {
      const breath = action==='idle'?sin(t*.0036)*1.35:0
      const h=DUCKOMAN_SIZE.rigHeight+breath-spring*1.55
      face.setDisplaySize(DUCKOMAN_SIZE.rigWidth+spring*.99-breath*.4,h)
        .setPosition(p.sprite.x+drag,p.sprite.y+20-h*.391-lift+dead*2)
        .setRotation(lean)
    }
    // Local coordinates follow the eye of the original PNG, even during the memorial.
    if(!ctx.chapter)return
    const w=face.displayWidth,h=face.displayHeight
    eye.setPosition(face.x,face.y).setRotation(face.rotation).setScale(dir,1).setAlpha(face.alpha)
      .setDepth(face.depth+.2)
    const ex=w*.256,ey=-h*.271
    const focus = story ? 1 : falling||dash&&ctx.aim>0 ? .8 : jump||ctx.aim<0&&dash ? -1 : sin(t*.002)*.22
    peek+=(focus-peek)*(1-Math.exp(-dt*14))
    const shut=m.blink || story?.reach>.85
    eye.fillStyle(0xffc53b,1).fillEllipse(ex,ey,5.8,5.5)
    if (shut) {
      eye.lineStyle(1.3,0x603315,1).beginPath().moveTo(ex-2.1,ey).lineTo(ex,ey+.75).lineTo(ex+2,ey-.3).strokePath()
    } else {
      const ux=ex+(dash?.6:.17),uy=ey+peek*.85
      eye.fillStyle(0x66350f).fillCircle(ux,uy,2.49).fillStyle(0x141323).fillCircle(ux+.1,uy-.16,2.1)
        .fillStyle(0xfff6cc).fillCircle(ux+.78,uy-.92,.8)
      if(dash)eye.lineStyle(1.2,0xaf6319).lineBetween(ex-2.6,ey-2.6,ex+2.1,ey-1)
    }
    if(story || dead)return
    if (dash || glide || ctx.flash>t || action==='heal') {
      const color=action==='heal'?0x96ffcc:glide?0xb6ecff:0xffdb86
      for(let k=0;k<5;k++){
        const r=(t*.003+k/5)%1, u=face.x-dir*(14+44*r),v=face.y+sin(k*11)*14+r*(glide?-18:5)
        air.lineStyle(1.6,color,(1-r)*.83).lineBetween(u,v,u-dir*(glide?6:14),v+(glide?-3:0))
      }
    }
    if(m.landing>.12 && !DuckWeb.gentle){
      for(const d of [-1,1])for(let i=0;i<4;i++){
        const u=b.center.x+d*(12+(1-m.landing)*(15+i*7))
        air.fillStyle(0xffd994,m.landing*.72).fillCircle(u,b.bottom-1-sin(m.landing*3.14)*(i*3),1.8*m.landing)
      }
    }
  }
}
