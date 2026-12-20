Feather.encounters = function(ctx) {
  const {s,p,b,now}=ctx, art=Feather.art, boss=s.boss
  const gold=0xffcf7b, red=0xff805c, mint=0x82f3e7
  const help=(x,y,str)=>art(s.add.text(x,y,str,{fontFamily:'Georgia, serif',fontSize:'13px',
    strokeThickness:4,stroke:'#060f19',color:'#ffdeb1',align:'center'}).setOrigin(.5).setDepth(18))
  const icons=[help(920,179,DuckWeb.mobile?'Dash  ›  Dash  ›  Dash':'K  ›  K  ›  K   ·   Chain three hits'),
    help(1370,188,DuckWeb.mobile?'Aim up + Dash   ·   Strike again on hit':'↑ + K   ·   Strike again on hit'),
    help(2970,127,'Leap late. The jumper commits.'),
    help(3565,207,'A blue shield blocks a head-on dash.')]
  const group=[s.enemy,...s.extraEnemies]
  function guard(enemy,index) {
    const unit=enemy.body, jump=enemy.jumper, shield=enemy.pointed, training=index===0
    const fx=art(s.add.graphics().setDepth(13))
    let stage='patrol',until=0,dir=-1,lock=0, last=0
    const patrol=enemy.update.bind(enemy)
    const incoming=enemy.receiveDash.bind(enemy)
    const fall=enemy.defeat.bind(enemy)
    enemy.defeat=v=>{
      fx.clear()
      const x=unit.center.x,y=unit.center.y
      const burst=art(s.add.graphics().setDepth(16).setPosition(x,y))
      for(let j=0;j<9;j++){
        const a=j*2.4
        burst.lineStyle(j%2?1.5:3,j%2?gold:0xffefc9,1)
          .lineBetween(Math.cos(a)*11,Math.sin(a)*11,Math.cos(a)*28,Math.sin(a)*28)
      }
      s.tweens.add({targets:burst,scale:1.9,alpha:0,duration:260,ease:'Quad.easeOut',onComplete:()=>burst.destroy()})
      if(index===0)icons[0].setVisible(false)
      if(index===1)icons[1].setVisible(false)
      if(index===3)icons[2].setVisible(false)
      if(index===4)icons[3].setVisible(false)
      fall(v)
    }
    enemy.receiveDash=player=>{
      if(stage==='brace'&&(b.center.x-unit.center.x)*dir>0 && ctx.aim!==1) {
        player.dashImpact(enemy.dashBounds())
        player.bounceFromDash()
        stage='recover';until=now()+875
        ctx.sound(165,.62)
        return
      }
      incoming(player)
    }
    if(training)enemy.hp=enemy.maxHp=3
    unit.setMaxVelocity(300,900)
    if(training) {
      const damage=p.takeDamage.bind(p)
      p.takeDamage=(source,...rest)=>{
        if(!enemy.defeated && source===enemy.sprite.x && !p.isDashing){
          b.setVelocityX(b.center.x<source?-125:125)
          return false
        }
        return damage(source,...rest)
      }
    }
    if(!training && index>0 && !jump && !shield)enemy.hp=enemy.maxHp=2
    const awake=enemy.setAwake.bind(enemy)
    enemy.setAwake=on=>{
      awake(on)
      if(!on)fx.clear()
    }
    enemy.update=()=>{
      fx.clear()
      if(enemy.defeated||!unit.enable)return
      if(index===1)icons[1].setVisible(!s.courierInFlight)
      const t=now(), dx=b.center.x-unit.center.x,dy=b.center.y-unit.center.y
      const range=Math.abs(dx), u=unit.center.x,v=unit.bottom
      if(t<enemy.hurtUntil) {unit.setVelocityX(0);stage='recover';until=t+330;return}
      if(stage==='patrol'){
        patrol(false)
        if(training){
          unit.setVelocityX(enemy.direction*43)
          return
        }
        if(range<(jump?240:190)&&Math.abs(dy)<135&&unit.blocked.down&&t>last){
          stage=jump?'track':shield?'brace':'wind'
          until=t+(jump?725:shield?820:630)
          dir=Math.sign(dx)||dir
          lock=b.center.x
        }
      }
      if(stage==='brace'||stage==='wind'||stage==='track'){
        unit.setVelocityX(0)
        if(stage==='track'&&until-t>240){
          lock=Feather.clamp(b.center.x,u-162,u+162)
          dir=Math.sign(lock-u)||dir
        }
        enemy.direction=dir
        if(stage==='brace'){
          fx.lineStyle(3,mint,.98).beginPath().arc(u,unit.center.y,34,
            dir>0?-.95:Math.PI-.95,dir>0?.95:Math.PI+.95).strokePath()
        } else if(stage==='track'){
          fx.lineStyle(2,until-t>240?gold:red,.95).strokeEllipse(lock,v-3,50,9)
          for(let j=1;j<8;j++)fx.fillStyle(gold,.7).fillCircle(u+(lock-u)*j/8,v-28-Math.sin(j*Math.PI/8)*86,1.5)
        } else {
          fx.lineStyle(2,red,.78).lineBetween(u,v-6,u+dir*110,v-6)
            .fillStyle(red,1).fillTriangle(u+dir*116,v-6,u+dir*102,v-12,u+dir*102,v)
        }
        if(t>=until){
          stage='attack'
          until=t+(jump?680:395)
          unit.setVelocityX(jump?(lock-u)/.68:dir*268)
          if(jump)unit.setVelocityY(-500)
          ctx.sound(jump?375:220,.68)
        }
      } else if(stage==='attack'){
        const gap=Math.max(Math.abs(dx)-unit.halfWidth-b.halfWidth,Math.abs(dy)-unit.halfHeight-b.halfHeight)
        if(gap>=0&&gap<52&&Math.abs(dx)<72&&p.isDashing&&t-p.dashStartedAt<110&&Math.abs(dy)>38)ctx.dodge()
        if(t>=until||unit.blocked.left||unit.blocked.right){
          stage='recover';until=t+670;unit.setVelocityX(0)
        }
      } else if(stage==='recover'){
        unit.setVelocityX(0)
        fx.fillStyle(gold,.86)
        for(let j=-1;j<2;j++)fx.fillCircle(u+j*7,unit.top-10+Math.sin(t*.009+j)*2,1.75)
        if(t>=until){stage='patrol';last=t+760}
      }
    }
  }
  group.forEach(guard)
  // A first crossing with a harmless warning stripe teaches the height of the sweep.
  const stripe=art(s.add.graphics().setDepth(8))
  const practice=help(5905,256,'A low sweep   ·   Jump over the light')
  const telegraph=art(s.add.graphics().setDepth(20))
  const alert=help(320,76,'').setScrollFactor(0).setDepth(58).setVisible(false)
  const update=boss.update.bind(boss), throwBomb=boss.throwBomb.bind(boss),finish=boss.finish.bind(boss)
  let phaseTime=null, lastCycle=-1, bombCycle=-1, hitCycle=-1, soundCycle=-1,blockedUntil=0
  const sweep=(graphics,x,y,width,progress,hot)=>{
    const col=hot?red:gold
    graphics.fillStyle(col,hot?.4:.12).fillRect(x,y-15,width,18)
      .lineStyle(hot?3:1,col,hot?1:.7).lineBetween(x,y,x+width,y)
    for(let i=0;i<width;i+=44){
      const u=x+i+progress*14
      graphics.lineStyle(1.4,col,.84).beginPath().moveTo(u+7,y-12).lineTo(u,y-7).lineTo(u+7,y-2).strokePath()
    }
  }
  boss.throwBomb=t=>{if(phaseTime===null && boss.image.y<175)throwBomb(t)}
  const flinch=boss.flinch.bind(boss)
  boss.flinch=t=>{
    if(p.isDashing&&ctx.comboStep===2&&boss.health.hp>0)boss.health.damage(1)
    flinch(t)
    blockedUntil=t+380
    ctx.sound(113,.53)
    if(!DuckWeb.gentle)s.cameras.main.shake(80,.002)
  }
  const practiceUpdate=()=>{
    const off=b.center.x<5600||b.center.x>6250
    stripe.clear();practice.setVisible(!off)
    if(!off){
      const age=now()%2650
      if(age<1570)sweep(stripe,5785,345,253,Math.min(1,age/1250),age>1250)
    }
  }
  boss.update=press=>{
    const t=now()
    practiceUpdate()
    telegraph.clear();alert.setVisible(false)
    if(!boss.finished&&boss.started!==undefined&&boss.health.hp<=5&&phaseTime===null){
      phaseTime=t
      boss.nextSummon=Infinity
      boss.summonUntil=0
      ctx.sound(142,2.14)
      for(const m of boss.minions)if(!m.enemy.defeated)m.enemy.defeat()
      for(const bomb of boss.bombs){bomb.art.destroy();bomb.mark.destroy()}
      boss.bombs=[]
    }
    update(press)
    if(boss.finished||boss.started===undefined||p.usingUltimate||!p.active)return
    if(phaseTime===null)return
    const elapsed=t-phaseTime
    const cycle=Math.floor(elapsed/5200), age=elapsed%5200
    if(lastCycle!==cycle){
      lastCycle=cycle
      ctx.sound(255,1.2)
    }
    const center=Feather.clamp(b.center.x,9350,11100)
    const hot=age>=1620&&age<1960
    if(age<1960){
      sweep(telegraph,center-460,343,920,Math.min(1,age/1620),hot)
      alert.setVisible(true).setText(age<650&&cycle===0?'IRONWING  ·  SECOND WIND':hot?'LOW SWEEP':'Jump the amber line')
      const gap=Math.max(328-b.bottom,b.top-346)
      ctx.danger(boss,gap,1620-age)
      if(hot&&soundCycle!==cycle){
        ctx.resolve(boss,gap)
        soundCycle=cycle;ctx.sound(320,.31)
      }
      if(hot&&gap<=0&&hitCycle!==cycle&&t>=blockedUntil){
        if(p.takeDamage(boss.image.x,.5))hitCycle=cycle
      }
    } else if(age<3300) {
      if(bombCycle!==cycle){bombCycle=cycle;throwBomb(t);ctx.sound(310,.62)}
      alert.setText('Move clear of the ring').setVisible(true)
    } else if(age<4850) {
      boss.targetX=Feather.clamp(b.center.x+(boss.image.x>b.center.x?90:-90),9190,11300)
      boss.targetY=225
      boss.nextPattern=t+300
      boss.core.setTint(0xffdf78)
      alert.setText('Counter with a dash').setVisible(true)
    }
  }
  boss.finish=()=>{
    if(boss.finished)return
    const x=boss.image.x,y=boss.image.y
    telegraph.clear();alert.setVisible(false)
    for(let j=0;j<10;j++){
      const dir=j%2?1:-1, k=Math.floor(j/2)
      const plate=art(s.add.graphics().setPosition(x+dir*(50+k*12),y+k*9-30).setDepth(17))
      plate.fillStyle(0x293954,1).fillTriangle(0,0,dir*52,-11,dir*29,13)
        .lineStyle(2,gold).lineBetween(0,0,dir*52,-11)
      s.tweens.add({targets:plate,x:x+dir*(130+14*k),y:357,angle:dir*(112+k*48),alpha:0,
        duration:630+k*95,ease:'Quad.easeIn',onComplete:()=>plate.destroy()})
    }
    ctx.sound(390,.26)
    if(!DuckWeb.gentle)s.cameras.main.shake(240,.004)
    finish()
  }
}
