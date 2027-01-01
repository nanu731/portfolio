// Run with a Playwright Page against an isolated build, once per viewport.
async (page, origin) => {
  const check = (ok, message) => { if (!ok) throw Error(message) }
  const open = async slug => {
    await page.goto(new URL('/projects/'+slug+'/', origin).href)
    await page.evaluate(() => document.fonts.ready)
  }
  const text = selector => page.locator(selector).first().innerText()
  const fit = async () => {
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url())
  }

  await open('nba-draft-success')
  await page.click('.pick-benchmark button')
  await page.selectOption('#draft-pick-select','22')
  const picks = await text('.b-picks')
  check(['#41','#22','3.81','0.47'].every(x => picks.includes(x)), picks)
  await fit()

  await open('nba-statistical-twins')
  await page.locator('.twins-results .match').nth(1).click()
  check((await text('.twins-results #profile')).includes('Damian Lillard'), 'Twin profile')
  await fit()

  await open('nba-economics')
  await page.locator('.mb-examples button').nth(1).click()
  check((await text('.b-pay #mb-player-comparison')).includes(await text('.mb-examples button:nth-of-type(2)')), 'Salary example')
  await fit()

  await open('nba-trade-lab')
  await page.click('.b-pin')
  const saved = await text('.b-saved')
  await page.click('#send0')
  await page.click('#choices button')
  check((await text('.b-saved')) === saved && !saved.includes(await text('#send0 strong')), 'Pinned trade changed')
  await page.click('#rewind')
  check(saved.includes(await text('#send0 strong')), 'Trade undo')
  await fit()

  await open('nba-shot-selection-analytics')
  await page.selectOption('#season-select','2024-25')
  await page.waitForSelector('.b-compare[href*="2024-25"]')
  await page.locator('.p-choices button').filter({hasText: /^15%$/}).click()
  const url = new URL(await page.locator('.b-compare').evaluate(el=>el.href))
  await fit()
  await page.click('.b-compare')
  await page.waitForFunction(({id,season})=>{
    const player = document.querySelector('spatial-shot-explorer')?.currentPlayer
    return player?.player_id === id && player.season === season
  }, {id:url.searchParams.get('player'),season:url.searchParams.get('season')})
  check(await page.inputValue('[data-shared-slider]') === '0', 'Expected historical baseline')
  await page.locator('.std-change-player').nth(1).click()
  await page.fill('#std-picker-search', 'Stephen Curry')
  await page.locator('[data-std-option]').first().click()
  await page.locator('.p-choices button').filter({hasText:/^15%$/}).click()
  await page.waitForFunction(() => {
    const rows = [...document.querySelectorAll('.b-gain')]
    return rows.length === 2 && rows.every(row => row.textContent.includes('90% range') && parseFloat(row.querySelector('small').textContent) > 0)
  })
  await fit()

  await open('nfl-qbs-re-evaluated')
  await page.selectOption('#compare-attribute', {label:'Deep accuracy'})
  const left = await text('.sports-pair strong')
  await page.click('.nfl-swap')
  await page.waitForFunction(value=>document.querySelector('.sports-pair div:nth-child(2) strong')?.textContent===value,left)
  await fit()

  await open('nfl-run-the-ball')
  const before = await text('.sports-verdict')
  await page.click('.sports-risk button:last-of-type')
  check(await page.inputValue('#risk') === '2' && before !== await text('.sports-verdict'), 'Pass risk')
  await fit()

  await open('tennis-challenger-to-atp')
  await page.click('.sports-action')
  check(await page.locator('.with-counts .sports-count:visible').count() === 10, 'Rate counts')
  await fit()

  await open('tennis-point-phases')
  await page.getByRole('button', {name:'Break points',exact:true}).click()
  await page.waitForFunction(()=>/break points/i.test(document.querySelector('.sports-stages caption')?.textContent))
  await fit()

  await open('tennis-shots-and-errors')
  await page.getByText('Rally averages',{exact:true}).first().click()
  const timing = await text('.ta-timing')
  await page.click('.ta-count-rule')
  await page.waitForFunction(previous=>document.querySelector('.ta-timing')?.innerText!==previous,timing)
  await fit()
}
