(() => {
  const slug = location.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1];
  if (!slug) return;
  const q = (s, r = document) => r.querySelector(s);
  const all = (s, r = document) => Array.from(r.querySelectorAll(s));
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function button(label, fn) {
    const b = el("button", "study-pick", label);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function bar(label) {
    const box = el("div", "study-choices");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", label);
    return box;
  }
  function choose(control, list, label) {
    const box = bar(label);
    list.forEach(([text, value]) => {
      const b = button(text, () => {
        if (control.disabled) return;
        control.value = value;
        control.dispatchEvent(
          new Event(control.type === "range" ? "input" : "change", {
            bubbles: true,
          }),
        );
        sync();
      });
      box.append(b);
    });
    const buttons = all("button", box);
    function sync() {
      list.forEach(([, value], i) => {
        buttons[i].setAttribute(
          "aria-pressed",
          String(control.value === String(value)),
        );
        buttons[i].disabled = control.disabled;
      });
    }
    control.addEventListener("change", sync);
    control.addEventListener("input", sync);
    document.addEventListener("click", () => requestAnimationFrame(sync));
    new MutationObserver(sync).observe(control, {
      attributes: true,
      childList: true,
    });
    sync();
    return box;
  }
  function observe(root, fn) {
    new MutationObserver(fn).observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    fn();
  }
  function go(node) {
    if (!node) return;
    for (let a = node.parentElement; a; a = a.parentElement)
      if (a.tagName === "DETAILS") a.open = true;
    if (node.tabIndex < 0) node.tabIndex = -1;
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: "center", behavior: "instant" });
  }
  function setup() {
    if (slug === "nba-shot-selection-analytics") {
      const box = bar("Compare estimates"),
        saved = el("div", "study-snapshot");
      const e = q("spatial-shot-explorer"),
        slider = q("#relocation-share");
      const pin = button("Pin estimate", () => {
        if (!saved.hidden) {
          saved.hidden = true;
          pin.textContent = "Pin estimate";
        } else {
          const p = e.currentPlayer;
          if (!p?.relocation_available || slider.disabled) return;
          saved.replaceChildren(
            el(
              "strong",
              "",
              "Pinned · " +
                p.player_name +
                " · " +
                p.season +
                " · " +
                slider.value +
                "% requested",
            ),
            el(
              "span",
              "",
              all(".b-gain > *")
                .map((n) => n.textContent)
                .join(" · "),
            ),
          );
          saved.hidden = false;
          pin.textContent = "Unpin estimate";
        }
        sync();
      });
      function sync() {
        pin.disabled =
          saved.hidden &&
          (!e.currentPlayer?.relocation_available || slider.disabled);
      }
      saved.hidden = true;
      saved.setAttribute("role", "status");
      box.append(pin, saved);
      slider.closest(".slider-block").append(box);
      observe(q(".b-gains"), sync);
      new MutationObserver(sync).observe(slider, {
        attributes: true,
        attributeFilter: ["disabled"],
      });
    }
    if (slug === "nba-player-comparison") {
      const [a, b] = all("spatial-shot-explorer");
      const box = bar("Player B examples");
      box.append(el("strong", "", "Try against"));
      for (const name of ["Stephen Curry", "Kevin Durant"]) {
        const pick = button(name, () => {
          const entry = b.players?.find((p) => p.player_name === name);
          if (entry && String(entry.player_id) !== a.dataset.selectedId)
            b.selectSuggestion(entry);
        });
        box.append(pick);
        function sync() {
          const entry = b.players?.find((p) => p.player_name === name);
          pick.disabled =
            !entry ||
            String(entry.player_id) === a.dataset.selectedId ||
            b.search.disabled;
          pick.setAttribute(
            "aria-pressed",
            String(!!entry && String(entry.player_id) === b.dataset.selectedId),
          );
        }
        document.addEventListener("comparison-rendered", sync);
        observe(q("[data-status]", b), sync);
        observe(q("[data-status]", a), sync);
      }
      q(".std-selection-area").after(box);
    }
    if (slug === "nba-statistical-twins") {
      const box = bar("Explore twins");
      const buttons = [
        ["Guess the twin", "#twin-play"],
        ["View twin map", ".twins-map summary"],
      ];
      for (const [label, selector] of buttons)
        box.append(
          button(label, () => {
            const trigger = q(selector);
            if (selector.includes("summary")) {
              trigger.parentElement.open = true;
              go(trigger);
            } else trigger.click();
          }),
        );
      q("#surprise").parentElement.after(box);
    }
    if (slug === "nba-economics") {
      const select = q("[data-mb-metric]");
      const box = choose(
        select,
        [
          ["Impact rate", "lebron"],
          ["Wins (WAR)", "war"],
        ],
        "Contribution",
      );
      const label = select.closest("label");
      label.after(box);
      label.hidden = true;
      label.style.display = "none";
      box.classList.add("study-metric");
    }
    if (slug === "nba-draft-success") {
      const pick = q("#draft-pick-select");
      const box = choose(
        pick,
        [1, 14, 30, 60]
          .filter((v) => pick.querySelector('option[value="' + v + '"]'))
          .map((v) => ["#" + v, v]),
        "Jump to draft pick",
      );
      box.prepend(el("strong", "", "Jump to pick"));
      q(".b-picks").before(box);
    }
    if (slug === "nba-trade-lab") {
      function init() {
        if (!q("#swapPicker") || !q("#send0")) return;
        wait.disconnect();
        const filter = q("#onlyFits"),
          search = q("#lookup");
        const jump = button("Replace left player · passing swaps", () => {
          q("#send0").click();
          if (!filter.checked) filter.click();
          search.focus();
        });
        q(".court").after(jump);
      }
      const wait = new MutationObserver(init);
      wait.observe(q("main"), { subtree: true, childList: true });
      init();
    }
    if (slug === "nfl-qbs-re-evaluated") {
      const select = q("#compare-attribute");
      const box = choose(
        select,
        Array.from(select.options).map((o) => [o.text, o.value]),
        "Quarterback attribute",
      );
      box.classList.add("study-attrs");
      select.closest(".sports-compare").before(box);
      select.style.display = "none";
      q("label[for=compare-attribute]").style.display = "none";
    }
    if (slug === "nfl-run-the-ball") {
      const clock = q("#clock");
      const box = choose(
        clock,
        [
          ["Never", 0],
          ["Half the time", 50],
          ["Always", 100],
        ],
        "Fourth-down snap after two stops",
      );
      q(".sports-risk").after(box);
    }
    if (slug === "tennis-shots-and-errors") {
      observe(q("#results"), () => {
        const court = q(".rally-court"),
          line = q(".rally-switch");
        if (!court || !line || q(".study-play")) return;
        const play = button("Play point", () => court.click());
        play.classList.add("study-play");
        line.before(play);
        const sync = () => {
          play.disabled = court.disabled;
          const next = q("[data-action]", court)?.textContent || "";
          play.textContent = /replay|restart/i.test(next)
            ? "Replay point"
            : /next/i.test(next)
              ? "Next shot"
              : "Play point";
        };
        new MutationObserver(sync).observe(court, {
          attributes: true,
          childList: true,
          subtree: true,
          characterData: true,
        });
        sync();
      });
    }
    if (slug === "tennis-point-phases") {
      const stages = q(".sports-stages");
      observe(stages, () => {
        const phases = all("#tennis-view .section > .phase");
        all("tbody th", stages).forEach((th, i) => {
          if (!phases[i] || q("button", th)) return;
          const name = th.textContent;
          const jump = button(name + " ↓", () => go(phases[i]));
          jump.setAttribute("aria-label", "Inspect " + name + " points");
          th.replaceChildren(jump);
        });
      });
    }
    if (slug === "tennis-challenger-to-atp") {
      const table = q("table.rates"),
        tbody = table.tBodies[0],
        rows = Array.from(tbody.rows);
      const change = (row) =>
        Math.abs(parseFloat(row.cells[3].textContent.trim().replace("−", "-")));
      const sort = button("Largest changes first", () => {
        const enabled = sort.getAttribute("aria-pressed") !== "true";
        tbody.append(
          ...(enabled
            ? rows.slice().sort((a, b) => change(b) - change(a))
            : rows),
        );
        sort.setAttribute("aria-pressed", String(enabled));
        sort.textContent = enabled
          ? "Restore original order"
          : "Largest changes first";
      });
      sort.setAttribute("aria-pressed", "false");
      table.before(sort);
      const link = button("Rank hard-court changes ↓", () => {
        if (sort.getAttribute("aria-pressed") === "false") sort.click();
        go(sort);
      });
      q(".lead nav").after(link);
    }
  }
  if (document.readyState === "complete") setup();
  else window.addEventListener("load", setup, { once: true });
})();
