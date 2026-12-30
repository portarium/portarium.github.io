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
  panel.style.cssText = 'padding:10px 14px;margin:0 0 16px;background:#202127;color:#eee;border-radius:10px;font:14px/1.5 Arial,sans-serif'
  panel.textContent = ru
    ? 'Разрешить Google Analytics использовать cookie для статистики посещений и запусков игр? '
    : 'Allow Google Analytics cookies to measure visits and game launches? '
  function button(parent, label, click) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    b.style.cssText = 'display:inline-block;font:inherit;color:inherit;background:none;padding:4px 8px;border:0;text-decoration:underline;cursor:pointer'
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
  button(panel, ru ? 'Разрешить' : 'Allow', () => choose('yes'))
  button(panel, ru ? 'Отказаться' : 'Decline', () => choose('no'))
  button(footer, ru ? 'Аналитика' : 'Analytics', () => {
    panel.hidden = false
    panel.scrollIntoView({ block: 'nearest' })
    panel.querySelector('button').focus()
  })
  home.prepend(panel)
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
