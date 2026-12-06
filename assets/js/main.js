(function () {
  "use strict";

  var track = window.yomuTrack || function () {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------------------------------------------------------- video */
  var video = document.querySelector(".demo-video");
  var videoToggle = document.querySelector("[data-video-toggle]");

  function syncVideoButton() {
    if (!video || !videoToggle) return;
    var playing = !video.paused && !video.ended;
    var use = videoToggle.querySelector("use");
    if (use) use.setAttribute("href", playing ? "#i-pause" : "#i-play");
    videoToggle.setAttribute("aria-label", playing ? "暂停演示" : "播放演示");
  }

  if (video) {
    if (reduceMotion.matches) {
      video.autoplay = false;
      video.pause();
    }

    video.addEventListener("play", syncVideoButton);
    video.addEventListener("pause", syncVideoButton);
    video.addEventListener("playing", syncVideoButton);

    if (videoToggle) {
      videoToggle.addEventListener("click", function () {
        if (video.paused) {
          video.play().catch(function () {});
          track("demo_play");
        } else {
          video.pause();
          track("demo_pause");
        }
      });
    }

    // 滚出视口就暂停，别让手机一直解码。
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              if (!reduceMotion.matches && video.paused) {
                video.play().catch(function () {});
              }
            } else if (!video.paused) {
              video.pause();
            }
          });
        },
        { threshold: 0.15 }
      ).observe(video);
    }

    syncVideoButton();
  }

  /* ---------------------------------------------------------------- sheet */
  var sheet = document.getElementById("install");

  if (sheet) {
    document.querySelectorAll("[data-open-install]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (typeof sheet.showModal === "function") sheet.showModal();
        else sheet.setAttribute("open", "");
        track("install_sheet_open");
      });
    });

    var closeBtn = sheet.querySelector("[data-close-install]");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        sheet.close();
      });
    }

    // 点遮罩关闭：只有点在对话框矩形之外才关，点内边距不关。
    sheet.addEventListener("click", function (event) {
      if (event.target !== sheet) return;
      var rect = sheet.getBoundingClientRect();
      var inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      if (!inside) sheet.close();
    });
  }

  /* --------------------------------------------------------------- events */
  document.addEventListener("click", function (event) {
    var target = event.target.closest ? event.target.closest("[data-track]") : null;
    if (!target) return;
    track(target.getAttribute("data-track"), { path: window.location.pathname });
  });
})();
