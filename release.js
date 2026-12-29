(() => {
  const repo = "SHaagmann/Rudel";
  const releases = "https://github.com/" + repo + "/releases";
  const version = document.getElementById("version");
  const installer = document.getElementById("installer");
  const unsigned = document.getElementById("unsigned");

  function windowsSetup(assets, tag) {
    const prefix = releases + "/download/" + encodeURIComponent(tag) + "/";
    const candidates = assets.filter(
      (asset) =>
        asset.state === "uploaded" &&
        /^rudel[ ._-].*\b(setup|installer)\b.*\.exe$/i.test(
          asset.name.replaceAll("_", "-"),
        ) &&
        !/(arm|ia32|win32|x86(?![_-]64)|portable|uninstall)/i.test(
          asset.name,
        ) &&
        asset.browser_download_url?.startsWith(prefix),
    );
    const exact =
      "rudel-setup-" + tag.replace(/^v/i, "").toLowerCase() + ".exe";
    return (
      candidates.find((asset) => asset.name.toLowerCase() === exact) ??
      candidates.find((asset) => /x64|amd64|x86[_-]64/i.test(asset.name)) ??
      (candidates.length === 1 ? candidates[0] : undefined)
    );
  }

  let lastCheck = 0;
  const interval = 10 * 60 * 1000;
  async function refresh() {
    if (document.hidden || Date.now() - lastCheck < interval) return;
    lastCheck = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(
        "https://api.github.com/repos/" + repo + "/releases/latest",
        {
          signal: controller.signal,
          credentials: "omit",
          referrerPolicy: "no-referrer",
          cache: "no-cache",
        },
      );
      if (!response.ok) return;
      const release = await response.json();
      const tag = release.tag_name;
      if (
        release.draft ||
        release.prerelease ||
        typeof tag !== "string" ||
        !tag
      )
        return;
      const asset = windowsSetup(release.assets ?? [], tag);
      version.textContent = "RUDEL " + tag.replace(/^v(?=\d)/i, "");
      version.href = releases + "/tag/" + encodeURIComponent(tag);
      installer.href = asset?.browser_download_url ?? version.href;
      // Only this exact binary was checked with Windows Authenticode.
      unsigned.hidden =
        asset?.digest !==
        "sha256:b71164084a393f27f98985637e33d9094d223e02ee947b768671e9a445c9a754";
    } catch {
      // Keep the static /latest links or the last successfully loaded pair.
    } finally {
      clearTimeout(timeout);
    }
  }

  refresh();
  document.addEventListener("visibilitychange", refresh);
  setInterval(refresh, interval);
})();
