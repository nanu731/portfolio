document.addEventListener("DOMContentLoaded", () => {
  (() => {
    const $ = (s) => document.querySelector(s);

    const bar = document.createElement("div");
    bar.className = "desk";
    if ($("#contact-message")) {
      const t = $("#contact-message");
      t.after(bar);
      const show = () =>
        (bar.textContent =
          (t.maxLength - t.value.length).toLocaleString() + " characters left");
      t.addEventListener("input", show);
      show();
    }
  })();
  (() => {
    const $ = (q) => document.querySelector(q);
    const control = $("[data-shared-slider]") || $("#relocation-share");
    if (!control) return;
    const shared = control.hasAttribute("data-shared-slider");
    const output = $(shared ? "[data-shared-output]" : "[data-slider-output]");
    const rail = document.createElement("div");
    rail.className = "p-choices";
    rail.setAttribute("role", "group");
    rail.setAttribute(
      "aria-label",
      shared
        ? "Maximum share to move for both players"
        : "Maximum share of shots to move",
    );
    for (let v = 0; v <= 25; v += 5) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = v + "%";
      b.onclick = () => {
        if (control.disabled) return;
        control.value = String(v);
        control.dispatchEvent(new Event("input", { bubbles: true }));
        sync();
      };
      rail.append(b);
    }
    function sync() {
      Array.from(rail.children).forEach((b, i) => {
        b.disabled = control.disabled;
        b.setAttribute("aria-pressed", String(i * 5 === Number(control.value)));
      });
    }
    if (shared) {
      const label = control.closest("label");
      const group = document.createElement("div");
      group.className = "p-shared";
      label.before(group);
      group.append(label, rail);
    } else control.after(rail);
    control.classList.add("p-slider");
    const observer = new MutationObserver(sync);
    observer.observe(control, { attributes: true });
    if (output)
      observer.observe(output, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    sync();
  })();
  (() => {
    if (
      !/\/(nfl-qbs-re-evaluated|tennis-shots-and-errors|tennis-point-phases)\/?$/.test(
        location.pathname,
      )
    )
      return;
    const $ = (s) => document.querySelector(s);

    const group = (name, tag = "div") => {
      const el = document.createElement(tag);
      el.className = "sport-actions";
      if (tag === "div") el.setAttribute("role", "group");
      el.setAttribute("aria-label", name);
      return el;
    };
    function action(parent, text, fn) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.addEventListener("click", fn);
      parent.append(b);
      return b;
    }
    if ($("#nfl-profile-panel")) {
      const box = $("[data-exact-values]");
      if (box && matchMedia("(min-width:64rem)").matches) box.open = true;
      const note = $(".radar-detail summary");
      if (note) note.textContent = "Sources, raw values & uncertainty";
    }
    const subset = $("#tennis-subset");
    if (subset) {
      const g = group("Point selection");
      const buttons = Array.from(subset.options, (o) =>
        action(g, o.text, () => {
          if (o.selected) return;
          subset.value = o.value;
          subset.dispatchEvent(new Event("change", { bubbles: true }));
        }),
      );
      function sync() {
        buttons.forEach((b, i) => {
          b.setAttribute("aria-pressed", String(i === subset.selectedIndex));
          b.disabled = subset.disabled || subset.options[i].disabled;
        });
      }
      subset.addEventListener("change", sync);
      new MutationObserver(sync).observe(subset, {
        attributes: true,
        subtree: true,
      });
      subset.hidden = true;
      subset.style.display = "none";
      subset.after(g);
      sync();
    }
    const root = $("#results");
    if (root && location.pathname.includes("tennis-shots-and-errors")) {
      const nav = group("Match sections", "nav");
      nav.classList.add("wrap", "rally-nav");
      const links = [
        ["Rally court", ".rally-court"],
        ["Rally averages", "#timing-comparison"],
        ["Point log", "[data-point-log] summary"],
      ].map(([label, q]) => {
        const b = action(nav, label, () => {
          const target = root.querySelector(q);
          if (!target) return;
          if (target.matches("summary")) target.parentElement.open = true;
          target.focus({ preventScroll: true });
          target.scrollIntoView({
            block: "center",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
        });
        return [b, q];
      });
      const sync = () => {
        links.forEach(([b, q]) => (b.hidden = !root.querySelector(q)));
        nav.style.display =
          links.filter(([b]) => !b.hidden).length > 1 ? "flex" : "none";
      };
      root.before(nav);
      new MutationObserver(sync).observe(root, {
        childList: true,
        subtree: true,
      });
      sync();
    }
  })();
  (() => {
    const $ = (s) => document.querySelector(s);
    if ($("#mb-controls")) {
      const box = $(".mb-filters > summary");
      const units = $("[data-mb-units]"),
        span = $("[data-mb-window]");
      const update = () => {
        const label = [units, span]
          .map((s) => s.selectedOptions[0]?.text)
          .filter(Boolean)
          .join(" · ");
        if (label && box.textContent !== label) box.textContent = label;
      };
      update();
      $("#mb-controls").addEventListener("change", update);
      new MutationObserver(update).observe($("#mb-controls"), {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled"],
      });
    }
    if ($("#draft-pick-select")) {
      const pick = $("#draft-pick-select");
      const tray = document.createElement("div");
      tray.className = "pick-benchmark";
      tray.innerHTML =
        '<button type="button">Pin pick</button><output aria-live="polite"></output>';
      $(".controls:has(.pick-field)").after(tray);
      const button = tray.firstElementChild,
        label = tray.lastElementChild;
      const table = document.createElement("table");
      table.className = "b-picks";
      table.innerHTML = '<caption>Four-season WAR · wins above replacement</caption><thead><tr><th>Pick</th><th>Modeled</th><th>Observed mean</th><th>Observed median</th></tr></thead><tbody></tbody>';
      tray.before(table);
      let pinned = "";
      const update = () => {
        button.textContent = pinned ? "Unpin" : "Pin pick " + pick.value;
        button.setAttribute("aria-pressed", String(Boolean(pinned)));
        const body = table.tBodies[0];
        body.replaceChildren();
        const results = [];
        for (const id of new Set([pick.value, pinned].filter(Boolean))) {
          const target = $(`[data-reference-pick="${id}"] .target`);
          const model = target?.querySelector("dd")?.textContent.trim() || "Unavailable";
          const observed = target?.querySelector("p")?.textContent.match(/mean ([\d.−-]+), median ([\d.−-]+)/);
          const row = body.insertRow();
          const head = document.createElement("th");
          head.scope = "row";
          head.textContent = "#" + id + (id === pinned ? " · pinned" : "");
          row.append(head);
          for (const value of [model, observed?.[1], observed?.[2]]) {
            row.insertCell().textContent = value || "Unavailable";
          }
          results.push("#" + id + " " + model);
        }
        label.textContent = pinned ? "Modeled WAR · " + results.join(" / ") : "Compare two picks";
      };
      button.onclick = () => {
        pinned = pinned ? "" : pick.value;
        update();
      };
      pick.addEventListener("change", update);
      new MutationObserver(update).observe($("#draft-overview"), {
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"],
      });
      update();
    }
    if (location.pathname.includes("nba-trade-lab")) {
      function init() {
        const picker = $("#swapPicker");
        if (!picker) return false;
        const context = document.createElement("p");
        context.id = "pickContext";
        picker.querySelector(".swap-heading").after(context);
        const reset = document.createElement("button");
        reset.id = "clearPicker";
        reset.type = "button";
        reset.textContent = "Clear search & filter";
        $("#choices").before(reset);
        reset.onclick = () => {
          $("#onlyFits").checked = false;
          $("#lookup").value = "";
          $("#lookup").dispatchEvent(new Event("input", { bubbles: true }));
          $("#lookup").focus();
        };
        const update = () => {
          reset.hidden = !$("#onlyFits").checked && !$("#lookup").value;
          if (!picker.open) return;
          const other = [0, 1].find(
            (i) =>
              "Replace " + $("#send" + i + " strong").textContent !==
              $("#pickHeading").textContent,
          );
          if (other == null) return;
          const side = $("#send" + other);
          context.textContent =
            "In return · " +
            side.querySelector("strong").textContent +
            " · " +
            side.querySelector(".terms").textContent;
        };
        const observer = new MutationObserver(update);
        observer.observe(picker, {
          attributes: true,
          attributeFilter: ["open"],
        });
        observer.observe($("#choices"), { childList: true });
        update();
        return true;
      }
      if (!init()) {
        const ready = new MutationObserver(() => {
          if (init()) ready.disconnect();
        });
        ready.observe(document.body, { subtree: true, childList: true });
      }
    }
  })();
});
