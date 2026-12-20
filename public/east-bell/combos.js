Feather.controls = function(ctx) {
  const {p,s,b,now}=ctx, art=Feather.art
  const keyboard=s.input.keyboard
  const rise=[keyboard.addKey(87),keyboard.addKey(38)]
  const heal=keyboard.addKey(72)
  let lastHeal=false, chain=0, chainUntil=0, lastHit=-1000, born=0
  const names=['Rush','Crescent','Thunder']
  const colors=[0xffcf71,0x88ecff,0xffa15f]
  const streak=art(s.add.graphics().setDepth(39))
  if (ctx.chapter) ctx.eastStreak=streak
  ctx.comboStep=0
  let dashVector={x:640,y:0}
  const label=art(s.add.text(320,115,'',{fontFamily:'Georgia, serif',fontSize:'15px',color:'#ffdf97',
    stroke:'#101a28',strokeThickness:4}).setDepth(66).setScrollFactor(0).setOrigin(.5))
  const clear=()=>{ctx.buffer=0;lastHeal=false;chain=0;chainUntil=0}
  const timer=art(s.add.graphics().setDepth(65).setScrollFactor(0))
  s.events.on('pause',clear)
  const draw = () => {
    const t=now()
    const alive=chainUntil>t && !ctx.locked
    label.setVisible(alive)
    timer.clear()
    if (alive) {
      const remaining=Math.min(1,(chainUntil-t)/1320)
      timer.fillStyle(0x091421,.94).fillRoundedRect(265,125,110,4,2)
        .fillStyle(colors[chain%3],.95).fillRoundedRect(265,125,Math.max(3,110*remaining),4,2)
    }
    if(alive) {
      const a=Feather.clamp((t-born)/170,0,1)
      label.setY(116-5*a).setAlpha(Math.min(1,(chainUntil-t)/260)).setScale(1+.13*(1-a))
    }
    streak.clear()
    if(p.isDashing && !p.usingUltimate && !s.choiceMode) {
      const stage=ctx.comboStep
      const theta=Math.atan2(dashVector.y,dashVector.x)
      const progress=Feather.clamp((t-p.dashStartedAt)/ctx.duration,0,1)
      streak.setPosition(b.center.x,b.center.y).setRotation(theta)
      if(stage===1){
        for(let k=0;k<3;k++){
          const start=progress*4.8+k*2.094
          streak.lineStyle(2.3-k*.42,colors[stage],.9).beginPath()
            .arc(0,0,32+k*3,start,start+1.5).strokePath()
        }
      } else if(stage===2){
        for(let k=-2;k<=2;k++) {
          const dy=11*k
          streak.lineStyle(2,colors[stage],.85).beginPath().moveTo(35,dy*.31)
            .lineTo(-7,dy).lineTo(-1,dy+4).lineTo(-77,dy*1.27).strokePath()
        }
        streak.lineStyle(3,0xffedba,.85).strokeCircle(0,0,34+6*progress)
      }
      p.dashEffect.courtArt=true
      p.dashEffect.setRotation(Math.atan2(dashVector.y,dashVector.x))
    }
  }
  s.events.on('postupdate',draw)
  s.events.once('shutdown',()=>{
    s.events.off('pause',clear)
    s.events.off('postupdate',draw)
  })
  ctx.sound=(freq,ratio=1.45)=>{
    const a=s.sound.context
    if(!a || s.sound.mute || a.state!=='running')return
    const note=a.createOscillator(), amp=a.createGain(), t=a.currentTime
    note.type='sine'
    note.frequency.setValueAtTime(freq,t)
    note.frequency.exponentialRampToValueAtTime(freq*ratio,t+.12)
    amp.gain.setValueAtTime(.0001,t)
    amp.gain.exponentialRampToValueAtTime(.062,t+.009)
    amp.gain.exponentialRampToValueAtTime(.0001,t+.26)
    note.connect(amp);amp.connect(s.sound.destination||a.destination)
    note.start(t);note.stop(t+.275)
  }
  ctx.direction=input=>{
    return input.up ? -1 : input.down && !p.grounded ? 1 : 0
  }
  ctx.read=input=>{
    if (!p.isDashing)ctx.aim=0
    const held=heal.isDown||input.healTouch
    if (held&&!lastHeal&&!input.ultimatePressed)ctx.heal()
    lastHeal=held
    input.up=input.upTouch||rise.some(k=>k.isDown)
    if (input.dashPressed){
      input.downPressed=false
      p.airTuck.pressedInAir=false
      ctx.startDir=input.horizontal||p.facing
      ctx.rush=input.sprintHeld&&!input.up&&!input.down
    }
    if (input.jumpPressed && !input.dashPressed && !p.grounded && now()-lastHit<=225 && !ctx.vaulted) {
      ctx.vaulted=true
      p.abilities.endDash()
      p.jumpAssist.recordGrounded(now())
      p.jumpAssist.recordPress(now())
      p.recoilUntil=0
      ctx.sound(322,1.7)
    }
  }
  ctx.nextStep=()=>now()<chainUntil?chain%3:0
  ctx.vector=()=>{
    if(ctx.comboStep!==1 || ctx.aim!==0) return dashVector
    const fraction=Feather.clamp((now()-p.dashStartedAt)/ctx.duration,0,1)
    return {x:dashVector.x,y:-172*Math.sin(2*Math.PI*fraction)}
  }
  ctx.launch=()=>{
    const dir=ctx.startDir||p.facing
    p.facing=dir
    p.recoilUntil=0
    p.dashMomentum=0
    const aim=ctx.aim
    const ascending=aim===-1
    ctx.comboStep=ctx.nextStep()
    dashVector=(
      aim===1?{x:dir*430,y:575}:ascending?{x:dir*485,y:-456}:
      {x:dir*(ctx.rush?716:640),y:0})
    if(ctx.comboStep===1)dashVector.x*=.94
    if(ctx.comboStep===2)dashVector.x=dir*Math.min(720,Math.abs(dashVector.x)*1.18)
    p.facing=Math.sign(dashVector.x)||dir
    b.setMaxVelocity(720,900)
    if(aim!==0)p.abilities.airDashUsed=true
    ctx.sound([185,310,125][ctx.comboStep],aim>0?.48:ctx.comboStep===2?2.7:1.6)
  }
  const take = p.takeDamage.bind(p)
  p.takeDamage=(...args)=>{
    const took=take(...args)
    if(took){chainUntil=0;chain=0;ctx.comboStep=0}
    return took
  }
  const strike=ctx.strike
  ctx.strike=()=>{
    strike()
    if (!p.active||p.usingUltimate||now()-lastHit<70) return
    const t=now()
    p.invulnerableUntil=Math.max(p.invulnerableUntil,t+175)
    ctx.vaulted=false
    chain=p.isDashing ? (ctx.comboStep===0 && chain%3!==0 ? 1 : chain+1) : t<chainUntil?chain+1:1
    if(ctx.comboStep===0 && t>=chainUntil)chain=1
    chainUntil=t+1320
    born=lastHit=t
    const air=!p.grounded||ctx.aim!==0
    if(p.isDashing||air){
      p.abilities.airDashUsed=false
      p.abilities.nextDashAt=t+125
      ctx.flash=t+175
    }
    if (chain%3===0)p.chargeUltimate(10)
    label.setText(chain+' ×  '+names[(chain-1)%3]+(chain%3===0?'   +10 Feather':'   ›   '+names[chain%3]))
    ctx.sound(395+Math.min(6,chain)*47)
  }
  // Carry the successful dash into its follow-up. Misses retain the full cooldown.
  const recoil=p.bounceFromDash.bind(p)
  p.bounceFromDash=()=>{
    const incoming=ctx.aim
    recoil()
    if(now()-lastHit>45)return
    if(incoming===0)b.setVelocity(-p.facing*(ctx.comboStep===2?240:125),ctx.comboStep===2?-410:-250)
    if(incoming===1)b.setVelocity(-p.facing*105,-475)
    if(incoming===-1)b.setVelocity(-p.facing*145,-290)
    p.recoilUntil=now()+78
  }
  const ended=p.abilities.endDash.bind(p.abilities)
  p.abilities.endDash=()=>{ended();ctx.comboStep=0}
  const visual=p.drawDashEffect.bind(p)
  p.drawDashEffect=(on,t)=>{
    visual(on,t)
    if(on)p.dashEffect.setRotation(Math.atan2(dashVector.y,dashVector.x))
  }
}
