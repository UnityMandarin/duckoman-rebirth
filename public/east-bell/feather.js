/* Per-instance mechanics. Only the castle and its hidden room install these hooks. */
window.Feather = (() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  function install(s, save, write, hudCamera) {
    const p = s.player, b = p.body, ability = p.abilities
    const now = () => s.time.now
    const chapter = s.sys.settings.key === 'gate-1'
    const flags = new Set(save().storyFlags)
    const remember = (flag, remove = []) => {
      if (s.devPreview || s.state?.devPreview || p.infiniteHealth) return
      for (const old of remove) flags.delete(old)
      flags.add(flag)
      const data = save()
      data.storyFlags = [...new Set([...data.storyFlags.filter(f => !remove.includes(f)), flag])]
      data.chapters['gate-1'].charge = p.ultimateCharge
      write(data)
    }
    const ctx = s.feather = { s, p, b, flags, remember, chapter, now, hudCamera,
      restUntil: 0, gliding: false, ledge: null, aim: 0, nextDodge: 0,
      get locked() {
        return !p.canAct || p.usingUltimate || s.choiceMode || s.adventure?.talking ||
          s.physics.world.isPaused || s.leaving || s.boss?.transitioning || s.letter?.reading
      }
    }
    function pulse(color) {
      const ring = s.add.circle(b.center.x, b.center.y, 20, color, 0.08)
        .setStrokeStyle(1.75, color, 0.88).setDepth(15)
      ring.courtArt=true
      s.tweens.add({targets:ring, scale:1.92, alpha:0, duration:310,
        ease:'Quad.easeOut', onComplete:()=>ring.destroy()})
    }
    ctx.heal = () => {
      if (ctx.locked || p.isDashing || p.health >= 3 || p.ultimateCharge < 40 || now() < ctx.restUntil) return
      p.ultimateCharge -= 40
      p.health = Math.min(3, p.health + 1)
      ctx.restUntil = now() + 650
      pulse(0x8bf7d2)
    }
    ctx.dodge = () => {
      if (ctx.locked || p.invulnerable || now() < ctx.nextDodge) return
      ctx.nextDodge = now() + 650
      p.chargeUltimate(10)
      pulse(0xa1edff)
    }
    // A hit must actually take health. Touching a wall or a locked boss never refills a dash.
    ctx.strike = () => {
      if (p.usingUltimate || !p.active) return
      if (!p.grounded || (ctx.airborneDash && p.isDashing)) {
        ability.airDashUsed = false
        ability.nextDashAt = now()
        ctx.flash = now() + 185
      }
    }
    const hookEnemy = enemy => {
      if (enemy.featherHook) return
      enemy.featherHook = true
      const hit = enemy.hit.bind(enemy)
      enemy.hit = (...args) => {
        const thunder=p.isDashing && ctx.comboStep===2
        if(thunder)args[0]=Math.max(2,args[0]||1)
        const applied = hit(...args)
        if(applied && p.isDashing && !enemy.defeated)enemy.hurtUntil=now()+116
        if (applied && (p.isDashing || b.velocity.y > 0 && b.bottom <= enemy.body.top + 18 &&
            b.right > enemy.body.left && b.left < enemy.body.right)) ctx.strike()
        return applied
      }
    }
    if (chapter) {
      for (const enemy of [s.enemy, ...s.extraEnemies]) hookEnemy(enemy)
      const boss = s.boss, flinch = boss.flinch.bind(boss), wave = boss.spawnWave.bind(boss)
      boss.flinch = t => { ctx.strike(); p.chargeUltimate(10); flinch(t) }
      boss.spawnWave = t => { wave(t); for (const m of boss.minions) hookEnemy(m.enemy) }
    }
    if (!chapter) {
      const boss = s.boss, flinch = boss.flinch.bind(boss)
      boss.flinch = t => { ctx.strike(); p.chargeUltimate(10); flinch(t) }
    }
    // Reward a last-moment escape only when the original attack would have hit.
    const warns = new Map()
    function danger(obj, gap, leftMs) {
      if (leftMs > 190 || leftMs < 0) return
      if (gap <= 0 && !p.invulnerable) warns.set(obj, now())
    }
    function resolve(obj, gap) {
      if (gap > 0 && gap <= 100 && now() - (warns.get(obj) ?? -1000) <= 210) ctx.dodge()
      warns.delete(obj)
    }
    ctx.danger = danger
    ctx.resolve = resolve
    function watch() {
      if (!chapter || ctx.locked) return
      for (const trap of s.mechanisms.traps) {
        if (trap.kind !== 'crusher') continue
        const gap = Math.abs(trap.x - b.center.x) - 39 - b.halfWidth
        if (b.top < trap.groundY && b.bottom > trap.groundY - 250) {
          const impact = now() < trap.activeUntil ? trap.activeUntil - 335 : trap.nextStrike + 185
          danger(trap, gap, impact - now())
        }
        if (warns.has(trap) && trap.activeUntil - now() <= 335 && trap.activeUntil > now()) resolve(trap, gap)
      }
      for (const bomb of s.boss.bombs) {
        const dx = Math.max(0,b.left-bomb.targetX,bomb.targetX-b.right)
        const dy = Math.max(0,b.top-bomb.targetY,bomb.targetY-b.bottom)
        const gap = Math.hypot(dx,dy) - 55, left = bomb.start + 1300 - now()
        danger(bomb, gap, left)
        if (left <= 0) resolve(bomb, gap)
      }
      for (const [obj, time] of warns) if (now() - time > 450) warns.delete(obj)
    }
    const hurt = p.takeDamage.bind(p)
    p.takeDamage = (...args) => {
      const taken = hurt(...args)
      if (taken) {
        ctx.ledge = null
        ctx.gliding = false
        ctx.buffer = 0
        b.setAllowGravity(true)
        p.hurtUntil = now() + 220
      }
      return taken
    }
    const recoil = p.bounceFromDash.bind(p)
    p.bounceFromDash = () => {
      recoil()
      p.recoilUntil = now() + 120
      ctx.aim = 0
    }
    ability.config = {...ability.config, dashCooldown:550}
    // Keep the old horizontal reach of roughly 112 px in a shorter burst.
    b.setMaxVelocity(640, 900)
    Object.defineProperty(p, 'dashVelocity', {get() {
      return ctx.vector?.() ?? {x:p.facing*640,y:0}
    }})
    const dash = ability.tryStartDash.bind(ability)
    ability.tryStartDash = (t, duration, ground) => {
      const length=[175,192,218][ctx.nextStep()]
      if (!dash(t, length, ground)) return false
      ctx.duration=length
      ctx.airborneDash = !ground
      ctx.buffer = 0
      ctx.aim = ctx.pendingAim || 0
      ctx.launch()
      return true
    }
    const ledges = ctx.ledges = chapter ? [...s.allPlatforms] : []
    let ignoreEdge = 0
    function catchEdge(input) {
      if (now() < ignoreEdge || !input.horizontal || input.down || p.grounded || p.isDashing ||
          b.velocity.y < 15 || ability.slamming || now() < p.recoilUntil) return
      const dir = input.horizontal
      for (const a of ledges) {
        if (a.height !== 24) continue
        const y = a.y - a.height / 2, x = a.x - dir * a.width / 2
        const distance = (x - b.center.x) * dir
        if (distance < 19 || distance > 31 || b.bottom - y < 5 || b.bottom - y > 24) continue
        ctx.ledge = {x,y,dir,start:now()}
        b.reset(x - dir * 24, y - 1)
        b.setAllowGravity(false)
        ability.land()
        ctx.gliding = false
        break
      }
    }
    function hang(input) {
      const edge = ctx.ledge
      if (!edge) return false
      const age = now() - edge.start
      if (input.jumpPressed || input.dashPressed || input.down || input.horizontal === -edge.dir ||
          (input.horizontal === edge.dir && age > 125) || age > 1100) {
        ctx.ledge = null
        b.setAllowGravity(true)
        ignoreEdge = now() + 230
        if (input.jumpPressed) p.jumpAssist.recordGrounded(now())
        else if (input.horizontal === edge.dir && !input.down && !input.dashPressed && age <= 1100) {
          b.setVelocity(edge.dir * 190, -310)
        }
        return false
      }
      b.setAllowGravity(false).setVelocity(0,0)
      return true
    }
    const update = p.update.bind(p)
    const release = () => {
      ctx.buffer = 0
      ctx.jumpHeld = false
      p.jumpAssist.consumeBufferedPress(now(), 125)
    }
    s.events.on('pause', release)
    s.events.once('shutdown', () => s.events.off('pause', release))
    let glideLeft = 560
    p.update = (input, dt) => {
      if (ctx.locked) {
        ctx.gliding = false
        ctx.ledge = null
        ctx.buffer = 0
        return update(input, dt)
      }
      watch()
      if (p.grounded) glideLeft = ctx.glideMs || 560
      ctx.jumpHeld = input.jumpHeld
      ctx.read?.(input)
      if (hang(input)) return
      if (input.dashPressed) {
        ctx.buffer = now() + 158
        ctx.pendingAim = ctx.direction?.(input) || 0
      }
      input.dashPressed = ctx.buffer > now() && !p.isDashing
      ctx.beforeMove?.(input)
      update(input, dt)
      ctx.gliding = false
      if (!p.canAct || p.usingUltimate || p.isDashing || ability.slamming || now() < p.recoilUntil) return
      if (p.dashMomentum && !input.horizontal && !p.grounded) {
        p.dashMomentum = 0
        b.setVelocityX(0)
      }
      if (input.horizontal && !p.crouching && !p.dashMomentum)
        b.setVelocityX(input.horizontal * (p.sprinting ? 340 : 230))
      catchEdge(input)
      if (ctx.ledge) return
      if (!p.grounded && !input.down && ctx.jumpHeld && b.velocity.y > 0 && glideLeft > 0) {
        glideLeft -= Math.min(dt, 50)
        ctx.gliding = true
        b.setVelocityY(Math.min(b.velocity.y, 104))
      }
      ctx.afterMove?.(input)
    }
    s.events.once('shutdown', () => { s.feather = null })
    Feather.palace(ctx)
    Feather.controls(ctx)
    if (!chapter && flags.has('court-canal')) {
      if(flags.has('court-ember')) {
        const gain = p.chargeUltimate.bind(p)
        p.chargeUltimate = value => gain(value <= 10 ? value * 1.5 : value)
      } else ctx.glideMs = 940
    }
    if(chapter) {
      Feather.roads(ctx)
      Feather.encounters(ctx)
    }
    Feather.expression(ctx)
    Feather.motion(ctx)
    Feather.meter(ctx)
    Feather.courtArt(ctx)
    if (chapter) s.eastView?.(ctx)
    return ctx
  }
  return {install, clamp}
})()

