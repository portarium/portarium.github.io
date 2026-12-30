// Shared by the gallery and the launcher. No Google requests before opt-in.
;(() => {
  if (location.origin !== 'https://portarium.github.io') return
  const id = document.currentScript.dataset.game
  const home = document.querySelector(id ? '#home' : 'main')
  const footer = document.querySelector('footer')
  if (!home || !footer) return
  const stream = 'G-K3YZVNCYHZ'
  const key = 'portarium:analytics'
  const selection = 'portarium:selection'
  const game = id ? { game_id: id, game_name: home.querySelector('h1').textContent } : {}
  const ru = document.documentElement.lang === 'ru'
  let active = false
  let loaded = false
  function gtag() {
    window.dataLayer.push(arguments)
  }
  function send(name, extra = {}) {
    if (active) gtag('event', name, { send_to: stream, ...game, ...extra })
  }
  function enable() {
    if (active) return
    active = true
    window['ga-disable-' + stream] = false
    window.dataLayer ||= []
    if (!loaded) {
      loaded = true
      gtag('consent', 'default', {
        analytics_storage: 'granted', ad_storage: 'denied',
        ad_user_data: 'denied', ad_personalization: 'denied',
      })
      gtag('set', {
        page_location: location.origin + location.pathname,
        page_referrer: document.referrer ? new URL(document.referrer).origin : '',
        allow_google_signals: false, allow_ad_personalization_signals: false,
      })
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
      const tag = document.createElement('script')
      tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-MNF9ZRRJ'
      tag.referrerPolicy = 'origin'
      document.head.append(tag)
    }
    if (id) {
      const [chosen, when] = (sessionStorage.getItem(selection) || '').split(':')
      sessionStorage.removeItem(selection)
      if (chosen === id && Date.now() - Number(when) < 120000) send('select_game')
    }
    send(id ? 'launcher_view' : 'gallery_view')
  }

  const panel = document.createElement('aside')
  panel.id = 'analytics-consent'
  panel.setAttribute('aria-label', 'Google Analytics')
  const style = document.createElement('style')
  style.textContent = `
    #analytics-consent {
      position: fixed;
      z-index: 2147483647;
      inset: auto auto calc(14px + env(safe-area-inset-bottom, 0px)) 50%;
      transform: translateX(-50%);
      box-sizing: border-box;
      width: min(570px, calc(100% - 24px));
      max-height: 80vh;
      overflow: auto;
      margin: 0;
      padding: 14px 16px;
      background: #202127;
      color: #f7f7f4;
      border: 1px solid #45464d;
      border-radius: 16px;
      box-shadow: 0 10px 40px #0009;
      font: 500 14px/1.4 'Space Grotesk', Arial, sans-serif;
    }
    #analytics-consent:not([hidden]) {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    #analytics-consent div { display: flex; gap: 8px }
    #analytics-consent button {
      font: inherit;
      color: inherit;
      background: #313239;
      padding: 9px 14px;
      border: 1px solid #53545c;
      border-radius: 9px;
      cursor: pointer;
    }
    #analytics-consent button:hover { background: #45464d }
    @media (max-width: 560px) {
      #analytics-consent { flex-direction: column; text-align: center }
      #analytics-consent button { min-height: 42px }
    }
  `
  document.head.append(style)
  panel.textContent = ru
    ? 'Разрешить Google Analytics использовать cookie для статистики посещений и запусков игр?'
    : 'Allow Google Analytics cookies to measure visits and game launches?'
  const actions = document.createElement('div')
  panel.append(actions)
  function button(parent, label, click) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    if (id && parent === footer) b.style.cssText = 'display:inline-block;font:inherit;color:inherit;background:none;padding:4px 8px;border:0;text-decoration:underline;cursor:pointer'
    b.onclick = click
    parent.append(b)
  }
  function apply(value) {
    panel.hidden = !!value
    if (value === 'yes') enable()
    else if (active) {
      active = false
      window['ga-disable-' + stream] = true
    }
  }
  function choose(value) {
    localStorage.setItem(key, value)
    apply(value)
  }
  button(actions, ru ? 'Разрешить' : 'Allow', () => choose('yes'))
  button(actions, ru ? 'Отказаться' : 'Decline', () => choose('no'))
  button(footer, ru ? 'Аналитика' : 'Analytics', () => {
    panel.hidden = false
    panel.querySelector('button').focus()
  })
  home.append(panel)
  // Keep the last controls reachable on short screens without moving content.
  const clearance = document.createElement('div')
  document.body.append(clearance)
  new ResizeObserver(() => {
    clearance.style.height = panel.offsetHeight
      ? 'calc(' + (panel.offsetHeight + 24) + 'px + env(safe-area-inset-bottom, 0px))'
      : '0'
  }).observe(panel)
  window.addEventListener('storage', e => {
    if (e.key === key || !e.key) apply(localStorage.getItem(key))
  })
  apply(localStorage.getItem(key))

  if (id) {
    window.addEventListener('portarium:event', e => send(e.detail))
    return
  }
  function select(e) {
    const a = e.target.closest('a.play')
    if (!active || !a || e.defaultPrevented || e.button > 1) return
    const params = {
      game_id: new URL(a.href).pathname.split('/')[1],
      game_name: a.closest('article').querySelector('h2').textContent,
    }
    // GA batches events. Hand the selection to the destination tab so a
    // fast navigation (including the isolation reload) cannot drop the hit.
    if (!e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && !a.target) {
      sessionStorage.setItem(selection, params.game_id + ':' + Date.now())
    } else {
      send('select_game', params)
    }
  }
  document.addEventListener('click', select)
  document.addEventListener('auxclick', select)
})()
