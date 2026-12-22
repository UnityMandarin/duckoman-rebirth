// The East Bell • opening sequence for Royal Hall
window.vespers = function (s, getFlags, remember) {
  const web = window.DuckWeb
  s.choiceMode = null
  s.courierInFlight = false
  const add = s.add,
    p = s.player,
    cam = s.cameras.main,
    clamp = (v) => Math.max(0, Math.min(1, v)),
    sin = Math.sin
  const img = (x, y, key, d) => add.image(x, y, key).setDepth(d)
  const captions = [
    'F  ·  Call the ducklings      /      Walk on to leave them',
    'Stay close. We’ll reach the lantern together.',
    'They’ll find their way. I hope.',
    'I should have stayed with them.\nF  ·  Bury them      /      Walk on',
    'I’m sorry, little ones.',
    'That’s our signal. Come on!',
    'The east gate is open.',
    '← Climb the left steps',
    'Jump up to ring the bell',
    'A spark from IronWing  ·  +25 charge',
    'IronWing? Get down!',
    'All three safe  ·  East lantern saved  ·  Hearts restored',
    'Lantern lit · Hearts restored',
    'Duckoman down\nPress a movement key or jump to reset',
    'J · THROW',
    'FALLING PILLAR',
    'A/D   Move      Shift   Sprint      Space   Jump      K   Dash      J   Throw      U   Ultimate      Esc   Menu',
    'U   ·   ULTIMATE',
    'U   ·   READY',
    'Save',
    'Leave',
    'Guilt',
    'Pass',
  ]
  const type = s.textures.get('lettering')
  captions.forEach((q, i) => {
    if (!type.has('t' + i)) type.add('t' + i, 0, 0, 96 * i, 1280, 96)
  })
  const fx = s.textures.get('court-effects')
  for (const [name, col, row] of [
    ['dust', 2, 0],
    ['impact', 0, 1],
    ['shock', 1, 1],
    ['spark', 1, 2],
    ['lane', 0, 0],
  ])
    if (!fx.has(name)) fx.add(name, 0, col * 512, row * 341, 512, 341)
  const effect = (name, x, y, w, h, d = 8) =>
    add.image(x, y, 'court-effects', name).setDepth(d).setDisplaySize(w, h)
  function label(x, y, text) {
    const a = add.image(x, y, 'lettering', 't0').setScale(0.5).setDepth(21)
    a.setText = (str) => {
      const i = captions.indexOf(str)
      if (i >= 0 && a.frame.name !== 't' + i) a.setFrame('t' + i)
      return a.setVisible(i >= 0)
    }
    return a.setText(text)
  }
  const hud = (x, y, index) => label(x, y, captions[index]).setScrollFactor(0).setDepth(54)
  const keys = Feather.art(add.text(320,385,
    'A/D   Move      Shift   Sprint      Space   Jump / Glide      K   Dash      J   Throw      H   Heal      U   Ultimate',
    {fontFamily:'Georgia, serif', fontSize:'11px', color:'#fae8c1', stroke:'#04101d', strokeThickness:4})
    .setOrigin(.5).setScrollFactor(0).setDepth(54)),
    power = hud(112, 62, 17),
    saved = hud(320, 93, 12),
    down = hud(320, 190, 13)
  const warning = hud(512, 100, 15)
  const throwLabel = label(0, 0, captions[14]).setScale(0.39)
  const warningStrip = effect('lane', 2030, 350, 110, 37, 7)
  const dash = add
    .image(269, 62, 'quality-chapter-hud', 'chapter-hud-dash-fill')
    .setOrigin(0, 0.5)
    .setDisplaySize(85, 12)
    .setScrollFactor(0)
    .setDepth(51)
  const rim = add
    .image(269, 62, 'quality-chapter-hud', 'chapter-hud-dash-frame')
    .setOrigin(0, 0.5)
    .setDisplaySize(85, 12)
    .setScrollFactor(0)
    .setDepth(52)
  let inside = true
  const guard = (o) => {
    if (
      o.depth < -1 ||
      ['Graphics', 'Rectangle', 'Ellipse', 'Circle', 'Polygon', 'Line', 'Text', 'Arc'].includes(
        o.type,
      ) ||
      o.texture?.source?.[0]?.isCanvas
    ) {
      const test = o.willRender
      o.willRender = function (camera) {
        return (
          (!inside || o.courtArt) && test.call(this, camera)
        )
      }
    }
  }
  s.children.list.forEach(guard)
  s.events.on('addedtoscene', guard)
  const parent = document.querySelector('#game')
  parent.classList.add('palace')
  s.events.once('shutdown', () => {
    parent.classList.remove('palace')
    s.events.off('addedtoscene', guard)
  })
  function weather(x, t) {
    const show = x < 2880
    if (inside !== show) {
      inside = show
      parent.classList.toggle('palace', show)
      if (!inside) web.showSpeech('')
    }
    keys.visible = inside && !web.mobile && !s.adventure?.talking
    power.visible = dash.visible = rim.visible = inside
    if (inside && !s.choiceMode && p.active) {
      const conversation = s.adventure
      const talking = !!conversation?.talking
      const prompt = conversation?.prompt?.visible && p.canAct && !p.usingUltimate
      web.showSpeech(
        talking
          ? conversation.panel?.[1]?.text
          : prompt
            ? web.mobile
              ? 'Pippit'
              : 'F · Talk to Pippit'
            : '',
        talking,
      )
      if (talking || prompt) {
        keys.visible = false
        lineEnd = 0
      }
    } else web.showSpeech('')
    if (!p.usingUltimate) {
      s.hud.swordFrame.setVisible(inside)
      s.hud.swordFill.setVisible(inside && p.ultimateCharge > 0)
    }
    if (!inside) {
      saved.visible = down.visible = throwLabel.visible = warning.visible = warningStrip.visible = false
      return
    }
    power.setFrame(p.ultimateCharge >= 100 ? 't18' : 't17')
    dash.setCrop(0, 0, Math.round(505 * p.dashCharge), 140).setAlpha(p.dashDisabled ? 0.3 : 1)
    const message = s.mechanisms.caption
    saved.setText(web.temporary && message.text.includes('saved') ? captions[12] : message.text)
    saved.visible =
      saved.visible && message.visible && message.alpha > 0 && s.time.now < s.mechanisms.captionUntil
    down.visible = !p.active
    throwLabel
      .setPosition(s.throwable.sprite.x, s.throwable.sprite.y - 43)
      .setVisible(s.throwable.state === 'CARRIED')
    warning.visible = warningStrip.visible = s.pillar.warning.visible
    warningStrip.setAlpha(0.72 + 0.25 * sin(t / 67))
  }
  // Coordinates reference Luna's approved transparent sheet at native resolution.
  const atlas = s.textures.get('companions')
  const frames = {
    stand: [146, 329, 105, 138],
    step: [335, 326, 116, 142],
    look: [547, 329, 101, 140],
    still0: [767, 358, 144, 102],
    still1: [988, 357, 150, 103],
    still2: [1213, 365, 160, 95],
    belfry: [22, 475, 298, 288],
    gate: [335, 486, 370, 265],
    light: [736, 508, 215, 230],
    ledge: [1016, 550, 482, 184],
    flowers: [10, 842, 299, 143],
    stone: [319, 805, 195, 185],
    willow: [506, 764, 306, 241],
    chapel: [812, 695, 202, 294],
    fence: [1117, 806, 410, 184],
  }
  for (const [name, rect] of Object.entries(frames)) if (!atlas.has(name)) atlas.add(name, 0, ...rect)
  function prop(name, x, y, w, d) {
    const frame = atlas.get(name)
    return add
      .image(x, y, 'companions', name)
      .setOrigin(0.5, 1)
      .setScale(w / frame.width)
      .setDepth(d)
  }
  for (const o of [...s.children.list]) {
    if (o.texture?.key === 'masonry' && o.x < 2560 && o.y < 360 && o.depth === 2) {
      const platform = s.allPlatforms.find((a) => a.x === o.x && a.height === 24)
      if (!platform) continue
      o.setVisible(false)
      // EastBell draws the painted terraces on these same surfaces.
    }
    if (o.texture?.key === 'rest-lantern' && o.x === 2630)
      o.setTexture('companions', 'light').setDisplaySize(71, 76)
  }
  const gate = prop('gate', 740, 360, 194, 4)
  for (const [x, y, w] of [
    [1155, 360, 186],
    [2445, 361, 148],
  ])
    prop('fence', x, y, w, -0.25).setTint(0x8eabba)
  for (const [x, y, w] of [
    [908, 106, 126],
    [1945, 110, 151],
    [2612, 101, 133],
  ])
    prop('willow', x, y, w, -0.25).setTint(0x71919b)

  const hint = label(538, 250, 'Jump up to ring the bell')
  const stop = add.rectangle(740, 40, 68, 640, 0, 0)
  s.physics.add.existing(stop, true)
  s.physics.add.collider(p.sprite, stop)
  s.enemy.setPatrolBounds({ left: 952, right: 1100 })
  const flags = getFlags()
  let follow = flags.includes('east-follow'),
    left = flags.includes('east-left')
  let buried = flags.includes('east-buried'),
    passed = flags.includes('east-passed')
  if (buried || passed) left = true
  if (left) follow = false
  // Earlier saves past the bell have no recorded choice. Do not send them back to the start.
  const legacy = !left && !follow && (s.checkpointX >= 2630 || p.sprite.x > 740)
  if (legacy) follow = true
  s.broodSafe = follow
  // The same size order, spacing and subtle plumage variations recur at the lantern.
  const flock = [
    { frame: 'stand', width: 30, rest: 40, tint: 0xfff6df },
    { frame: 'look', width: 24, rest: 33, tint: 0xffd6a6 },
    { frame: 'step', width: 28, rest: 38, tint: 0xfffef9 },
  ]
  const liveX = (i) => 171 + i * 47
  const stillX = (i) => 2458 + i * 47
  const chicks = flock.map((bird, i) =>
    prop(bird.frame, liveX(i), 360, bird.width, 9).setOrigin(0.5, 0.98).setTint(bird.tint),
  )
  const fallen = flock.map((bird, i) =>
    prop('still' + i, stillX(i), 360, bird.rest, 8)
      .setTint(bird.tint)
      .setVisible(false),
  )
  if (follow) {
    const atHome = s.checkpointX >= 2630
    chicks.forEach((a, i) =>
      a.setPosition(
        atHome ? 2473 + i * 44 : Math.max(18, p.sprite.x - 41 - 31 * i),
        atHome ? 360 : p.sprite.y + 20,
      ),
    )
  }
  const grave = [prop('stone', 2532, 360, 65, 7), prop('flowers', 2532, 362, 101, 8)]
  grave.forEach((a) => a.setVisible(buried))
  // A choice owns input and physics from the first look through the last step.
  const face = p.visual
  const smooth = (x) => {
    x = clamp(x)
    return x * x * (3 - 2 * x)
  }
  const panels = [0, 1].map((i) => {
    const x = 196 + i * 248
    const back = add
      .image(x, 116, 'quality-chapter-hud', 'chapter-hud-backplate')
      .setDisplaySize(239, 52)
      .setScrollFactor(0)
      .setDepth(102)
    const words = label(x, 117, '').setScrollFactor(0).setDepth(103)
    return { back, words, x }
  })
  function menu(show = false) {
    web.ask(s, show ? pick : null, meeting)
    panels.forEach(({ back, words }, i) => {
      back.setVisible(show && meeting)
      words.setText(show && meeting ? captions[21 + i] : '')
    })
  }
  let meeting = false,
    startTime = 0,
    base,
    origin,
    finishAt = 0,
    hidden = [],
    event = -1
  menu()
  const change = (mode) => {
    s.choiceMode = mode
    startTime = t
    event = -1
  }
  // The opening conversation is local to this encounter. The later lantern
  // still owns its own camera, buttons and story events.
  const talk=document.getElementById('bell-talk')
  const verse=talk.querySelector('.bell-verse')
  const names=talk.querySelector('.bell-names')
  const next=talk.querySelector('button')
  const birdNames=['Clover','Bean','Sunny']
  const parts=birdNames.map((name,i)=>({
    name,tag:names.children[i],wing:.24,bill:0,closed:i===2,right:false,
    rise:0,vy:0,lean:0,move:0,goal:0
  }))
  // The cue times only control acting. Each line waits for a new input.
  const lines=[
    [0,'One, two… and me! Three!', [.04,.45,.66,1.01,1.43,1.69]],
    [1,'Count me again! I wanna be four!', [.02,.23,.46,.65,1.02,1.21,1.39,1.65,1.9]],
    [0,'Bean, I already counted you!', [.06,.42,.57,.75,.95,1.12,1.33,1.57]],
    [2,'Hey! He can be four!', [.04,.55,.75,.98,1.23]],
    [2,'You’re coming with us, right?', [.03,.27,.45,.74,.97,1.5]]
  ]
  const parting=[
    [1,'Wait! Where are you going?',[.04,.44,.61,.8,1.04,1.23]],
    [2,'But… you were gonna be four.',[.08,.79,.98,1.14,1.33,1.6,1.91]],
    [0,'It’s okay. We’re still three.',[.06,.23,.48,1.22,1.49,1.94]]
  ]
  const huddle=[6,-10,-25]
  let goodbyeStarted=0, replyFrame=0, framedAt=0
  function leaveLine(index) {
    const [who,text]=parting[index]
    page=index
    spokenAt=t
    previousBeat=-1
    names.hidden=false
    caption(who,text)
    next.hidden=false
    next.textContent=(index===2?'Continue':'Next')+(web.mobile?'  ›':'  ·  Space')
    s.bellAdvance=()=>{
      if(!s.sys.isActive() || s.choiceMode!=='goodbye' || t-spokenAt<300) return
      if(index<2) return leaveLine(index+1)
      next.hidden=names.hidden=true
      caption(-1,'')
      s.bellAdvance=null
      cleanKeys()
      change('parting')
    }
  }
  function goodbye(u,ending) {
    const sec=(t-spokenAt)/1000
    const quiet=web.gentle
    const close=page===2?smooth(sec/1.65):0
    const lean=quiet ? .3 : 1
    const walk=smooth(u/.87)
    pose(origin+(finishAt-origin)*walk,2*walk,-6*walk,quiet?0:walk*Math.PI*2)
    let bill=0
    if(!ending) {
      parting[page][2].forEach((at,k)=>{
        bill=Math.max(bill,sin(Math.PI*clamp((sec-at)/.19))**2)
        if(k===0 && previousBeat<at && sec>=at) tone([610,895,735][speaking],.26,.028,0,.76)
      })
      previousBeat=sec
    }
    const step=smooth((u-.17)/.29)+smooth((u-.52)/.29)
    parts.forEach((a,i)=>{
      const reach=i===0?close:i===1?step/2:page===0?0:page===1 ? .25*smooth(sec/.9):.25+.75*close
      const lift=quiet?0:i===1?3*Math.abs(sin(step*Math.PI)):2*Math.abs(sin(reach*Math.PI*2))
      a.right=i===0 && page===2
      a.closed=(i===2 && page===1 && sec>.24 && sec<.77) || (page===2 && i!==0 && close>.76)
      a.bill=i===speaking?bill:0
      a.wing=i===0 ? .18+.74*close:i===1 ? .16+.54*sin(step*Math.PI/2):.16*(1-reach)
      const dip=i===1?step*4:i===2?10*reach:6*close
      chicks[i].setPosition(liveX(i)+huddle[i]*reach,360-lift)
        .setAngle(lean*(a.right?1:-1)*(dip-3*a.bill))
    })
  }
  let speaking=-1, page=-1, spokenAt=0, previousBeat=-1, lastAct=0
  function caption(who,text) {
    speaking=who
    verse.hidden=!text
    verse.firstElementChild.textContent=text ? (birdNames[who] || 'Duckoman') : ''
    verse.lastElementChild.textContent=text || ''
    parts.forEach((a,i)=>a.tag.classList.toggle('speaking',who===i))
  }
  function readLine(index) {
    // The zoom uses page -1 only while no line is on screen.
    const [who,text]=lines[index]
    page=index
    spokenAt=t
    previousBeat=-1
    talk.classList.toggle('golden',index===lines.length-1)
    caption(who,text)
    next.hidden=false
    next.textContent=(page===lines.length-1?'Choose':'Next')+(web.mobile?'  ›':'  ·  Space')
    s.bellAdvance=()=>{
      if(!s.sys.isActive() || s.choiceMode!=='look' || t-spokenAt<220) return
      if(page+1<lines.length) {
        readLine(page+1)
        return
      }
      s.bellAdvance=null
      next.hidden=true
      // Keep Sunny’s question visible behind the reply controls.
      cleanKeys()
      change('ask')
      menu(true)
    }
  }
  function enterMeeting() {
    s.bellPerformance=parts
    s.bellAdvance=null
    lastAct=t
    page=-1
    replyFrame=0; framedAt=t
    talk.classList.remove('golden')
    talk.hidden=false
    talk.style.opacity='0'
    names.hidden=true
    next.hidden=true
    caption(-1,'')
    for(const a of parts) a.tag.textContent=a.name
    next.onclick=()=>{
      s.bellAdvance?.()
      s.game.canvas.focus({preventScroll:true})
    }
  }
  function endMeeting() {
    if(s.bellPerformance!==parts) return
    s.bellAdvance=s.bellPerformance=null
    talk.classList.remove('golden')
    talk.hidden=next.hidden=true
    next.onclick=null
    chicks.forEach(a=>a.setAngle(0))
  }
  function actTogether(mode,u) {
    const quiet=web.gentle
    const dt=Math.min(.05,(t-lastAct)/1000)
    lastAct=t
    const waiting=mode==='ask'
    if(!waiting && page<0 && u>=.88) readLine(0)
    const beat=waiting || page<0 ? -1 : page
    const sec=(t-spokenAt)/1000
    const pulse=(start,length)=>{
      const q=clamp((sec-start)/length)
      return Math.sin(q*Math.PI)**2
    }
    // Hops carry over a page turn. A second impulse needs solid ground.
    function jump(i,at,height,shift=0) {
      if(previousBeat>=at || sec<at) return
      const a=parts[i]
      if(a.rise>0) return
      a.vy=Math.sqrt(2*1380*height)*(quiet ? .34 : 1)
      a.goal=shift*(quiet ? .35 : 1)
    }
    if(beat===0){
      jump(1,.02,4)
      jump(2,.45,5)
      jump(0,1,3)
    } else if(beat===1){
      jump(1,.05,10,-3)
      jump(1,1.58,15,0)
    } else if(beat===2){
      jump(0,.12,3,3)
    } else if(beat===3){
      jump(2,.05,10,-5)
      jump(0,.65,3,0)
    } else if(beat===4){
      jump(2,.12,4,0)
    }
    let bill=0
    if(beat>=0) {
      const notes=lines[beat][2]
      notes.forEach((at,k)=>{
        bill=Math.max(bill,pulse(at,.17)*(k%3===0?1:.76))
        if(previousBeat<at && sec>=at && (k===0 || k===notes.length-1)) {
          const f=[628,948,772][speaking]
          tone(f*(k?1.11:1),.135,.032,0,k ? .87 : 1.24)
        }
      })
    }
    previousBeat=sec
    parts.forEach((a,i)=>{
      const bird=chicks[i], me=i===speaking
      const phase=t*.0037+i*1.87
      a.rise+=a.vy*dt-690*dt*dt
      a.vy-=1380*dt
      if(a.rise<=0) {a.rise=0;a.vy=0}
      a.move+=(a.goal-a.move)*(1-Math.exp(-dt*19))
      a.bill=me?bill:0
      const count=beat===0 && i===0 ? pulse(.01,.36)+pulse(.42,.36)+pulse(.94,.39) : 0
      const point=beat===3 && i===2 ? pulse(.35,1.35) : 0
      const shy=i!==2 ? 0 : waiting ? .55 : beat===4 ? pulse(.68,1.23) : 0
      const flutter=a.rise>0 ? .32+.31*sin(t*.047+i) : 0
      const wing=.17+.06*sin(phase)+.22*a.bill+.44*count+.69*point+flutter-.14*shy
      a.wing+=(clamp(wing)-a.wing)*(1-Math.exp(-dt*(quiet?6:22)))
      const blinking=(t+870*i)%(2650+317*i)<120
      a.closed=blinking || (i===2 && (beat===0 || page<0 || (beat===1 && sec<1.64))) ||
        (i===1 && beat===1 && sec>1.6 && sec<1.79)
      // Clover looks back for the count. All three turn to Duckoman
      // when Sunny offers him the fourth spot.
      a.right=i===0 ? beat>=0 && (beat<=2 || (beat===3 && sec<.72)) :
        i===1 && beat===3 && sec<.5
      const lean=(a.right?1:-1)*(count*10+point*9+shy*8+a.bill*4+
        (me?2:0)+sin(phase)*1.8)+(a.vy*.023)
      a.lean+=(lean*(quiet ? .32 : 1)-a.lean)*(1-Math.exp(-dt*15))
      bird.setPosition(liveX(i)+a.move,360-a.rise).setAngle(a.lean)
    })
    const attention=beat===3 ? smooth((sec-.54)/.58) : beat===4 || waiting ? 1 : 0
    face.angle-=attention*5
    names.hidden=page<0 || waiting || page===lines.length-1
  }
  function pick(i) {
    if (s.choiceMode !== 'ask' || !s.sys.isActive()) return
    cleanKeys()
    menu()
    if (!meeting) {
      talk.classList.remove('golden')
      names.hidden=true
      for (const part of parts) {
        part.move=part.goal=part.rise=part.vy=0
        part.bill=0
      }
      if(i) {
        left=true
        remember('east-left')
        finishAt=Math.min(origin,111)-12
        change('goodbye')
        goodbyeStarted=t
        leaveLine(0)
      } else {
        caption(3,'Okay. I’ll be four.')
        change('rescue')
      }
      return
    }
    change(i ? 'pass' : 'dig')
  }
  // Real buttons above the image plates handle both taps and keyboard navigation.
  function cleanKeys() {
    web.clearInput()
    s.input.keyboard?.resetKeys()
    s.inputController.resetQueued = false
    s.inputController.read()
  }
  s.events.once('shutdown', () => {
    endMeeting()
    if (base && s.choiceMode) cam._follow = base.follow
    s.choiceMode = null
    web.ask(s, null, false)
    web.showSpeech('')
  })
  const soil = grave[1].setDepth(12).setCrop(0, 47, 299, 96)
  grave[0].setVisible(false)
  if (!atlas.has('bloom')) atlas.add('bloom', 0, 108, 841, 34, 41)
  const bloom = prop('bloom', 2532, 333, 18, 14).setVisible(buried)
  const earth = effect('dust', 2521, 350, 68, 28, 13).setVisible(false)
  const glow = effect('impact', 2550, 192, 900, 550, 44).setBlendMode('ADD').setVisible(false)
  const hasFlies = s.textures.exists('court-fly')
  const flies = hasFlies
    ? [0, 1, 2].map(() => img(0, 0, 'court-fly', 15).setDisplaySize(7, 5).setVisible(false))
    : []
  function rumble(sec, amp, hz) {
    const a = s.sound.context
    if (!a || s.sound.mute || a.state === 'closed') return
    const buf = a.createBuffer(1, Math.floor(a.sampleRate * sec), a.sampleRate),
      data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = a.createBufferSource(),
      lp = a.createBiquadFilter(),
      g = a.createGain()
    src.buffer = buf
    lp.frequency.value = hz
    g.gain.setValueAtTime(amp, a.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + sec)
    src.connect(lp)
    lp.connect(g)
    g.connect(s.sound.destination)
    src.start()
  }
  function begin(later) {
    meeting = later
    origin = p.sprite.x
    finishAt = origin
    base = {
      y0: p.sprite.y,
      z: cam.zoom / s.hudCamera.zoom,
      x: cam.scrollX,
      y: cam.scrollY,
      follow: cam._follow,
    }
    cam._follow = null
    cleanKeys()
    web.showSpeech('')
    p.abilities.cancelTransient()
    p.dashMomentum = 0
    p.setCrouching(false)
    p.body.setAllowGravity(true).setVelocity(0)
    s.physics.world.pause()
    lineEnd = 0
    hidden = s.children.list.filter((o) => o.scrollFactorX === 0 && o.visible)
    p.ghosts?.images?.forEach((g) => g.setVisible(false))
    if (later) {
      wing.visible = core.visible = false
      feathers.forEach((a) => (a.visible = false))
      // Keep the lantern behind the reaction. Its bright core returns after the choice.
      const light = s.hallLights?.[0]?.marker
      if (light?.visible) {
        hidden.push(light)
        light.visible = false
      }
    }
    if (!later) enterMeeting()
    change('look')
  }
  function pose(x, dip = 0, angle = 0, walk = 0, reverse = false) {
    s.courtPose = {walk, dip, angle, reverse, reach:0, bow:0}
    face.setVisible(true).clearTint().setAlpha(1).setFlipX(reverse).setAngle(angle)
    const h = 60 - Math.max(0, dip) * 0.48
    face.setDisplaySize(DUCKOMAN_SIZE.rigWidth, h).setPosition(x, 360 - h * 0.44 + dip * 0.25 - Math.abs(sin(walk)) * 3)
  }
  function choices(x) {
    const lost = left && delivered && !buried && x > 1550
    fallen.forEach((a) => (a.visible = lost))
    flies.forEach((a, i) =>
      a
        .setVisible(lost)
        .setPosition(stillX(i) + 12 * sin(t / 193 + i), 321 + i * 5 + 6 * sin(t / 126 + i * 4)),
    )
    if (
      !s.choiceMode &&
      p.canAct &&
      !p.usingUltimate &&
      !s.adventure?.talking &&
      !s.physics.world.isPaused
    ) {
      if (!follow && !left && x >= 110) begin(false)
      if (left && delivered && !passed && !buried && x >= 2585 && x < 2810) begin(true)
    }
    if (!s.choiceMode) return false
    p.ghosts?.images?.forEach((g) => g.setVisible(false))
    line.alpha = 0
    s.hud.swordFill.setVisible(false)
    s.hud.swordFrame.setVisible(false)
    warning.visible = warningStrip.visible = saved.visible = throwLabel.visible = false
    hidden.forEach((o) => (o.visible = false))
    keys.visible = power.visible = rim.visible = dash.visible = hint.visible = false
    const mode = s.choiceMode,
      u = (t - startTime) / 1000,
      r = (a, b) => smooth((u - a) / (b - a))
    if (meeting) {
      const z = mode === 'look' ? r(0, 0.9) : mode === 'release' ? 1 - r(0, 0.52) : 1
      const factor = web.gentle ? 1.2 : 1.76
      cam.setZoom(base.z * s.hudCamera.zoom * (1 + z * (factor - 1)))
      cam.scrollX = base.x + z * (2535 - 320 / factor - base.x)
      cam.scrollY = base.y + z * (412 - 400 / factor - base.y)
    } else {
      // Keep the four faces in frame as we push in, then give the birds
      // space to land to the left of Duckoman on the way out.
      const z=mode==='look' ? r(0,1.05) : mode==='release' ? 1-r(0,left?1.22:.52) : 1
      const widen=mode==='rescue' ? r(.05,1.17) : mode==='release' && follow ? 1 : 0
      // Leave the rightmost 29% for replies, using camera framing only.
      const asking=mode==='ask' || (mode==='look' && page===lines.length-1)
      const step=Math.min(.05,Math.max(0,(t-framedAt)/1000))/.36
      framedAt=t
      replyFrame=web.gentle ? +asking : clamp(replyFrame+(asking?step:-step))
      const room=smooth(replyFrame)
      const factor=web.gentle ? 1.55 : 2.42-widen*.53-room*.50
      const focus=182-26*widen+room*40
      const zoom=1+z*(factor-1)
      cam.setZoom(base.z*s.hudCamera.zoom*zoom)
      cam.scrollX=((1-z)*base.x+z*Math.max(0,focus*factor-320))/zoom
      cam.scrollY=((1-z)*base.y+z*(339.1*factor-304+room*55))/zoom
      talk.style.opacity=z
    }
    const stopX = meeting ? 2615 : Math.min(origin, 111)
    const readyX = 120
    if (mode === 'look' || mode === 'ask') {
      const turn = mode === 'ask' ? 1 : r(0.12, 0.55)
      pose(
        origin + (stopX - origin) * turn,
        turn * (meeting ? 4 : 1),
        turn * (meeting ? -14 : 6),
        meeting ? turn * 3.14 : 0,
        meeting ? turn > 0.45 : turn < 0.45 && p.facing < 0,
      )
      if (!meeting) actTogether(mode,u)
      if (mode === 'look' && meeting) {
        // One restrained double take, followed by silence before the decision.
        const notice = r(0.48, 0.74) - r(0.84, 1.15)
        face.x -= notice * 6
        face.angle -= notice * 5
      }
      if (mode === 'look') face.y += (base.y0 - 340) * (1 - r(0, 0.42))
      if (meeting && mode === 'look' && u > 2.38) {
        change('ask')
        menu(true)
      }
    } else if (mode === 'goodbye' || mode === 'parting') {
      goodbye((t-goodbyeStarted)/1000,mode==='parting')
      if(mode==='parting' && u>.56 && t-spokenAt>1720) change('release')
    } else if (mode === 'rescue') {
      const reach = r(0, 0.46),
        rise = r(1.8, 2.26)
      const nod = Math.sin(Math.PI * clamp((u - 0.4) / 1.48) * 3) ** 2
      pose(
        stopX + (readyX - stopX) * reach + nod * 5,
        8 * (reach - rise) + nod * 3,
        17 * (reach - rise) + nod * 8,
      )
      s.courtPose.reach = reach - rise + nod * 0.25
      chicks.forEach((a, i) => {
        // Keep the tops of all three arcs clear of Duckoman's answer.
        const flight=clamp((u-.4-i*.43)/.75)
        const h=smooth(flight)
        const lift=(36+3*i)*4*flight*(1-flight)
        const end = 83 - 31 * i
        const act=parts[i]
        act.right=h>.83
        act.wing=.26+Math.sin(h*Math.PI)*(.4+.32*sin(u*38+i))
        act.closed=h>.87 && h<.98
        act.bill=h>.18 && h<.79 ? .8 : 0
        a.setAngle(Math.sin(h*Math.PI*2)*7)
        a.setDepth(41)
          .setPosition(liveX(i) + (end - liveX(i)) * h, 360 - lift)
          .setFlipX(h < 0.83)
          .setFrame(h > 0 && h < 1 ? 'step' : flock[i].frame)
          .setScale(flock[i].width / a.frame.width)
        if (event < i && h > 0.52) {
          event = i
          tone(780 + i * 140, 0.31, 0.055, 0, 1.38)
        }
      })
      if(u>1.89) verse.hidden=true
      if (u > 2.38) {
        chicks.forEach((a) => a.setDepth(9))
        follow = s.broodSafe = true
        remember('east-follow')
        finishAt = readyX
        change('release')
      }
    } else if (mode === 'dig') {
      const approach = r(0, 0.72),
        kneel = r(0.69, 1.07) - r(6.85, 7.28)
      const bow = r(7.58, 8.16) - r(8.95, 9.42),
        exit = r(9.55, 10.65)
      const dig = clamp((u - 1.07) / 1.72),
        push = clamp((u - 5.05) / 1.34)
      const work = sin(Math.PI * 3 * (dig + push)) ** 2
      const offer = r(6.36, 6.97),
        place = r(6.22, 6.56) - r(6.7, 7.1)
      const lower = [0, 1, 2].map((i) => r(2.86 + (2 - i) * 0.67, 3.66 + (2 - i) * 0.67))
      const careful = lower.reduce((sum, f) => sum + sin(Math.PI * f), 0)
      const px = stopX - 21 * approach - work * 11 - place * 18 - careful * 9 + exit * 55
      pose(
        px,
        9 * kneel + work * 4 + bow * 7 + careful * 3,
        -12 * kneel - 20 * work - 32 * bow - 15 * place - 14 * careful,
        approach * 9 + exit * 8,
        exit < 0.06,
      )
      s.courtPose.reach = work + careful + place
      s.courtPose.bow = bow
      const n = Math.floor((dig + push) * 3)
      if (n !== event && n < 6 && ((dig > 0 && n < 3) || push > 0)) {
        event = n
        rumble(0.36, 0.19, 1150)
      }
      earth
        .setVisible(work > 0.02)
        .setPosition(2554 - work * 10, 353 - work * 7)
        .setAlpha(work * 0.78)
      flies.forEach((a) => a.setAlpha(1 - r(0.8, 1.5)))
      fallen.forEach((a, i) => {
        const f = lower[i],
          ease = smooth(f / 0.61),
          sink = smooth((f - 0.44) / 0.56)
        a.x = stillX(i) + (2533 - stillX(i)) * ease
        a.setY(360 - 9 * sin(ease * Math.PI) + sink * a.displayHeight)
        a.setCrop(0, 0, a.frame.width, Math.max(1, Math.ceil(a.frame.height * (1 - sink)))).setVisible(
          f < 1,
        )
      })
      const fill = r(5.05, 6.35)
      soil
        .setVisible(dig > 0)
        .setPosition(2561 - 29 * fill, 361)
        .setDisplaySize(42 * dig + 59 * fill, 13 * dig + 35 * fill)
      bloom
        .setVisible(offer > 0)
        .setPosition(2552 - 20 * offer, 339 - 6 * offer - 8 * sin(offer * Math.PI))
        .setAngle(62 * (1 - offer))
      if (u > 10.67) {
        buried = true
        remember('east-buried')
        finishAt = 2649
        change('release')
      }
    } else if (mode === 'pass') {
      const step = r(0.2, 0.66),
        go = r(1.29, 2.87),
        flash = r(0.67, 0.76) - r(0.76, 1.05)
      pose(
        stopX + 8 * step + (2649 - stopX - 8) * go,
        3 * (1 - step),
        -11 * (1 - step),
        step * 3.14 + go * 4,
        step < 0.13,
      )
      const light = flash * (web.gentle ? 0.12 : 1)
      glow.setVisible(light > 0).setAlpha(0.47 * light)
      if (u > 1.04 && event < 0) {
        event = 0
        rumble(2.8, 0.76, 174)
        rumble(0.42, 0.23, 940)
        tone(96, 2.15, 0.14, 0, 0.32)
      }
      if (u > 2.91) {
        passed = true
        remember('east-passed')
        finishAt = 2649
        change('release')
      }
    } else if (mode === 'release') {
      // Keep the final pose through the camera pullback, even when physics is paused.
      if (!meeting && left) {
        goodbye((t-goodbyeStarted)/1000,true)
        const soften=r(.65,1.22)
        face.angle*=1-soften
        parts[0].right=soften<.65
        parts[0].wing=.92-.69*soften
        chicks.forEach(a=>{a.angle*=1-soften})
      } else pose(finishAt)
      if (!meeting && !left) parts.forEach((a,i)=>{
        a.closed=false
        a.bill=0
        a.wing=.23
        chicks[i].setAngle(left ? -7*(web.gentle ? .3 : 1)*(1-r(0,.52)) : 0)
      })
      if (u < (!meeting && left ? 1.22 : .52)) return true
      if(!meeting) endMeeting()
      cleanKeys()
      hidden.forEach((o) => {
        if (o.scene) o.visible = true
      })
      p.body.reset(finishAt, 340)
      p.facing = 1
      cam._follow = base.follow
      cam.setZoom(base.z * s.hudCamera.zoom)
      s.physics.world.resume()
      s.choiceMode = null
      if (follow && !meeting) say('Stay close. We’ll reach the lantern together.', 1850)
      if (meeting) {
        beacon.setVisible(true)
        lineEnd = 0
      }
    }
    return true
  }
  const beacon = effect('spark', 2630, 330, 90, 75),
    halo = effect('spark', 556, 114, 108, 80).setAlpha(0)
  const prize = img(1370, 75, 'ironwing-eye', 7).setDisplaySize(29, 29)
  const aura = effect('spark', 1370, 75, 68, 55)
  const wave = effect('shock', 556, 128, 180, 70).setVisible(false)
  const cloud = effect('dust', 2030, 333, 196, 81)
  const strike = effect('impact', 2030, 316, 165, 120)
  const wing = img(0, 0, 'robot', 0).setDisplaySize(104, 104).setTint(0xe9d6c2)
  const feathers = [-1, 1].map((d) =>
    img(0, 0, 'bronze-wing', -0.5)
      .setDisplaySize(117, 98)
      .setFlipX(d < 0)
      .setOrigin(d < 0 ? 0.82 : 0.18, 0.74),
  )
  const core = effect('spark', 0, 0, 41, 34)
  let rescued = s.checkpointX >= 2630,
    open = rescued || p.sprite.x > 740,
    rang = -5000,
    fly = 0,
    home = 0,
    land = 0,
    t = 0
  let history = [],
    line = label(0, 0, '').setScrollFactor(0),
    lineEnd = 0

  // Record the support under Duckoman, never a midair height for birds to copy.
  const between=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
  const terrain=a=>({left:a.x-a.width/2,right:a.x+a.width/2,top:a.y-a.height/2})
  const road={left:0,right:2850,top:360}
  const ledges=s.allPlatforms.filter(a=>a.height===24 && a.x<2800).map(terrain)
  const supports=[...ledges,road].sort((a,b)=>a.top-b.top)
  const walkers=chicks.map(()=>null)
  const shaft={left:1528,right:1620}
  let pillar=null, lastLanding=road, takeoff=-1, wasStanding=true
  function contains(span,x) {
    return x>=span.left && x<=span.right &&
      !(span===road && !s.enteredSecret && x>shaft.left && x<shaft.right)
  }
  function supportAt(x,y) {
    return supports.find(a=>contains(a,x) && Math.abs(y-a.top)<3)
  }
  function recordRoute(x,y) {
    if(!pillar && s.pillar?.surface) {
      pillar=terrain(s.pillar.surface)
      supports.push(pillar)
      supports.sort((a,b)=>a.top-b.top)
    }
    if(p.grounded) lastLanding=supportAt(x,p.body.bottom) || road
    else if(wasStanding && p.body.velocity.y < -90) takeoff=t
    wasStanding=p.grounded
    return {t,x,y,step:lastLanding,jump:takeoff}
  }
  function landingSpot(goal,x,i) {
    if(goal===road) {
      const behind=between(x-41-31*i,21,road.right-14)
      if(!s.enteredSecret && x>=shaft.right && behind<shaft.right+14)
        return shaft.right+14+31*(2-i)
      if(pillar && x>=pillar.right && behind<pillar.right+14)
        return pillar.right+14+31*(2-i)
      return behind
    }
    const rear=between(1+Math.floor((x-goal.left-55)/31),0,3)
    const slot=i-(3-rear)
    const offset=slot<0 ? 41+31*(-slot-1) : -41-31*slot
    const spacing=Math.min(31,(goal.right-goal.left-24)/2)
    return between(x+offset,goal.left+12+spacing*(2-i),goal.right-12-spacing*i)
  }
  // For a high shelf, approach via its nearest lower neighbour. Compare
  // actual horizontal gaps, since sorting the whole road by height mixes rooms.
  function nextShelf(here,goal,x) {
    while(here.top-goal.top>112) {
      let next=null, best=Infinity
      for(const b of ledges) {
        const rise=b.top-goal.top
        const gap=Math.max(b.left-goal.right,goal.left-b.right,0)
        if(rise<15 || rise>112 || gap>134) continue
        const cost=gap+Math.max(0,b.left-x,x-b.right)*.16
        if(cost<best) {best=cost; next=b}
      }
      if(!next) return road
      goal=next
    }
    return goal
  }
  function followRoad(a,i,h,delta) {
    if(s.physics.world.isPaused)return
    if(!walkers[i]) walkers[i]={ground:supportAt(a.x,a.y),vx:0,vy:0,ready:0,jump:-1}
    const w=walkers[i]
    const gravity=p.body.gravity.y
    const dt=Math.min(delta,70)/1000, count=Math.max(1,Math.ceil(dt*120)), step=dt/count
    // A bird already standing beneath the descending pillar takes the
    // shorter way out before following the route over the rubble.
    const wanted=rescued?road:h.step
    const dest=rescued?2473+i*44:landingSpot(wanted,h.x,i)
    for(let n=0;n<count;n++) {
      const here=w.ground
      if(here) {
        let goal=nextShelf(here,wanted,a.x)
        let target=goal===wanted?dest:between(dest,goal.left+14,goal.right-14)
        let launch=false
        if(here===road && pillar && contains(pillar,a.x)) {
          goal=road
          target=a.x<(pillar.left+pillar.right)/2 ? pillar.left-16 : pillar.right+16
        }
        const dir=target>=a.x?1:-1
        const jump=(to,height)=>{
          const flight=Math.sqrt(2*height/gravity)+Math.sqrt(2*(height+goal.top-here.top)/gravity)
          w.vx=(to-a.x)/flight
          w.vy=-Math.sqrt(2*gravity*height)
          w.ground=null
          w.jump=h.jump
          launch=true
        }
        if(here===road) {
          // Hold at the bank until the leader has crossed. A landed pillar
          // becomes a stepping stone, including on the return trip.
          for(const obstacle of [!s.enteredSecret && shaft,pillar]) {
            if(!obstacle)continue
            const edge=dir>0?obstacle.left:obstacle.right
            const far=dir>0?obstacle.right:obstacle.left
            if((edge-a.x)*dir<0 || (target-edge)*dir<=0)continue
            if(obstacle===pillar) {
              goal=pillar
              target=between(target,pillar.left+14,pillar.right-14)
            } else {
              const crossed=(h.x-far)*dir>=0 || rescued
              if(!crossed && goal===road) target=edge-dir*15
              else {
                goal=road
                target=far+dir*21
                if((edge-a.x)*dir<=32 && t>=w.ready) jump(target,78)
                else target=edge-dir*14
              }
            }
            break
          }
        }
        if(!launch && goal!==here) {
          const rise=here.top-goal.top
          const gap=Math.max(goal.left-a.x,a.x-goal.right,0)
          const reachable=goal!==road && rise<=112 && gap<=140
          if(reachable && t>=w.ready) {
            const to=between(target,goal.left+12,goal.right-12)
            jump(a.x+between(to-a.x,-158,158),Math.max(48,rise+22))
          } else if(here!==road && (goal===road || gap>140)) {
            const side=target<here.left?-1:target>here.right?1:
              (a.x<(here.left+here.right)/2?-1:1)
            target=side<0?here.left-18:here.right+18
          } else if(here!==road) target=between(target,here.left+7,here.right-7)
        } else if(!launch && !rescued && h.jump>w.jump && h.jump>=0 &&
                   h.t-h.jump<160 && t>=w.ready && Math.abs(target-a.x)<45) {
          jump(between(target,here.left+12,here.right-12),58)
        }
        if(!launch) {
          const speed=between((target-a.x)*12,-390,390)
          w.vx+=between(speed-w.vx,-2600*step,2600*step)
          const old=a.x
          a.x=between(a.x+w.vx*step,14,road.right)
          if(here===road) {
            for(const obstacle of [!s.enteredSecret && shaft,pillar]) {
              if(!obstacle)continue
              if(old<=obstacle.left && a.x>obstacle.left-5) a.x=obstacle.left-5
              if(old>=obstacle.right && a.x<obstacle.right+5) a.x=obstacle.right+5
            }
          }
          if(contains(here,a.x)) {a.y=here.top;continue}
          // Step off under gravity. Keep the landing on this bank when
          // dropping from a ledge beside the open passage.
          const fall=Math.sqrt(2*(road.top-here.top)/gravity)
          if(!s.enteredSecret && fall>0) {
            const land=a.x+w.vx*fall
            if(land>shaft.left-10 && land<shaft.right+10) {
              const bank=a.x<shaft.left ? shaft.left-14 : shaft.right+14
              w.vx=(bank-a.x)/fall
            }
          }
          w.ground=null
          continue
        }
      }
      const oldX=a.x,oldY=a.y
      a.x=between(a.x+w.vx*step,14,road.right)
      a.y+=w.vy*step+gravity*step*step/2
      w.vy+=gravity*step
      if(a.y<=oldY)continue
      for(const b of supports) {
        if(oldY>b.top || a.y<b.top)continue
        const at=oldX+(a.x-oldX)*(b.top-oldY)/(a.y-oldY)
        if(!contains(b,at))continue
        a.x=at
        a.y=b.top
        w.vx=w.vy=0
        w.ground=b
        w.ready=t+70
        break
      }
    }
    const walking=Math.abs(w.vx)>5
    const frame=!w.ground || (walking && sin(t/74+i)>0) ? 'step' : flock[i].frame
    a.setFrame(frame).setScale(flock[i].width/a.frame.width)
    if(walking)a.setFlipX(w.vx<0)
    else if(rescued)a.setFlipX(false)
    a.setAngle(!w.ground ? between(w.vy/70,-8,8)*(a.flipX?-1:1) :
      sin(t/85+i)*Math.min(6,Math.abs(w.vx)/36))
  }

  function say(txt, ms) {
    line.setPosition(320, 105).setText(txt)
    lineEnd = t + ms
  }
  function tone(f, sec, amp, delay = 0, slide = 1) {
    const a = s.sound.context
    if (!a || s.sound.mute || a.state === 'closed') return
    const start = a.currentTime + delay,
      osc = a.createOscillator(),
      g = a.createGain()
    osc.frequency.value = f
    osc.frequency.exponentialRampToValueAtTime(f * slide, start + sec)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.exponentialRampToValueAtTime(amp, start + 0.025)
    g.gain.exponentialRampToValueAtTime(0.0001, start + sec)
    osc.connect(g)
    g.connect(s.sound.destination || a.destination)
    osc.start(start)
    osc.stop(start + sec + 0.05)
  }
  function chime(f) {
    ;[1, 2.01, 2.72, 4.16, 5.42].forEach((r, i) => tone(f * r, 4 - i * 0.57, 0.13 / (1 + i)))
  }
  let got = flags.includes('east-spark'),
    last = -1
  prize.visible = aura.visible = !got
  let beat = -1
  const motif = [
    293.66, 440, 587.33, 659.25, 0, 587.33, 440, 0, 261.63, 392, 523.25, 587.33, 0, 523.25, 392, 0,
    233.08, 349.23, 466.16, 523.25, 0, 466.16, 349.23, 0, 220, 329.63, 440, 554.37, 0, 440, 329.63, 0,
  ]
  // The retrieval unit comes from the closed gate. Each bird travels in the
  // same order, plumage and scale as in the discovery, with one shared sling.
  let delivered=flags.includes('east-courier') || buried || passed || (left && s.checkpointX>=2630)
  let riding=false, startFlight=0, flightX=0, trailReach=delivered?2500:0
  const unit=img(0,0,'robot',17).setDisplaySize(89,89).setFlipX(true).setVisible(false)
  const frame=Feather.art(add.graphics().setDepth(16).setVisible(false))
  const trace=Feather.art(add.graphics().setDepth(5.6))
  const cargo=flock.map((bird,i)=>prop('still'+i,0,0,bird.rest,18).setTint(bird.tint).setVisible(false))
  const cords=Feather.art(add.graphics().setDepth(19).setVisible(false))
  const cast=Feather.art(add.graphics().setDepth(6))
  const lamp=img(0,0,'ironwing-eye',19).setDisplaySize(13,13).setTint(0xff6d56).setVisible(false)
  const marks=[1498,1654,1787,1888,2096,2190,2298,2370,2433,2490,2538]
  let inkCount=-1
  function pathMarks(){
    const count=marks.filter(u=>u<trailReach && !(buried && u>2410)).length
    if(inkCount===count)return
    inkCount=count
    trace.clear()
    for(let i=0;i<count;i++){
      const u=marks[i], y=358
      trace.fillStyle(0x651f2a,.95).fillEllipse(u,y,13+i%4,4).fillEllipse(u+9,y-2,3,2)
      trace.fillStyle(0xbb4940,.84).fillEllipse(u-1,y-1,8,1.8)
      if(i%2===0){
        trace.lineStyle(1.3,0xffd579,.95).lineBetween(u-17,y-2,u-8,y-8)
          .fillStyle(0xe6af54).fillTriangle(u-14,y-2,u-6,y-8,u-11,y-7)
      }
    }
  }
  const tellPippit=()=>{
    const who=s.adventure?.dialoguePeople?.find(a=>a.key==='pippit')
    if(!who||who.sawPatrol)return
    who.sawPatrol=true
    who.lines=['Pippit: That was a palace retrieval unit. I saw it turn back when the bell rang.',
      'Duckoman: Where was it taking them?',
      'Pippit: The east lantern. Follow the gold feathers. I’ll watch the gate.',
      ...who.lines.slice(-2)]
  }
  function courier(x,delta){
    if(!left||follow)return
    if(delivered){ pathMarks();tellPippit();return }
    if(!riding && x>=1080 && x<2810 && !p.usingUltimate && p.active){
      riding=true;startFlight=t
      s.courierInFlight=true
      flightX=x-410
      tone(122,1.85,.12,0,1.21)
      tone(366,.52,.062,.45,.46)
      tellPippit()
    }
    if(!riding)return
    const q=clamp((t-startFlight)/2320)
    // The unit can overtake a sprint. It never reverses if Duckoman turns.
    flightX=Math.max(flightX+Math.min(delta,65)*.235,x-410+q*865)
    const y=cam.worldView.y+126+sin(q*6.28)*8
    const ty=y+63+sin(t*.009)*2, u=flightX, tilt=sin(t*.004)*3
    const show=q<1 && u<2395
    ;[frame,unit,lamp,cords,...cargo].forEach(a=>a.setVisible(show))
    unit.setPosition(u,y).setAngle(4+tilt)
    lamp.setPosition(u+14,y-9)
    frame.clear().lineStyle(2,0xb99a68,1).lineBetween(u-19,y+17,u-68,ty-1)
      .lineBetween(u+19,y+17,u+68,ty-1)
      .fillStyle(0x182739).fillRoundedRect(u-70,ty-4,140,13,5)
      .lineStyle(1.6,0xe3ba73).strokeRoundedRect(u-70,ty-4,140,13,5)
    for(const side of [-1,1]){
      frame.lineStyle(3,0xabbaaf).lineBetween(u+side*17,y-7,u+side*48,y-26)
      const propX=u+side*49, span=6+17*Math.abs(sin(t*.035))
      frame.fillStyle(0xa2d0da,.8).fillEllipse(propX,y-28,2*span,4)
      frame.fillStyle(0xffc366).fillCircle(propX,y-27,3)
    }
    cords.clear()
    cargo.forEach((a,i)=>{
      const cx=u+(i-1)*44
      a.setPosition(cx,ty-2+(i-1)*tilt*.45).setAngle(tilt*.5)
      cords.fillStyle(0x8c3036,.95).fillEllipse(cx-5,ty-4,9,4)
      cords.lineStyle(1.5,0x5e4738,.9).lineBetween(cx+6,ty-10,cx+4,ty+6)
    })
    cast.clear().fillStyle(0x060f1c,.45).fillEllipse(u,358,99,6)
    trailReach=Math.max(trailReach,u-20)
    pathMarks()
    if(!show){
      cast.clear()
      delivered=true;riding=false;s.courierInFlight=false;trailReach=2600;pathMarks()
      remember('east-courier')
      tone(88,.78,.11,0,.5)
    }
  }

  function score() {
    let k = Math.floor(t / 425)
    if (k === beat || rescued || s.checkpointX >= 2630 || p.sprite.x > 2790 || s.adventure?.talking)
      return
    beat = k
    const note = motif[k % 32],
      amp = fly ? 0.022 : 0.043
    if (k % 8 === 0) {
      tone(note / 2, 5, amp * 1.75)
      tone(note * 0.751, 4.7, amp)
    }
    if (note) {
      tone(note, 1.9, amp)
      tone(note * 2.002, 0.73, amp * 0.32)
      tone(note * 3.001, 0.22, amp * 0.22)
    }
  }
  const update = (_, delta) => {
    t += Math.min(delta, 70)
    const x = p.sprite.x,
      y = p.sprite.y
    if (!s.choiceMode && p.active) score()
    weather(x, t)
    s.feather?.memory?.(follow?'safe':buried?'buried':'')
    if (x > 2775) lineEnd = 0
    if (riding && !p.active) {
      riding=false
      frame.visible=unit.visible=lamp.visible=cords.visible=false
      cargo.forEach(a=>a.visible=false)
      cast.clear()
    }
    if (x > 3160 && !s.choiceMode) {
      // A fast dash past the checkpoint can leave the flock still en route.
      if (follow && rescued) chicks.forEach((a,i)=>{
        if(!walkers[i] || walkers[i].ground!==road || Math.abs(a.x-(2473+i*44))>.5)
          followRoad(a,i,{x:2630},delta)
      })
      line.alpha = 0
      // Do not leave any cutscene or flyover sprites on a return trip.
      wing.visible = core.visible = false
      feathers.forEach((a) => (a.visible = false))
      return
    }
    beacon.setVisible(!s.choiceMode)
    if (s.adventure?.talking) {
      line.alpha = 0
      return
    }
    if (!s.choiceMode && p.active) courier(x,delta)
    if (choices(x)) return
    if (!p.active) {
      line.alpha = 0
      hint.visible = false
      return
    }
    if (p.active && !open && x > 449 && x < 626 && y <= 188) {
      open = true
      rang = t
      chime(293.66)
      tone(147, 2, 0.06, 0.25)
      say(follow ? 'That’s our signal. Come on!' : 'The east gate is open.', 1500)
    }
    let age = t - rang,
      lift = open ? clamp(age / 810) : 0
    if (!open) hint.setText(x > 482 && y > 270 ? '← Climb the left steps' : 'Jump up to ring the bell')
    hint.visible = !open && x > 276
    hint.setY(302)
    halo.alpha = open ? clamp(1 - age / 700) : 0
    gate.y = 360 - 397 * (1 - (1 - lift) ** 2)
    stop.body.enable = gate.y > 57
    // The lifted gate used to park inside the upper camera view.
    gate.setAlpha(clamp((gate.y+30)/30))
    wave
      .setVisible(open && age < 760)
      .setAlpha(clamp(1 - age / 760))
      .setDisplaySize(110 + 205 * clamp(age / 760), 65)
    prize.y = aura.y = 75 + sin(t / 290) * 5
    if (!got && p.active && p.ultimateCharge < 100 && Math.hypot(x - prize.x, y - prize.y) < 43) {
      got = true
      prize.visible = aura.visible = false
      p.ultimateCharge = Math.min(100, p.ultimateCharge + 25)
      remember('east-spark')
      tone(880, 0.6, 0.11)
      tone(1320, 0.8, 0.09, 0.1)
      say('A spark from IronWing  ·  +25 charge', 1450)
    }
    history.push(recordRoute(x,y))
    while (history.length > 1 && history[1].t < t - 1000) history.shift()
    if (follow && !rescued && s.checkpointX >= 2630) {
      rescued = true
      home = t
      chime(392)
      ;[587, 784, 988].forEach((f, i) => tone(f, 1.7, 0.075, 0.23 + i * 0.18))
      lineEnd = 0
    }
    beacon.alpha = s.checkpointX >= 2630 ? 0.6 + 0.1 * sin(t / 240) : 0.16
    chicks.forEach((a, i) => {
      a.visible = follow || (!riding && !delivered && x < 1280)
      if (!follow) {
        a.setFrame(flock[i].frame)
          .setScale(flock[i].width / a.frame.width)
          .setPosition(liveX(i)+(left?huddle[i]:0), 360)
          .setFlipX(i !== 2)
        return
      }
      const h = history.find((h) => h.t >= t - 260 - i * 170) || history[0]
      followRoad(a,i,h,delta)
      if (rescued && t - home > 700 && last < i && t - home > 700 + i * 260) {
        last = i
        tone(990 + i * 160, 0.18, 0.05, 0, 1.45)
      }
    })
    if (!left && p.active && !fly && x >= 1500 && !rescued && x < 2300) {
      fly = t
      tone(178, 2.2, 0.18, 0, 0.23)
      tone(93, 2.3, 0.2, 0, 0.35)
      say('IronWing? Get down!', 1850)
    }
    const dt = t - fly,
      active = !!fly && dt < 2350
    wing.visible = core.visible = active
    feathers.forEach((a) => (a.visible = active))
    if (active) {
      const X = 1200 + dt * 0.568,
        Y = 100 + 57 * sin(dt / 830)
      wing.setPosition(X, Y).setAngle(12)
      core.setPosition(X + 13, Y + 3)
      feathers.forEach((a, i) =>
        a.setPosition(X + (i ? 1 : -1) * 28, Y + 2).setAngle((i ? 1 : -1) * (19 + 21 * sin(dt / 133))),
      )
    }
    if (s.pillar.landed && !land) {
      land = t
      tone(110, 0.51, 0.23, 0, 0.25)
      tone(68, 0.84, 0.24, 0, 0.44)
    }
    const impactAge = t - land
    cloud
      .setVisible(!!land && impactAge < 850)
      .setAlpha(clamp(1 - impactAge / 850))
      .setDisplaySize(140 + clamp(impactAge / 850) * 180, 86)
    strike.setVisible(!!land && impactAge < 300).setAlpha(clamp(1 - impactAge / 300))
    line.alpha = warning.visible ? 0 : clamp((lineEnd - t) / 350)
  }
  s.eastView = ctx => window.EastBell(ctx, { chicks, age: () => t-rang, following: () => follow })
  s.events.once('shutdown', () => { s.eastView = null })
  s.events.on('postupdate', update)
  s.events.once('shutdown', () => s.events.off('postupdate', update))
}
