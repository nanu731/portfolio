(() => {
  const projects = {
    'tennis-challenger-to-atp': 'tour',
    'tennis-point-phases': 'stages',
    'tennis-shots-and-errors': 'rally',
    'nfl-qbs-re-evaluated': 'qbs',
    'nfl-run-the-ball': 'plans'
  }
  const slug = location.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1]
  if (!Object.hasOwn(projects, slug)) return
  const main = document.querySelector('#main-content')
  if (!main) return
  const study = main.dataset.studyView = projects[slug]
  const q = (selector, root = main) => root.querySelector(selector)
  function el(tag, text, cls) {
    const node = document.createElement(tag)
    if (text) node.textContent = text
    if (cls) node.className = cls
    return node
  }
  function watch(root, sync) {
    if (!root) return
    new MutationObserver(sync).observe(root, { childList: true, subtree: true, characterData: true })
    sync()
  }
  function action(text, fn) {
    const button = el('button', text, 'sports-action')
    button.type = 'button'
    button.addEventListener('click', fn)
    return button
  }

  if (study === 'tour') {
    const nav = q('.opening nav')
    if (nav) q('.lead')?.append(nav)
    const rates = q('table.rates'), counts = q('#counts table')
    if (!rates || !counts) return
    const paired = [...rates.tBodies[0].rows].map(row => [row, [...counts.tBodies[0].rows].find(
      item => item.cells[0].textContent.trim() === row.cells[0].textContent.trim()
    )])
    if (paired.some(([, match]) => !match)) return
    for (const [row, match] of paired) {
      for (const column of [1, 2]) row.cells[column].append(el('small', match.cells[column].textContent, 'sports-count'))
    }
    const toggle = action('Show counts beside rates', () => {
      toggle.setAttribute('aria-pressed', String(rates.classList.toggle('with-counts')))
    })
    toggle.setAttribute('aria-pressed', 'false')
    rates.before(toggle)
  }

  if (study === 'plans') {
    const risk = q('#risk'), clock = q('#clock'), board = q('#goal-line')
    if (!risk || !clock || !board) return
    const detail = el('details', '', 'sports-history')
    const intro = q('.goal-intro')
    detail.append(el('summary', 'The interception & the original odds'), ...intro.children)
    intro.replaceWith(detail)
    const line = el('div', '', 'sports-risk')
    const label = el('span')
    const adjust = el('a', 'Both assumptions')
    const target = q('.assumption-head h3')
    target.id = 'play-assumptions'
    target.tabIndex = -1
    adjust.href = '#' + target.id
    const options = [0, 2].map(value => {
      const button = action(value + '%', () => {
        risk.value = String(value)
        risk.dispatchEvent(new Event('input', { bubbles: true }))
      })
      button.setAttribute('aria-label', value + '% turnover risk per pass')
      return button
    })
    function sync() {
      label.textContent = 'Pass turnover risk' + ([0, 2].includes(risk.valueAsNumber) ? '' : ' · ' + risk.value + '%')
      options.forEach((button, i) => button.setAttribute('aria-pressed', String(risk.valueAsNumber === i * 2)))
      adjust.textContent = 'Fourth-down snap after two stops · ' + clock.value + '%'
      line.hidden = q('.interactive').hidden
    }
    line.append(label, ...options, adjust)
    q('.plans').before(line)
    const headline = el('p', '', 'sports-verdict')
    line.after(headline)
    watch(q('.plans'), () => {
      sync()
      headline.textContent = q('.verdict strong')?.textContent || ''
    })
    board.addEventListener('input', sync)
    const caution = el('p', '2014 regular season · 0 turnovers on 106 passes from the one. The plan estimates depend on the assumed risk.', 'sports-caution')
    line.before(caution)
  }

  if (study === 'qbs') {
    const table = q('.profile-readout > table'), layout = q('.radar-layout')
    if (!table || !layout) return
    const bar = el('div', '', 'sports-compare')
    const select = el('select')
    select.name = 'attribute'
    select.id = 'compare-attribute'
    const label = el('label', 'Attribute')
    label.htmlFor = select.id
    for (const row of table.tBodies[0].rows) select.add(new Option(row.cells[0].textContent, row.sectionRowIndex))
    const results = el('div', '', 'sports-pair')
    results.setAttribute('role', 'status')
    function sync() {
      const row = table.tBodies[0].rows[select.value]
      if (!row) return results.replaceChildren()
      const pair = [1, 2].map(index => {
        const item = el('div')
        const cell = row.cells[index].cloneNode(true)
        cell.querySelectorAll('small, br').forEach(node => node.before(' '))
        item.append(el('span', table.tHead.rows[0].cells[index].textContent), el('strong', cell.textContent.trim()))
        return item
      })
      const key = select.selectedIndex < 2 ? 'ESPN preseason rank · #1 is best' : 'Season percentile · Higher is better'
      results.replaceChildren(...pair, el('small', key))
    }
    select.addEventListener('change', sync)
    watch(table, sync)
    bar.append(label, select, results)
    layout.prepend(bar)
  }

  if (study === 'stages') {
    const view = q('#tennis-view')
    const controls = q('.tennis-controls')
    if (!controls || !view) return
    const box = el('div', '', 'sports-stages')
    controls.after(box)
    watch(view, () => {
      const phases = [...view.querySelectorAll('.section > .phase')]
      const selection = q('.section > h2', view)
      const player = q('.profile-heading h2', view)
      if (!player || !phases.length || !selection) return box.replaceChildren()
      const table = el('table')
      table.append(el('caption', 'Point endings · ' + selection.textContent))
      const headers = table.createTHead().insertRow()
      for (const title of ['Stage', 'Win %', 'Wins / points']) {
        const head = el('th', title)
        head.scope = 'col'
        headers.append(head)
      }
      const body = table.createTBody()
      for (const phase of phases) {
        const name = q('.phase-name button', phase) || q('.phase-name', phase), value = q('.ending-win-summary strong', phase)
        if (!name || !value) continue
        const row = body.insertRow()
        const head = el('th', name.textContent.trim())
        head.scope = 'row'
        const parts = value.textContent.match(/^([0-9.]+%) won · ([0-9,]+) of ([0-9,]+) points$/)
        if (parts) row.append(head, el('td', parts[1]), el('td', parts[2] + ' / ' + parts[3]))
        else {
          const fallback = el('td', value.textContent)
          fallback.colSpan = 2
          row.append(head, fallback)
        }
      }
      if (!body.rows.length) return box.replaceChildren()
      table.setAttribute('role','table')
      for (const x of table.querySelectorAll('thead,tbody,tr,th,td')) x.setAttribute('role',x.tagName==='TH' ? x.scope==='col'?'columnheader':'rowheader' : ({THEAD:'rowgroup',TBODY:'rowgroup',TR:'row',TD:'cell'})[x.tagName])
      box.replaceChildren(table, el('small', 'Only included points ending at each stage count. Missing details can change the pattern.'))
    })
  }
})()
