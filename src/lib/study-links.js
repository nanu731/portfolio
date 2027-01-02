(() => {
  const one = (s, root = document) => root.querySelector(s),
    many = (s, root = document) => [...root.querySelectorAll(s)];
  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function button(text, fn) {
    const el = node("button", text, "nx-action");
    el.type = "button";
    el.onclick = fn;
    return el;
  }
  function link(label, href) {
    const a = node("a", label, "nx-action");
    a.href = href;
    return a;
  }
  function go(el) {
    if (!el.matches("summary, a, input, button")) el.tabIndex = -1;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start" });
  }
  function projects(root) {
    return many(
      "li[data-study] a.entry, li[data-study] .related, .predictor-links a",
      root,
    ).map((a) => ({
      title: (one(".name", a) || a).textContent.replace(/→/g, "").trim(),
      href: a.getAttribute("href"),
      search: (
        a.textContent +
        " " +
        (a.closest("[data-study]")?.dataset.study || "")
      )
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " "),
    }));
  }
  const path = location.pathname.replace(/\/?$/, "/");
  if (path === "/") {
    const menu = node("dialog", null, "nx-finder");
    menu.setAttribute("aria-labelledby", "nx-finder-heading");
    const head = node("div", null, "nx-row"),
      label = node("label", "Find a project");
    label.id = "nx-finder-heading";
    label.htmlFor = "nx-query";
    head.append(
      label,
      button("Close", () => menu.close()),
    );
    const q = node("input"),
      list = node("div", null, "nx-results"),
      status = node("p", null, "nx-note");
    status.setAttribute("role", "status");
    q.id = "nx-query";
    q.type = "search";
    q.autofocus = true;
    q.placeholder = "Try tennis, trade or shots";
    const records = projects(document);
    if (!records.length) return;
    for (const r of records) {
      const a = link(r.title, r.href);
      if (a.origin !== location.origin) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.setAttribute("aria-label", r.title + " (opens in a new tab)");
      }
      a.addEventListener("click", () => menu.close());
      list.append(a);
    }
    function filter() {
      const terms = q.value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .split(/\s+/);
      const links = many("a", list);
      links.forEach(
        (a, i) =>
          (a.hidden = !terms.every((t) => records[i].search.includes(t))),
      );
      const n = links.filter((a) => !a.hidden).length;
      status.textContent = n
        ? n + " result" + (n === 1 ? "" : "s")
        : "No results. Try a sport or a shorter title.";
      list.scrollTop = 0;
    }
    q.oninput = filter;
    q.onkeydown = (e) => {
      if (e.isComposing) return;
      if (e.key === "Escape") {
        e.preventDefault();
        menu.close();
        return;
      }
      if (e.key === "Enter" && many("a:not([hidden])", list).length === 1)
        one("a:not([hidden])", list).click();
    };
    menu.append(head, q, status, list, link("Full directory →", "/projects/"));
    document.body.append(menu);
    filter();
    for (const old of many(".j-find")) {
      const open = button("Find a project", () => {
        menu.showModal();
        q.focus();
        q.select();
      });
      open.setAttribute("aria-haspopup", "dialog");
      old.replaceWith(open);
    }
  }
  if (path === "/projects/") {
    const main = one("main"),
      grid = one("[data-study-search]"),
      filters = one("[data-filters]");
    if (!grid || !filters) return;
    const toggle = button("Titles only", () => {
      const short = !main.classList.contains("nx-compact");
      const url = new URL(location.href);
      if (short) url.searchParams.set("layout", "titles");
      else url.searchParams.delete("layout");
      history.replaceState(history.state, "", url);
      restoreLayout();
    });
    const line = node("div", null, "nx-row nx-directory");
    grid.before(line);
    line.append(grid, toggle);
    function restoreLayout() {
      const compact =
        new URL(location.href).searchParams.get("layout") === "titles";
      main.classList.toggle("nx-compact", compact);
      toggle.textContent = compact ? "Show questions" : "Titles only";
    }
    addEventListener("popstate", restoreLayout);
    restoreLayout();
  }
  if (path === "/knicks/") {
    const q = one("#question"),
      row = node("div", null, "nx-row nx-topics");
    if (!q) return;
    row.append(node("span", "Try"));
    for (const topic of ["Bridges", "Brunson", "Rebounds"]) {
      row.append(
        button(topic, () => {
          q.value = topic;
          q.dispatchEvent(new Event("input", { bubbles: true }));
          q.focus();
        }),
      );
    }
    const show = () => (row.hidden = !!q.value);
    q.closest(".find").after(row);
    q.addEventListener("input", show);
    one("#controls").addEventListener("click", () =>
      requestAnimationFrame(show),
    );
    addEventListener("hashchange", show);
    requestAnimationFrame(show);
  }
  if (path.startsWith("/knicks/")) {
    const report = one("main > .report");
    if (report) {
      const panels = many("details:not(.court-read)", report);
      const group = node("div", null, "nx-row nx-report");
      const first = panels[0];
      if (!first) return;
      if (path.endsWith("/replays/")) {
        const names = [
          ...new Set(
            panels
              .map((p) => one("summary", p)?.textContent.split(" · ")[0].trim())
              .filter(Boolean),
          ),
        ];
        const select = node("select", null, "nx-select");
        select.setAttribute("aria-label", "Open the first replay for a player");
        select.add(new Option("Jump to a player…", ""));
        for (const name of names) select.add(new Option(name, name));
        select.onchange = () => {
          const target = panels.find((p) =>
            one("summary", p).textContent.startsWith(select.value + " · "),
          );
          if (!target) return;
          select.selectedIndex = 0;
          target.open = true;
          go(one("summary", target));
        };
        group.append(select);
      } else {
        const shortcut = button(
          "Open " + (first.querySelector("summary")?.textContent || "details"),
          () => {
            first.open = true;
            go(one("summary", first));
          },
        );
        group.append(shortcut);
      }
      report.prepend(group);
    }
  }
})();
