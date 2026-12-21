(function(){
"use strict";
function esc(s){ s = (s==null)?"":String(s); return s.replace(/[&<>"']/g, function(c){
  var m = {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}; return m[c];
});}
function fmtTime(sec){
  if (!isFinite(sec) || sec < 0) sec = 0;
  var m = Math.floor(sec/60), s = Math.floor(sec%60);
  return m + ":" + (s<10?"0":"") + s;
}
function resolveUrl(base, path){ try { return new URL(path, base).href; } catch(e){ return path; } }
function headOk(url){
  return fetch(url, {method:"HEAD", cache:"no-store"}).then(function(r){ return r.ok; }).catch(function(){ return false; });
}
function resolveCover(siteUrl, candidates, fallback){
  var seen = {}; var ordered = [];
  candidates.forEach(function(c){ if (c && !seen[c]) { seen[c]=1; ordered.push(c); } });
  var i = 0;
  function tryNext(){
    if (i >= ordered.length) { return Promise.resolve(fallback ? resolveUrl(siteUrl, fallback) : ""); }
    var url = resolveUrl(siteUrl, ordered[i]); i++;
    return headOk(url).then(function(ok){ return ok ? url : tryNext(); });
  }
  return tryNext();
}

function init(){
  var cfg = window.HTR_SHARE || {};
  var root = document.getElementById("htr-root");
  var audio = document.getElementById("htr-audio");
  if (!cfg.siteUrl) { root.innerHTML = "<div class=\"htr-error\">Nothing to play here.</div>"; return; }
  var siteUrl = cfg.siteUrl.replace(/\/?$/, "/");

  fetch(siteUrl + "songs.json", {cache:"no-store"}).then(function(r){ return r.json(); }).then(function(songs){
    var tracks;
    if (cfg.type === "song") {
      tracks = songs.filter(function(s){ return s.id === cfg.songId; });
    } else {
      tracks = songs.filter(function(s){ return s.album === cfg.album; });
      tracks.sort(function(a,b){ return (a.trackNumber||a.albumOrder||0) - (b.trackNumber||b.albumOrder||0); });
    }
    if (!tracks.length) { root.innerHTML = "<div class=\"htr-error\">Could not find that release.</div>"; return; }

    var heroCandidates = cfg.type === "album"
      ? tracks.map(function(t){ return t.albumCover; }).concat(tracks.map(function(t){ return t.cover; }))
      : [tracks[0].cover];

    resolveCover(siteUrl, heroCandidates, tracks[0].cover).then(function(heroUrl){
      var titleText = cfg.type === "album" ? cfg.album : tracks[0].title;
      var kicker = cfg.type === "album" ? "ALBUM" : "SONG";
      var trackRows = "";
      if (cfg.type === "album") {
        trackRows = "<div class=\"htr-tracklist\">" + tracks.map(function(t, i){
          return "<div class=\"htr-track\" data-idx=\"" + i + "\">" +
            "<span class=\"htr-tnum\">" + (i+1) + "</span>" +
            "<span class=\"htr-ttitle\">" + esc(t.title) + "</span>" +
            "<svg class=\"htr-tplay\" viewBox=\"0 0 24 24\"><path d=\"M8 5v14l11-7z\"/></svg>" +
            "</div>";
        }).join("") + "</div>";
      }

      root.innerHTML =
        "<div class=\"htr-hero\"><img id=\"htr-hero-img\" src=\"" + heroUrl + "\" alt=\"\"></div>" +
        "<div class=\"htr-meta\">" +
          "<div class=\"htr-kicker\">" + kicker + "</div>" +
          "<h1 id=\"htr-title\">" + esc(titleText) + "</h1>" +
          "<div class=\"htr-artist\">" + esc(cfg.artistName || "") + "</div>" +
        "</div>" +
        "<div class=\"htr-transport\">" +
          "<button id=\"htr-prev\" aria-label=\"Previous\"><svg viewBox=\"0 0 24 24\"><path d=\"M6 6h2v12H6zm3.5 6l8.5 6V6z\"/></svg></button>" +
          "<button id=\"htr-playpause\" class=\"htr-playpause\" aria-label=\"Play\"><svg id=\"htr-pp-icon\" viewBox=\"0 0 24 24\"><path d=\"M8 5v14l11-7z\"/></svg></button>" +
          "<button id=\"htr-next\" aria-label=\"Next\"><svg viewBox=\"0 0 24 24\"><path d=\"M16 6h2v12h-2zm-10 12l8.5-6L6 6z\"/></svg></button>" +
        "</div>" +
        "<div class=\"htr-progress-wrap\">" +
          "<span id=\"htr-elapsed\">0:00</span>" +
          "<input id=\"htr-progress\" class=\"htr-progress-bar\" type=\"range\" min=\"0\" max=\"1000\" value=\"0\">" +
          "<span id=\"htr-duration\">0:00</span>" +
        "</div>" +
        trackRows +
        "<div class=\"htr-footer\">More from <a href=\"https://hellotexasrecords.com/\">Hello Texas Records</a></div>";

      var idx = 0;
      var playBtn = document.getElementById("htr-playpause");
      var ppIcon = document.getElementById("htr-pp-icon");
      var progress = document.getElementById("htr-progress");
      var elapsedEl = document.getElementById("htr-elapsed");
      var durationEl = document.getElementById("htr-duration");
      var heroImg = document.getElementById("htr-hero-img");
      var titleEl = document.getElementById("htr-title");
      var rows = root.querySelectorAll(".htr-track");
      var seeking = false;
      var ICON_PLAY = "<path d=\"M8 5v14l11-7z\"/>";
      var ICON_PAUSE = "<path d=\"M6 5h4v14H6zm8 0h4v14h-4z\"/>";

      function highlightRow(){
        for (var i=0;i<rows.length;i++){ rows[i].classList.toggle("playing", i === idx); }
      }

      function loadTrack(i, autoplay){
        idx = i;
        var t = tracks[idx];
        audio.src = t.audioSrc || t.audio;
        if (cfg.type === "album") {
          resolveCover(siteUrl, [t.cover, t.albumCover], heroUrl).then(function(trackCover){
            heroImg.style.opacity = 0;
            setTimeout(function(){ heroImg.src = trackCover; heroImg.style.opacity = 1; }, 150);
          });
          titleEl.textContent = t.title;
          highlightRow();
        }
        if (autoplay) { audio.play().catch(function(){}); }
      }

      playBtn.addEventListener("click", function(){
        if (audio.paused) {
          if (!audio.src) { loadTrack(0, true); return; }
          audio.play().catch(function(){});
        } else { audio.pause(); }
      });
      document.getElementById("htr-prev").addEventListener("click", function(){ loadTrack((idx - 1 + tracks.length) % tracks.length, true); });
      document.getElementById("htr-next").addEventListener("click", function(){ loadTrack((idx + 1) % tracks.length, true); });
      for (var ri=0; ri<rows.length; ri++){
        (function(row){
          row.addEventListener("click", function(){ loadTrack(parseInt(row.getAttribute("data-idx"), 10), true); });
        })(rows[ri]);
      }

      audio.addEventListener("play", function(){ ppIcon.innerHTML = ICON_PAUSE; playBtn.setAttribute("aria-label", "Pause"); });
      audio.addEventListener("pause", function(){ ppIcon.innerHTML = ICON_PLAY; playBtn.setAttribute("aria-label", "Play"); });
      audio.addEventListener("ended", function(){ if (cfg.type === "album" && idx < tracks.length - 1) { loadTrack(idx + 1, true); } });
      audio.addEventListener("timeupdate", function(){
        if (seeking) return;
        elapsedEl.textContent = fmtTime(audio.currentTime);
        if (audio.duration) { progress.value = (audio.currentTime / audio.duration) * 1000; }
      });
      audio.addEventListener("loadedmetadata", function(){ durationEl.textContent = fmtTime(audio.duration); });
      progress.addEventListener("input", function(){
        seeking = true;
        var pct = progress.value / 1000;
        elapsedEl.textContent = fmtTime(pct * (audio.duration || 0));
      });
      progress.addEventListener("change", function(){
        if (audio.duration) { audio.currentTime = (progress.value / 1000) * audio.duration; }
        seeking = false;
      });

    });
  }).catch(function(){
    root.innerHTML = "<div class=\"htr-error\">Could not load this release. Try again in a bit.</div>";
  });
}

if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }
})();