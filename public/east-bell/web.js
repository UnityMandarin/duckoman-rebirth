/* Web controls for the December campaign. Gameplay stays in Phaser. */
window.DuckWeb = (() => {
  const byId = (id) => document.getElementById(id)
  const cover = byId('cover'),
    meter = cover.querySelector('progress'),
    retry = byId('retry')
  const guide = byId('guide'),
    reduced = byId('reduced'),
    touch = byId('touch'),
    choices = byId('choices')
  const buttons = [byId('first'), byId('second')],
    speech = byId('speech'),
    pause = byId('pause')
  const help = byId('help'),
    sound = byId('sound'),
    tools = byId('tools'),
    resume = byId('resume')
  const held = new Map(),
    taps = new Set(),
    swallowed = new Set()
  const useButton = touch.querySelector('[data-key="use"]')
  const healButton = touch.querySelector('[data-key="heal"]')
  const ultButton = touch.querySelector('[data-key="ultimate"]')
  function courtPad(active) {
    touch.classList.toggle('court-pad',active)
    if(!active) {
      healButton.hidden=ultButton.hidden=useButton.hidden=false
      return
    }
    const player=current.player
    // Never interrupt a captured press, even if it spends the last charge.
    const toggle=(button,available)=>{
      const hide=!available && !button.classList.contains('held')
      if(button.hidden!==hide) button.hidden=hide
    }
    toggle(healButton,player.health<3 && player.ultimateCharge>=40)
    toggle(ultButton,player.ultimateCharge>=100)
    toggle(useButton,current.adventure?.prompt?.visible || current.feather?.routeAction)
  }
  const endCopy = byId('challenge')
  const hosted =
    location.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  const link = location.origin + location.pathname
  const isFinal = () =>
    current?.sys.settings.key === 'crown-edge' && current.leaving && current.physics?.world?.isPaused
  const get = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem('duckoman.' + key) ?? 'null') ?? fallback
    } catch {
      return fallback
    }
  }
  const set = (key, val) => {
    try {
      localStorage.setItem('duckoman.' + key, JSON.stringify(val))
    } catch {}
  }
  let muted = get('muted', false),
    game,
    current,
    failed = false,
    suspended = false,
    loading = false
  let choose,
    choiceScene,
    localOnly = false,
    timer,
    slow,
    picked = false
  let mobile = matchMedia('(any-pointer:coarse)').matches
  reduced.checked = get('gentle', matchMedia('(prefers-reduced-motion:reduce)').matches)
  reduced.onchange = () => set('gentle', reduced.checked)
  function notify(message) {
    const n = byId('notice')
    clearTimeout(timer)
    n.textContent = message
    n.hidden = false
    timer = setTimeout(() => (n.hidden = true), 5800)
  }
  function storageProblem(reason) {
    if (localOnly) return
    localOnly = true
    const message = reason + ' Progress lasts only until you reload or close this tab.'
    byId('saveInfo').textContent = message
    notify(message)
    byId('memory').hidden = false
  }
  function fail(message) {
    if (failed) return
    failed = true
    clearTimeout(slow)
    clearInput()
    if (guide.open) guide.close()
    game?.pause()
    cover.hidden = false
    byId('loadText').textContent = message
    retry.hidden = false
    meter.hidden = true
    resume.hidden = true
  }
  function timeout() {
    clearTimeout(slow)
    slow = setTimeout(() => {
      if (!cover.hidden && !suspended && !failed) {
        byId('loadText').textContent = 'Still loading. Check your connection or try again.'
        retry.hidden = false
      }
    }, 25000)
  }
  timeout()
  retry.onclick = () => location.reload()
  addEventListener(
    'error',
    (e) => {
      if (
        e.target instanceof HTMLScriptElement ||
        (e.target instanceof HTMLLinkElement && e.target.rel === 'stylesheet')
      )
        fail('A game file did not load. Check that the whole game folder is online.')
      else if (e instanceof ErrorEvent && /campaign\.js|web\.js|east-bell\.js|vespers\.js|feather\.js|palace\.js|encounters\.js|roads\.js|combos\.js/.test(e.filename))
        fail('The game stopped. Try reloading from your last saved checkpoint.')
    },
    true,
  )
  if (location.protocol === 'file:')
    fail(
      'This game needs a web server. Use Play Duckoman.command next to the web ZIP or open the hosted game link.',
    )
  function load(scene) {
    if (failed) return
    loading = true
    clearInput()
    const menu = scene.sys.settings.key === 'menu'
    const shown = !menu || !game || !cover.hidden
    const delay = setTimeout(() => {
      if (!failed && loading) {
        cover.hidden = false
      }
    }, 450)
    cover.hidden = !shown
    meter.hidden = false
    meter.value = 0
    retry.hidden = true
    const title = menu ? 'Opening the kingdom' : 'Loading the next scene'
    byId('loadText').textContent = title + '…'
    timeout()
    const progress = (v) => {
      if (!failed) {
        meter.value = v
        byId('loadText').textContent = title + ' · ' + Math.round(v * 100) + '%'
        timeout()
      }
    }
    const error = (file) =>
      fail('Could not load ' + (file?.key || 'a chapter asset') + '. Check your connection and reload.')
    const cleanup = () => {
      clearTimeout(delay)
      scene.load.off('progress', progress)
      scene.load.off('loaderror', error)
      scene.events.off('shutdown', cleanup)
    }
    scene.load.on('progress', progress)
    scene.load.on('loaderror', error)
    scene.events.once('shutdown', cleanup)
    scene.events.once('create', () => {
      cleanup()
      loading = false
      clearTimeout(slow)
      if (!failed && !suspended) cover.hidden = true
      if (menu)
        scene.presentation?.board.querySelector('.sm-board-inner')?.focus({ preventScroll: true })
    })
  }
  function syncSound() {
    sound.textContent = muted ? 'Unmute' : 'Mute'
    sound.setAttribute('aria-pressed', String(muted))
    if (game?.sound) game.sound.mute = muted || suspended || guide.open
  }
  function focusGame() {
    if (!guide.open && !failed && !suspended) {
      const target = current?.presentation?.board?.querySelector('.sm-board-inner') || game?.canvas
      target?.focus({ preventScroll: true })
    }
  }
  sound.onclick = () => {
    muted = !muted
    set('muted', muted)
    syncSound()
    focusGame()
  }
  help.onclick = () => {
    if (failed || suspended || loading) return
    clearInput()
    game.pause()
    guide.showModal()
    syncSound()
    copy.textContent = 'Copy game link'
  }
  guide.addEventListener('close', () => {
    if (!failed && !suspended) {
      game.resume()
      syncSound()
      focusGame()
    }
  })
  byId('done').onclick = () => guide.close()
  const copy = byId('copy')
  if (hosted) {
    copy.hidden = false
    copy.onclick = async () => {
      copy.textContent = 'Copy game link'
      try {
        await navigator.clipboard.writeText(link)
        copy.textContent = 'Link copied'
      } catch {
        window.prompt('Copy the game link', link)
      }
    }
  }
  endCopy.onclick = async () => {
    const challenge =
      'I finished all seven chapters of Duckoman Rebirth. Which way will you go at the bell? ' + link
    try {
      await navigator.clipboard.writeText(challenge)
      notify('Challenge copied')
    } catch {
      window.prompt('Copy the challenge', challenge)
    }
  }
  pause.onclick = () => {
    if (!current?.sys.isActive() || loading) return
    if (current.adventure?.talking) current.adventure.close()
    else
      current.input.keyboard?.emit('keydown-ESC', {
        repeat: false,
        preventDefault() {},
        stopImmediatePropagation() {},
      })
    focusGame()
  }
  const down = (key) => {
    if (taps.has(key)) return true
    for (const value of held.values()) if (value === key) return true
    return false
  }
  function clearInput() {
    held.clear()
    taps.clear()
    touch.querySelectorAll('.held').forEach((b) => b.classList.remove('held'))
    current?.input?.keyboard?.resetKeys()
    if (current?.controls) current.controls.leftShiftDown = false
    if (current?.inputController) current.inputController.leftShiftDown = false
  }
  for (const b of touch.querySelectorAll('button')) {
    const key = b.dataset.key
    b.onpointerdown = (e) => {
      e.preventDefault()
      if (touch.hidden || guide.open || suspended || (current?.feather && e.pointerType === 'mouse')) return
      b.setPointerCapture(e.pointerId)
      held.set(e.pointerId, key)
      taps.add(key)
      b.classList.add('held')
    }
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          held.delete(e.pointerId)
          if (!Array.from(held.values()).includes(key)) b.classList.remove('held')
          if (e.type === 'pointercancel') taps.delete(key)
        }
    b.oncontextmenu = (e) => e.preventDefault()
  }
  addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' && !mobile) {
        mobile = true
        syncTools()
      }
    },
    { capture: true },
  )
  const playing = () =>
    !!current?.player && current.sys.isActive() && !!(current.controls || current.inputController)
  function syncTools() {
    const play = playing(),
      menu = current?.sys.settings.key === 'menu'
    document.body.classList.toggle('touch', mobile)
    document.body.classList.toggle('playing', play)
    document.body.classList.toggle('east-road', !!(play && current.feather))
    courtPad(!!(play && mobile && current.feather?.chapter))
    tools.hidden = !play && !menu
    pause.hidden = !play
    sound.hidden = play
    endCopy.hidden = !hosted || !play || !isFinal()
    tools.classList.toggle('playing', play)
    help.hidden = !menu
    touch.hidden =
      !mobile ||
      !play ||
      !!current.choiceMode ||
      !!current.adventure?.talking ||
      !!current.ending ||
      !!current.leaving ||
      !!current.trialDone
    byId('bell-talk').hidden = !play || !current.bellPerformance
    choices.hidden = !choose || choiceScene !== current || !play
    if (!play) speech.hidden = true
    if (menu && localOnly) byId('memory').hidden = false
  }
  function tick() {
    if (failed) return
    const list = game.scene.getScenes(true)
    const next = list[list.length - 1]
    if (next !== current) {
      clearInput()
      current = next
      syncTools()
    }
    if (!playing()) return
    if (hosted && endCopy.hidden === !!isFinal()) endCopy.hidden = !isFinal()
    const talk = current.adventure?.talking
    const pauseLabel = talk ? 'Close' : 'Menu'
    if (pause.textContent !== pauseLabel) pause.textContent = pauseLabel
    const finished = !!(current.ending || current.trialDone || current.leaving)
    if (pause.hidden !== finished) pause.hidden = finished
    const hide =
      !mobile ||
      !!current.choiceMode ||
      !!talk ||
      !!current.ending ||
      !!current.leaving ||
      !!current.trialDone
    if (touch.hidden !== hide) {
      clearInput()
      touch.hidden = hide
    }
    if (!mobile) return
    if(current.feather?.chapter) courtPad(true)
    const use = useButton
    const word = current.adventure?.prompt?.text?.includes('OPERATE') ? 'Use' : 'Talk'
    if (use.textContent !== word) use.textContent = word
    if (talk && !current.choiceMode) {
      const line = current.adventure.panel?.[1]?.text
      if (line) {
        for (const item of current.adventure.panel) item.setVisible(false)
        showSpeech(line, true)
      }
    } else if (
      current.sys.settings.key !== 'gate-1' ||
      !document.getElementById('game').classList.contains('palace')
    )
      speech.hidden = true
  }
  function showSpeech(line, next) {
    speech.hidden = !line
    if (!line) return
    if (speech.firstElementChild.textContent !== line) speech.firstElementChild.textContent = line
    const b = speech.querySelector('button')
    const label = next ? 'Next' : 'Talk'
    if (b.textContent !== label) b.textContent = label
  }
  speech.querySelector('button').onclick = () => {
    taps.add('use')
    focusGame()
  }
  const replies=['I’ll be four.', 'I have to go.']
  function highlightReply(index) {
    buttons.forEach((button,i)=>button.classList.toggle('lit',i===index))
  }
  function ask(scene, handler, late) {
    choose = handler
    choiceScene = handler ? scene : null
    picked = false
    const golden=!!handler && !late
    choices.classList.toggle('golden',golden)
    choices.classList.toggle('still',reduced.checked)
    highlightReply(golden ? 0 : -1)
    const labels = late ? ['Feel guilt', 'Continue on your way'] : ['Save the ducklings', 'Leave them']
    buttons.forEach((b, i) => {
      b.replaceChildren()
      if (golden) {
        const key=document.createElement('kbd'), strip=document.createElement('span')
        key.textContent=i?'L':'F'
        strip.textContent=replies[i]
        b.append(key,strip)
      }
      b.onfocus=b.onpointerenter=golden ? ()=>highlightReply(i) : null
      b.setAttribute('aria-label', golden ? replies[i]+' — '+labels[i] : labels[i])
      b.setAttribute('aria-keyshortcuts', i ? 'L' : 'F')
      b.onclick = () => {
        if (!picked && choose && scene.sys.isActive()) {
          picked = true
          choose(i)
          focusGame()
        }
      }
    })
    syncTools()
  }
  function suspend() {
    clearInput()
    if (!game || failed || loading || guide.open || !playing() || suspended) return
    suspended = true
    game.pause()
    syncSound()
    cover.hidden = false
    meter.hidden = true
    retry.hidden = true
    resume.hidden = false
    byId('loadText').textContent = 'Journey paused'
  }
  resume.onclick = () => {
    if (!suspended || failed) return
    suspended = false
    cover.hidden = true
    resume.hidden = true
    clearInput()
    game.resume()
    syncSound()
    focusGame()
  }
  addEventListener('blur', () => {
    swallowed.clear()
    clearInput()
  })
  addEventListener('keyup', (e) => swallowed.delete(e.code), true)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
  })
  addEventListener(
    'keydown',
    (e) => {
      if (guide.open) {
        if (e.key === 'Escape') {
          e.preventDefault()
          guide.close()
        }
        e.stopImmediatePropagation()
        return
      }
      if (suspended) {
        if (!e.repeat && ['Enter', 'Escape', ' '].includes(e.key)) {
          e.preventDefault()
          resume.click()
        }
        e.stopImmediatePropagation()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey || !playing()) return
      if (e.code === 'KeyM' && !e.repeat) {
        sound.click()
        notify(muted ? 'Sound off' : 'Sound on')
        return
      }
      if (e.repeat && swallowed.has(e.code)) {
        e.preventDefault()
        e.stopImmediatePropagation()
        return
      }
      if (current.adventure?.talking && e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        current.adventure.close()
        clearInput()
        focusGame()
        return
      }
      if (current.choiceMode) {
        const golden=!choices.hidden && choices.classList.contains('golden')
        if (['KeyF', 'KeyL', 'Space', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code) ||
            (golden && ['ArrowUp','ArrowDown'].includes(e.code))) {
          e.preventDefault()
          e.stopImmediatePropagation()
          swallowed.add(e.code)
          if (e.repeat) return
          if (choices.hidden) {
            if (current.bellAdvance && ['Space','Enter'].includes(e.code)) {
              current.bellAdvance()
              focusGame()
            }
            return
          }
          if (e.code === 'KeyF' || e.code === 'KeyL') buttons[+(e.code === 'KeyL')].click()
          else if (e.code.startsWith('Arrow')) {
            const index=+(e.code==='ArrowRight' || e.code==='ArrowDown')
            if (golden) highlightReply(index)
            buttons[index].focus({preventScroll:true})
          } else if (golden) {
            // Space advances dialogue. Only confirm with it after navigating to a button.
            if (e.code==='Enter' || buttons.includes(document.activeElement))
              choices.querySelector('.lit')?.click()
          }
          else if (buttons.includes(document.activeElement)) document.activeElement.click()
        }
      }
    },
    true,
  )
  function confirmReplay(name, first = false) {
    if (localOnly)
      return confirm(
        'Restart ' +
          name +
          ' in this tab? Your current checkpoint' +
          (first ? ' and duckling choice' : '') +
          ' will reset.',
      )
    return confirm(
      'Restart ' +
        name +
        '? This replaces its checkpoint' +
        (first ? ' and resets the duckling choice' : '') +
        '. Discoveries and unlocked chapters stay.',
    )
  }
  function attach(g) {
    game = g
    const ready = () => {
      syncSound()
      g.canvas?.addEventListener('webglcontextlost', () =>
        fail('Graphics were interrupted. Reload to return to your last save.'),
      )
      if (window.ResizeObserver) {
        const watch = new ResizeObserver(() => {
          if (g.scale?.gameSize && g.canvas?.isConnected) g.scale.refresh()
        })
        watch.observe(byId('game'))
        g.events.once('destroy', () => watch.disconnect())
      }
    }
    if (g.isBooted && g.canvas) ready()
    else g.events.once('ready', ready)
    g.events.on('poststep', tick)
  }
  return {
    load,
    attach,
    fail,
    confirmReplay,
    storageProblem,
    ask,
    clearInput,
    down,
    showSpeech,
    get gentle() {
      return reduced.checked
    },
    get mobile() {
      return mobile
    },
    get temporary() {
      return localOnly
    },
    finishFrame() {
      taps.clear()
    },
    use() {
      return taps.delete('use')
    },
    title(stage) {
      const title = document.createElement('div')
      title.className = 'sm-intro'
      title.innerHTML =
        '<strong>Duckoman</strong><em>Rebirth</em><span>Three ducklings wait beneath the bell. Will you take them with you?</span>'
      stage.append(title)
    },
  }
})()
