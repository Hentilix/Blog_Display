(() => {
  const root = document.documentElement;
  const themeButton = document.getElementById("theme-toggle");
  const transitionStatus = document.getElementById("theme-transition-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let themeTimer = 0;

  function syncGiscusTheme(theme) {
    const frame = document.querySelector("iframe.giscus-frame");
    if (!frame?.contentWindow) return;

    frame.contentWindow.postMessage(
      { giscus: { setConfig: { theme } } },
      "https://giscus.app"
    );
  }

  function applyTheme(theme, persist = false) {
    const nextTheme = theme === "dark" ? "dark" : "light";
    root.dataset.theme = nextTheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      nextTheme === "dark" ? "#111113" : "#F5F5F7"
    );

    if (themeButton) {
      const isDark = nextTheme === "dark";
      const label = isDark ? "切换到白天模式" : "切换到夜间模式";
      themeButton.setAttribute("aria-pressed", String(isDark));
      themeButton.setAttribute("aria-label", label);
      themeButton.title = label;
    }

    if (persist) {
      try {
        window.localStorage.setItem("hentilix-theme", nextTheme);
      } catch (_) {
        // The current page still changes theme when storage is unavailable.
      }
    }

    syncGiscusTheme(nextTheme);
    document.dispatchEvent(new CustomEvent("hentilix:themechange", { detail: { theme: nextTheme } }));
  }

  function finishThemeTransition() {
    window.clearTimeout(themeTimer);
    themeTimer = 0;
    root.classList.remove("theme-changing");
  }

  applyTheme(root.dataset.theme);
  themeButton?.addEventListener("click", () => {
    const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
    window.clearTimeout(themeTimer);
    root.classList.toggle("theme-changing", !reducedMotion.matches);
    applyTheme(nextTheme, true);
    if (transitionStatus) {
      transitionStatus.textContent = nextTheme === "dark" ? "已切换到夜间模式。" : "已切换到白天模式。";
    }
    if (!reducedMotion.matches) themeTimer = window.setTimeout(finishThemeTransition, 300);
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) finishThemeTransition();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finishThemeTransition();
  });
  const giscusScript = document.querySelector("script[src*='giscus.app/client.js']");
  const giscusFrame = document.querySelector("iframe.giscus-frame");
  if (giscusScript && giscusFrame) {
    giscusFrame.addEventListener("load", () => {
      syncGiscusTheme(root.dataset.theme);
    }, { once: true });
  } else if (giscusScript) {
    const giscusObserver = new MutationObserver(() => {
      const frame = document.querySelector("iframe.giscus-frame");
      if (!frame) return;
      frame.addEventListener("load", () => syncGiscusTheme(root.dataset.theme), { once: true });
      giscusObserver.disconnect();
    });
    giscusObserver.observe(document.body, { childList: true, subtree: true });
  }

  const tabs = Array.from(document.querySelectorAll(".collection-tab"));
  const panels = Array.from(document.querySelectorAll(".collection-panel"));
  const recentWorks = Array.from(document.querySelectorAll("[data-category-now]"));

  if (tabs.length && panels.length) {
    const activateTab = (tab, updateHash = true) => {
      const category = tab.dataset.category;

      tabs.forEach((candidate) => {
        const selected = candidate === tab;
        candidate.setAttribute("aria-selected", String(selected));
        candidate.tabIndex = selected ? 0 : -1;
      });

      panels.forEach((panel) => {
        panel.hidden = panel.id !== `collection-panel-${category}`;
      });
      recentWorks.forEach((line) => { line.hidden = line.dataset.categoryNow !== category; });

      if (updateHash) history.replaceState(null, "", `#${category}`);
      window.dispatchEvent?.(new CustomEvent('collectionchange', {detail: {category}}));
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = index;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        else return;

        event.preventDefault();
        tabs[nextIndex].focus();
        activateTab(tabs[nextIndex]);
      });
    });

    const hashCategory = window.location.hash.slice(1);
    const initialTab = tabs.find((tab) => tab.dataset.category === hashCategory) || tabs[0];
    activateTab(initialTab, false);
  }
})();
