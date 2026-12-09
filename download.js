"use strict";
(() => {
  const byId = (id) => document.getElementById(id);
  const status = byId("release-status");
  const download = byId("apk-download");
  const prefix = "https://github.com/enuonew-world/voice-routine-release/releases/download/";
  function validate(m) {
    if (!m || m.schemaVersion !== 1 || m.packageName !== "app.voiceroutine" ||
        typeof m.versionName !== "string" || !/^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}$/.test(m.versionName) ||
        !Number.isSafeInteger(m.versionCode) || m.versionCode < 1 || m.versionCode > 2100000000 ||
        !Number.isSafeInteger(m.sizeBytes) || m.sizeBytes < 1 || m.sizeBytes > 64 * 1024 * 1024 ||
        typeof m.sha256 !== "string" || !/^[a-fA-F0-9]{64}$/.test(m.sha256) ||
        typeof m.releaseDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(m.releaseDate) ||
        !Array.isArray(m.releaseNotes) || m.releaseNotes.length > 5 ||
        !m.releaseNotes.every(n => typeof n === "string" && n.length > 0 && n.length <= 200)) return false;
    const date = new Date(m.releaseDate + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10) === m.releaseDate &&
      m.downloadUrl === prefix + "v" + m.versionName + "/VoiceRoutine-v" + m.versionName + ".apk";
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  fetch("/version.json", {cache:"no-cache", credentials:"omit", redirect:"error", signal:controller.signal})
    .then(async r => {
      if (!r.ok) throw new Error("Unavailable");
      const declared = Number(r.headers.get("content-length"));
      if (declared > 16384) throw new Error("Too large");
      const raw = await r.text();
      if (new TextEncoder().encode(raw).length > 16384) throw new Error("Too large");
      return JSON.parse(raw);
    })
    .then(m => {
      if (!validate(m)) throw new Error("Invalid release");
      status.textContent = "최신 버전 v" + m.versionName;
      const meta = byId("release-meta");
      meta.textContent = m.releaseDate + " · " + (m.sizeBytes / 1000000).toFixed(1) + " MB";
      meta.hidden = false;
      download.href = m.downloadUrl;
      download.textContent = "APK 다운로드 · v" + m.versionName + " ↓";
      download.hidden = false;
      byId("release-help").textContent = "Android 기기에서 설치하세요. 기존 앱은 삭제할 필요가 없습니다.";
      for (const note of m.releaseNotes) {
        const li = document.createElement("li");
        li.textContent = note;
        byId("release-notes").append(li);
      }
      byId("release-hash").textContent = m.sha256;
      byId("release-details").hidden = false;
    })
    .catch(() => {
      status.textContent = "다운로드 정보 확인 불가";
      byId("release-help").textContent = "잠시 후 다시 접속하거나 전체 배포 이력에서 APK를 확인하세요.";
      byId("release-meta").hidden = true;
      byId("release-details").hidden = true;
      download.hidden = true;
      download.removeAttribute("href");
    })
    .finally(() => clearTimeout(timeout));
})();
