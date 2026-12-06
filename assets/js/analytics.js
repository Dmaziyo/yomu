/**
 * 可选的页面统计适配层。
 *
 * 默认 provider = "none"：不加载任何脚本，不发任何第三方请求。
 * 需要时把 window.YOMU_SITE.analytics.provider 改成 "umami" / "ga4" / "plausible"
 * 并填上对应 id，页面其余代码不用动。
 *
 * 对外只暴露一个函数：window.yomuTrack(name, props)。
 */
(function () {
  "use strict";

  var conf = (window.YOMU_SITE && window.YOMU_SITE.analytics) || {};
  var provider = conf.provider || "none";
  var queue = [];
  var providerReady = false;

  function flush() {
    if (!providerReady) return;
    while (queue.length) {
      var item = queue.shift();
      send(item[0], item[1]);
    }
  }

  function send(name, props) {
    try {
      if (provider === "umami" && window.umami && window.umami.track) {
        window.umami.track(name, props);
      } else if (provider === "ga4" && typeof window.gtag === "function") {
        window.gtag("event", name, props || {});
      } else if (provider === "plausible" && typeof window.plausible === "function") {
        window.plausible(name, props ? { props: props } : undefined);
      }
    } catch (err) {
      /* 统计失败不能影响页面 */
    }
  }

  function track(name, props) {
    if (provider === "none" || !name) return;
    if (!providerReady) {
      queue.push([name, props]);
      return;
    }
    send(name, props);
  }

  function injectScript(src, attrs, onload) {
    var el = document.createElement("script");
    el.src = src;
    el.defer = true;
    el.onload = onload;
    Object.keys(attrs || {}).forEach(function (key) {
      el.setAttribute(key, attrs[key]);
    });
    document.head.appendChild(el);
  }

  function boot() {
    if (provider === "umami" && conf.umami && conf.umami.websiteId) {
      injectScript(conf.umami.src || "https://cloud.umami.is/script.js", {
        "data-website-id": conf.umami.websiteId,
        "data-auto-track": "true",
      }, function () {
        providerReady = true;
        flush();
      });
    } else if (provider === "ga4" && conf.ga4 && conf.ga4.measurementId) {
      var id = conf.ga4.measurementId;
      var gtagScript = document.createElement("script");
      gtagScript.async = true;
      gtagScript.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
      document.head.appendChild(gtagScript);

      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", id, { anonymize_ip: true });
      providerReady = true;
      flush();
    } else if (provider === "plausible" && conf.plausible && conf.plausible.domain) {
      injectScript("https://plausible.io/js/script.js", {
        "data-domain": conf.plausible.domain,
      }, function () {
        providerReady = true;
        flush();
      });
    } else {
      provider = "none";
    }
  }

  window.yomuTrack = track;
  boot();
})();
