/** Runs before React paints — avoids a wrong-theme flash on first load. */
(function bootstrapTheme() {
  let stored: string | null = null
  try {
    stored = localStorage.getItem('theme')
  } catch { /* storage unavailable */ }

  const dark = matchMedia('(prefers-color-scheme: dark)').matches
  const theme = stored === 'dark' || stored === 'light' ? stored : dark ? 'dark' : 'light'
  const el = document.documentElement
  el.dataset.theme = theme
  el.style.backgroundColor = theme === 'dark' ? '#071230' : '#cfe6f5'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#071230' : '#cfe8f7')
})()