// Direction and timing shared by the controller and the pose rig.
Feather.motion = function (ctx) {
  const {p,b,s,now} = ctx
  let previous = p.sprite.x, phase = 0, grounded = p.grounded
  let lastWall = 0, wallTime = -Infinity, kickUntil = 0, kickSign = 0
  let landed = -Infinity, died = null, previousFall = 0, impact = 0
  ctx.beforeMove = input => {
    if (!ctx.flags.has('court-wall')) return
    if (p.grounded || p.isDashing || p.abilities.slamming || ctx.ledge) {
      lastWall = 0
      kickUntil = 0
      return
    }
    const side = b.blocked.left ? -1 : b.blocked.right ? 1 : 0
    if (side && now() > kickUntil) {
      lastWall = side
      wallTime = now()
    }
    if (!input.jumpPressed || !lastWall || now() - wallTime > 90 || input.dashPressed) return
    kickSign = -lastWall
    lastWall = 0
    kickUntil = now() + 150
    ctx.kicked = now()
    input.jumpPressed = false
    p.jumpAssist.consumeGrounded()
    p.jumpAssist.consumeBufferedPress(now(), 125)
    p.jumpCutAvailable = true
    p.dashMomentum = 0
    p.facing = kickSign
    b.setVelocity(270 * kickSign, -560)
  }
  ctx.afterMove = () => {
    if (now() < kickUntil && !p.grounded) {
      p.facing = kickSign
      b.setVelocityX(270 * kickSign)
    }
  }
  const motion = ctx.motion = {phase:0, speed:0, landing:0, wing:0, blink:0}
  function pose() {
    const t = now(), story = s.choiceMode && s.courtPose
    const step = Math.abs(p.sprite.x - previous)
    previous = p.sprite.x
    if (!grounded && p.grounded) {
      landed = t
      impact = Feather.clamp(previousFall / 540, 0.25, 1)
    }
    previousFall = b.velocity.y
    grounded = p.grounded
    if (!p.active && died === null) died = t
    if (grounded && !ctx.locked && !p.isDashing && step < 20) phase += step * Math.PI / 27
    const state = !p.active ? 'down' : story ? s.choiceMode : p.usingUltimate ? 'ultimate' :
      !p.canAct ? 'hurt' : ctx.ledge ? 'hang' : p.isDashing ? 'dash' :
      p.abilities.slamming ? 'slam' : ctx.gliding ? 'glide' : t - ctx.kicked < 175 ? 'kick' :
      ctx.restUntil - t > 300 ? 'heal' : p.crouching ? 'tuck' :
      !grounded ? (b.velocity.y < 0 ? 'rise' : 'fall') :
      t - landed < 95 ? 'land' : Math.abs(b.velocity.x) > 1 ? p.sprinting ? 'run' : 'walk' : 'idle'
    motion.state = state
    motion.phase = story ? story.walk : phase
    motion.speed = grounded && !ctx.locked ? Math.min(1, Math.abs(b.velocity.x)/230) : 0
    motion.landing = Math.max(0,1 - (t-landed)/170) * impact
    motion.death = died === null ? 0 : Math.min(1,(t-died)/490)
    motion.blink = t % 3110 < 95 || state === 'hurt' || state === 'down' || story?.bow > 0.5
    motion.story = story
    ctx.animate?.(motion,t)
  }
  s.events.on('postupdate',pose)
  s.events.once('shutdown',()=>s.events.off('postupdate',pose))
}

