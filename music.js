// Replace this URL to use a different public playlist.
var SPOTIFY_PLAYLIST =
  "https://open.spotify.com/playlist/1ZNIetyhnoL6lS5KeFYlrb?si=BGUVCosjQJibkFepg9r6fQ";

(function () {
  const dock = document.getElementById("musicDock");
  const button = document.getElementById("musicButton");
  const size = document.getElementById("musicSize");
  const panel = document.getElementById("musicPanel");
  const content = document.getElementById("musicContent");
  const loading = document.getElementById("musicLoading");
  const retry = document.getElementById("musicRetry");
  const link = document.getElementById("spotifyLink");
  const playlist = SPOTIFY_PLAYLIST.match(/playlist[/:]([a-zA-Z0-9]+)/);
  const shortScreen = matchMedia("(max-height: 524px)");
  let expanded = false;

  if (playlist) {
    link.href = "https://open.spotify.com/playlist/" + playlist[1];
  } else {
    loading.textContent = "No playlist configured.";
    link.hidden = size.hidden = true;
  }

  // Keep one embed mounted so resizing or folding the player preserves playback.
  function loadPlaylist() {
    if (!playlist || content.querySelector("iframe")) return;
    loading.textContent = "Loading playlist…";
    retry.hidden = false;
    retry.disabled = true;
    const frame = document.createElement("iframe");
    frame.title = "Spotify playlist";
    frame.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    frame.src = "https://open.spotify.com/embed/playlist/" + playlist[1] + "?theme=0";
    // Browsers fire iframe "load" even for network error pages. Check connectivity
    // in parallel, without reading the cross-origin response or sending cookies.
    const controller = new AbortController();
    const reachable = fetch(frame.src, {
      method: "HEAD", mode: "no-cors", credentials: "omit", signal: controller.signal
    }).then(() => true, () => controller.signal.aborted);
    const timer = setTimeout(() => controller.abort(), 4000);
    const slow = setTimeout(function () {
      loading.textContent = "Taking a while? Try opening Spotify below.";
      retry.disabled = false;
    }, 10000);
    function unavailable() {
      clearTimeout(slow);
      frame.remove();
      loading.textContent = "Couldn’t reach Spotify.";
      retry.disabled = false;
    }
    frame.addEventListener("error", unavailable, { once: true });
    frame.addEventListener("load", async function () {
      const online = await reachable;
      clearTimeout(timer);
      clearTimeout(slow);
      if (!frame.isConnected) return;
      if (!online) return unavailable();
      loading.parentElement.hidden = true;
      frame.classList.add("ready");
    }, { once: true });
    content.appendChild(frame);
  }
  retry.addEventListener("click", function () {
    const frame = content.querySelector("iframe");
    if (frame) frame.remove();
    button.focus({ preventScroll: true });
    loadPlaylist();
  });

  function updateSize() {
    const large = expanded && !shortScreen.matches;
    size.hidden = !playlist || shortScreen.matches;
    dock.classList.toggle("large", large);
    size.setAttribute("aria-expanded", large);
    size.title = large ? "Compact player" : "Expand playlist";
    size.setAttribute("aria-label", size.title);
  }
  function setOpen(open) {
    if (open) loadPlaylist();
    dock.classList.toggle("open", open);
    button.setAttribute("aria-expanded", open);
    button.title = open ? "Minimize music player" : "Open music player";
    button.setAttribute("aria-label", button.title);
    panel.inert = size.inert = !open;
  }
  button.addEventListener("click", function () {
    setOpen(!dock.classList.contains("open"));
  });
  size.addEventListener("click", function () {
    expanded = !expanded;
    updateSize();
  });
  shortScreen.addEventListener("change", updateSize);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && dock.classList.contains("open")) {
      if (dock.contains(document.activeElement)) button.focus({ preventScroll: true });
      setOpen(false);
    }
  });
  setOpen(false);
  updateSize();
  dock.hidden = false;
})();