Feather.meter = function ({s,p,now}) {
  const count = s.hud.healthText
  count.courtArt = true
  count.setPosition(178, 11).setFontFamily('Georgia, serif').setFontSize(11)
    .setStroke('#061122', 3).setDepth(55)
  const mark = s.add.graphics().setDepth(54).setScrollFactor(0)
  mark.courtArt = true
  let last = ''
  function paint() {
    const visible = !s.choiceMode && !p.usingUltimate && p.active && !s.boss?.transitioning
    count.setVisible(visible)
    mark.setVisible(visible)
    if (!visible) return
    const value = Math.floor(p.ultimateCharge)
    const canRestore = p.health < 3 && value >= 40
    const state = value + '/' + canRestore
    if (state === last) return
    last = state
    count.setText('Feather  ' + value + ' / 100' + (canRestore ? (DuckWeb.mobile?'   Heal':'   H  +1 ♥') : ''))
      .setColor(canRestore ? '#9bffde' : '#ffe4a3')
    const x = 104 + 187 * 0.4
    mark.clear().fillStyle(canRestore ? 0x9bffde : 0xffdf93, 1)
      .fillTriangle(x - 3.5, 30, x + 3.5, 30, x, 35)
  }
  s.events.on('postupdate',paint)
  s.events.once('shutdown',()=>s.events.off('postupdate',paint))
}
