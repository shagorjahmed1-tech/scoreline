/* ScoreLine — app: hash routing, rendering, favourites, language, refresh. */
(function () {
  "use strict";
  var Api = window.SL_API, I = window.SL_I18N;
  function storeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked: session-only */ } }
  var lang = storeGet("scoreline.lang") || "en";
  var favs = JSON.parse(storeGet("scoreline.favs") || '{"matches":[],"teams":[]}');
  var DATA = { matches: [], series: [], pointsCache: {}, news: null };
  var lastChecked = null;

  function t(k) { return (I[lang] && I[lang][k]) || I.en[k] || k; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s, el) { return (el || document).querySelector(s); }
  function isFavMatch(id) { return favs.matches.indexOf(id) >= 0; }
  function isFavTeam(n) { return favs.teams.indexOf(n) >= 0; }
  function saveFavs() { storeSet("scoreline.favs", JSON.stringify(favs)); }
  function toggleFavMatch(id) { var i = favs.matches.indexOf(id); i >= 0 ? favs.matches.splice(i, 1) : favs.matches.push(id); saveFavs(); render(); }
  function toggleFavTeam(n) { var i = favs.teams.indexOf(n); i >= 0 ? favs.teams.splice(i, 1) : favs.teams.push(n); saveFavs(); render(); }
  function sr(r, b) { return b ? (r / b * 100).toFixed(2) : "0.00"; }
  function econ(r, overs) {
    var p = String(overs).split("."), balls = (+p[0]) * 6 + (+(p[1] || 0));
    return balls ? (r / (balls / 6)).toFixed(2) : "0.00";
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric" }) +
      " · " + d.toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-GB", { hour: "2-digit", minute: "2-digit" });
  }
  function seriesName(id) { var s = DATA.series.filter(function (x) { return x.id === id; })[0]; return s ? s.name : ""; }
  function mono(team) {
    var chip = '<span class="mono" style="--tc:' + esc(team.colour || "#33506E") + '">' + esc(team.short.slice(0, 3).toUpperCase()) + "</span>";
    if (!team.img) return chip;
    /* Team flag/logo from the API's teamInfo.img, sized exactly like the
       letter chip. If the image is missing or fails to load, the wrapper
       flips (.noimg) and the letter chip underneath shows instead. */
    return '<span class="flagwrap"><img class="flag" src="' + esc(team.img) + '" alt="" loading="lazy" onerror="this.parentNode.classList.add(\'noimg\')">' +
      '<span class="mono flagfb" style="--tc:' + esc(team.colour || "#33506E") + '">' + esc(team.short.slice(0, 3).toUpperCase()) + "</span></span>";
  }

  function matchCard(m, hero) {
    var rows = m.teams.map(function (tm) {
      var inn = tm.innings.map(function (i) { return i.runs + (i.wkts < 10 ? "/" + i.wkts : "") + " <small>(" + i.overs + " ov)</small>"; }).join(" &nbsp;·&nbsp; ");
      return '<div class="trow">' + mono(tm) + '<span class="tname">' + esc(tm.name) +
        ' <button class="star team-star" data-team="' + esc(tm.name) + '" title="' + esc(t("fav_team")) + '">' + (isFavTeam(tm.name) ? "★" : "☆") + '</button></span>' +
        '<span class="tscore">' + (inn || '<small>' + esc(t("upcoming")) + "</small>") + "</span></div>";
    }).join("");
    var badge = m.status === "live" ? '<span class="live-badge"><i></i>' + esc(t("live")) + "</span>"
      : m.status === "finished" ? '<span class="fin-badge">' + esc(t("finished")) + "</span>"
      : '<span class="up-badge">' + esc(fmtDate(m.startISO)) + "</span>";
    return '<article class="card' + (hero ? " hero" : "") + '" data-open="' + esc(m.id) + '">' +
      '<header><span class="series-name">' + esc(seriesName(m.seriesId)) + '</span>' + badge +
      '<button class="star match-star" data-match="' + esc(m.id) + '" title="' + esc(t("fav_add")) + '">' + (isFavMatch(m.id) ? "★" : "☆") + "</button></header>" +
      rows +
      (m.statusText ? '<p class="status-text">' + esc(m.statusText) + "</p>" : "") +
      (m.venue ? '<p class="venue">' + esc(m.venue) + "</p>" : "") + "</article>";
  }

  function groupBySeries(list) {
    /* A match's series may be missing from the fetched /series page (the
       endpoint is paginated — 1,216 rows — so a name lookup can fail).
       Unresolved matches share ONE neutral group; a raw series id (UUID)
       must never be rendered as a heading. */
    var order = [], map = {};
    list.forEach(function (m) {
      var key = seriesName(m.seriesId) ? m.seriesId : "";
      if (!map[key]) { map[key] = []; order.push(key); }
      map[key].push(m);
    });
    return order.map(function (key) {
      var heading = key ? seriesName(key) : t("other_matches");
      return '<section class="group"><h3>' + esc(heading) + "</h3>" + map[key].map(function (m) { return matchCard(m, false); }).join("") + "</section>";
    }).join("");
  }

  function banner() {
    if (Api.isLive()) {
      var s = lastChecked ? '<div class="live-strip">' + esc(t("last_checked")) + ": " + esc(lastChecked) + " · " + esc(t("auto_refresh")) + "</div>" : "";
      /* Honest stale state: the API could not be reached (quota/outage)
         and the scores on screen are the last cached ones. */
      if (DATA.stale) s += '<div class="stale-strip">⚠ ' + esc(t("stale_note")) + "</div>";
      return s;
    }
    return '<div class="sample-banner">⚠ ' + esc(t("sample_notice")) + "</div>";
  }

  function viewHome() {
    var live = DATA.matches.filter(function (m) { return m.status === "live"; });
    var recent = DATA.matches.filter(function (m) { return m.status !== "live"; }).slice(0, 4);
    var favLive = live.filter(function (m) { return isFavMatch(m.id) || m.teams.some(function (tm) { return isFavTeam(tm.name); }); });
    var html = banner() + '<h2 class="sec-title"><span class="pulse"></span>' + esc(t("live_now")) + "</h2>";
    html += live.length ? live.map(function (m, i) { return matchCard(m, i === 0); }).join("") : '<p class="empty">' + esc(t("no_live")) + "</p>";
    if (favLive.length && favLive.length < live.length) html += '<p class="hint">★ ' + favLive.length + " " + esc(t("favourites")) + "</p>";
    html += '<h2 class="sec-title">' + esc(t("today")) + "</h2>" + (recent.length ? groupBySeries(recent) : '<p class="empty">' + esc(t("no_matches")) + "</p>");
    html += '<p class="cta-row"><a class="btn" href="#/points">' + esc(t("view_table")) + "</a> <a class=\"btn ghost\" href=\"#/results\">" + esc(t("latest_results")) + "</a></p>";
    return html;
  }

  function viewList(kind) {
    var list = DATA.matches.filter(function (m) { return m.status === kind; });
    var title = kind === "upcoming" ? t("fixtures") : t("results");
    return banner() + '<h2 class="sec-title">' + esc(title) + "</h2>" +
      (list.length ? groupBySeries(list) : '<p class="empty">' + esc(t("no_matches")) + "</p>");
  }

  function viewSeries() {
    return banner() + '<h2 class="sec-title">' + esc(t("series")) + "</h2>" + DATA.series.map(function (s) {
      var count = DATA.matches.filter(function (m) { return m.seriesId === s.id; }).length;
      return '<article class="card series-card" data-series="' + esc(s.id) + '"><div><strong>' + esc(s.name) + '</strong><p class="venue">' +
        esc(s.format || "") + (s.region ? " · " + esc(s.region) : "") + " · " + count + " matches</p></div><span class=\"chev\">›</span></article>";
    }).join("");
  }

  function viewSeriesDetail(sid) {
    var s = DATA.series.filter(function (x) { return x.id === sid; })[0];
    var list = DATA.matches.filter(function (m) { return m.seriesId === sid; });
    var html = banner() + '<p><a href="#/series">‹ ' + esc(t("series")) + "</a></p><h2 class=\"sec-title\">" + esc(s ? s.name : t("other_matches")) + "</h2>";
    html += list.length ? list.map(function (m) { return matchCard(m, false); }).join("") : '<p class="empty">' + esc(t("no_matches")) + "</p>";
    if (DATA.pointsCache[sid] && DATA.pointsCache[sid].length) html += pointsTableHtml(sid);
    return html;
  }

  function pointsTableHtml(sid) {
    var rows = DATA.pointsCache[sid] || [];
    if (!rows.length) return "";
    var body = rows.map(function (r, i) {
      return "<tr" + (i === 3 ? ' class="cut"' : "") + "><td>" + (i + 1) + '</td><td class="tl"><strong>' + esc(r.team) + "</strong></td><td>" +
        r.p + "</td><td>" + r.w + "</td><td>" + r.l + "</td><td><strong>" + r.pts + "</strong></td><td>" + (r.nrr == null ? "–" : (r.nrr > 0 ? "+" : "") + Number(r.nrr).toFixed(3)) + "</td></tr>";
    }).join("");
    return '<div class="table-wrap"><table class="pts"><thead><tr><th>#</th><th class="tl">' + esc(t("team")) + "</th><th>" + esc(t("p")) + "</th><th>" + esc(t("w")) + "</th><th>" + esc(t("l")) + "</th><th>" + esc(t("pts")) + "</th><th>" + esc(t("nrr")) + "</th></tr></thead><tbody>" + body + '</tbody></table></div><p class="hint">' + esc(t("pts_note")) + "</p>";
  }

  function viewPoints(param) {
    var withTables = DATA.series.filter(function (s) { return DATA.pointsCache[s.id] && DATA.pointsCache[s.id].length; });
    var sid = param && DATA.pointsCache[param] ? param : (withTables[0] && withTables[0].id);
    var chips = withTables.map(function (s) { return '<a class="chip' + (s.id === sid ? " on" : "") + '" href="#/points/' + esc(s.id) + '">' + esc(s.short || s.name) + "</a>"; }).join("");
    return banner() + '<h2 class="sec-title">' + esc(t("points")) + '</h2><div class="chips">' + chips + "</div>" +
      (sid ? pointsTableHtml(sid) : '<p class="empty">' + esc(t("no_matches")) + "</p>");
  }

  function scorecardHtml(m) {
    if (!m.scorecard || !m.scorecard.length) return '<p class="empty">' + esc(t("no_matches")) + "</p>";
    return m.scorecard.map(function (inn) {
      var batRows = inn.batting.map(function (b) {
        return "<tr><td class=\"tl\"><strong>" + esc(b.name) + "</strong><br><small>" + esc(b.howOut) + "</small></td><td>" + b.r + "</td><td>" + b.b + "</td><td>" + b.fours + "</td><td>" + b.sixes + "</td><td>" + sr(b.r, b.b) + "</td></tr>";
      }).join("");
      var bowlRows = inn.bowling.map(function (bw) {
        return "<tr><td class=\"tl\"><strong>" + esc(bw.name) + "</strong></td><td>" + bw.overs + "</td><td>" + bw.maidens + "</td><td>" + bw.runs + "</td><td>" + bw.wkts + "</td><td>" + econ(bw.runs, bw.overs) + "</td></tr>";
      }).join("");
      var ex = inn.extras || { total: 0 };
      var exText = ex.partial
        ? ex.total + " (wd " + (ex.wides || 0) + ", nb " + (ex.noBalls || 0) + ", other " + Math.max(0, ex.total - (ex.wides || 0) - (ex.noBalls || 0)) + ")"
        : ex.total + " (wd " + (ex.wides || 0) + ", nb " + (ex.noBalls || 0) + ", b " + (ex.byes || 0) + ", lb " + (ex.legByes || 0) + ")";
      return '<section class="innings"><h3>' + esc(inn.team) + " — " + inn.runs + "/" + inn.wkts + " (" + inn.overs + ' ov)</h3>' +
        '<div class="table-wrap"><table><thead><tr><th class="tl">' + esc(t("batter")) + "</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>" + batRows +
        '<tr class="exrow"><td class="tl">' + esc(t("extras")) + '</td><td colspan="5">' + esc(exText) + "</td></tr>" +
        '<tr class="totrow"><td class="tl">' + esc(t("total")) + "</td><td colspan=\"5\">" + inn.runs + "/" + inn.wkts + " (" + inn.overs + " ov)</td></tr></tbody></table></div>" +
        (inn.didNotBat && inn.didNotBat.length ? '<p class="hint">' + esc(t("did_not_bat")) + ": " + inn.didNotBat.map(esc).join(", ") + "</p>" : "") +
        (inn.fallOfWickets && inn.fallOfWickets.length ? '<p class="hint"><strong>' + esc(t("fall")) + ":</strong> " + inn.fallOfWickets.map(esc).join(" · ") + "</p>" : "") +
        '<div class="table-wrap"><table><thead><tr><th class="tl">' + esc(t("bowler")) + "</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead><tbody>" + bowlRows + "</tbody></table></div></section>";
    }).join("");
  }

  function viewMatch(id, tab) {
    var m = DATA.matches.filter(function (x) { return x.id === id; })[0];
    if (!m) return '<p class="empty">' + esc(t("no_matches")) + "</p>";
    tab = tab || "scorecard";
    var head = m.teams.map(function (tm) {
      var inn = tm.innings.map(function (i) { return i.runs + (i.wkts < 10 ? "/" + i.wkts : "") + " (" + i.overs + " ov)"; }).join(" · ");
      return '<div class="trow big">' + mono(tm) + '<span class="tname">' + esc(tm.name) + '</span><span class="tscore">' + (inn || esc(t("upcoming"))) + "</span></div>";
    }).join("");
    var tabs = ["scorecard", "commentary", "info"].map(function (tb) {
      return '<a class="tab' + (tab === tb ? " on" : "") + '" href="#/match/' + esc(id) + "/" + tb + '">' + esc(t(tb)) + "</a>";
    }).join("");
    var body = "";
    if (tab === "scorecard") body = scorecardHtml(m);
    else if (tab === "commentary") {
      body = m.commentary && m.commentary.length
        ? (Api.isLive() ? "" : '<p class="hint">' + esc(t("comm_sample")) + "</p>") + m.commentary.map(function (c) { return '<div class="comm"><span class="ov">' + esc(c.over) + "</span><p>" + esc(c.text) + "</p></div>"; }).join("")
        : '<p class="empty">' + esc(t("comm_none")) + "</p>";
    } else {
      body = '<dl class="info-list">' +
        "<dt>" + esc(t("series")) + "</dt><dd>" + esc(seriesName(m.seriesId)) + "</dd>" +
        "<dt>" + esc(t("format")) + "</dt><dd>" + esc(m.format || "") + "</dd>" +
        "<dt>" + esc(t("venue")) + "</dt><dd>" + esc(m.venue || "—") + "</dd>" +
        "<dt>" + esc(t("date")) + "</dt><dd>" + esc(fmtDate(m.startISO)) + "</dd>" +
        (m.toss ? "<dt>" + esc(t("toss")) + "</dt><dd>" + esc(m.toss) + "</dd>" : "") +
        (m.result ? "<dt>" + esc(t("result")) + "</dt><dd>" + esc(m.result) + "</dd>" : "") + "</dl>";
    }
    return banner() + '<p><a href="#/">‹ ' + esc(t("back")) + '</a></p><article class="card hero">' +
      "<header><span class=\"series-name\">" + esc(seriesName(m.seriesId)) + "</span>" +
      (m.status === "live" ? '<span class="live-badge"><i></i>' + esc(t("live")) + "</span>" : "") +
      '<button class="star match-star" data-match="' + esc(m.id) + '">' + (isFavMatch(m.id) ? "★" : "☆") + "</button></header>" +
      head + (m.statusText ? '<p class="status-text">' + esc(m.statusText) + "</p>" : "") + "</article>" +
      '<nav class="tabs">' + tabs + "</nav>" + body;
  }

  function viewNews() {
    var n = DATA.news;
    var html = banner() + '<h2 class="sec-title">' + esc(t("news")) + "</h2>";
    if (!n) return html + '<p class="empty">…</p>';
    if (n.placeholder) html += '<div class="sample-banner subtle">' + esc(t("news_placeholder")) + "</div>";
    html += (n.items || []).map(function (a) {
      return '<article class="card news-card"><h4>' + (a.url ? '<a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + esc(a.title) + "</a>" : esc(a.title)) + "</h4>" +
        (a.text ? "<p>" + esc(a.text) + "</p>" : "") +
        '<p class="venue">' + esc(a.source || "") + (a.when ? " · " + esc(a.when) : "") + "</p></article>";
    }).join("");
    return html;
  }

  function viewFavs() {
    var ms = DATA.matches.filter(function (m) { return isFavMatch(m.id) || m.teams.some(function (tm) { return isFavTeam(tm.name); }); });
    return banner() + '<h2 class="sec-title">★ ' + esc(t("your_favourites")) + "</h2>" +
      (ms.length ? ms.map(function (m) { return matchCard(m, false); }).join("") : '<p class="empty">' + esc(t("no_favs")) + "</p>");
  }

  function viewSearch(q) {
    q = (q || "").toLowerCase();
    var ms = DATA.matches.filter(function (m) {
      return m.teams.some(function (tm) { return tm.name.toLowerCase().indexOf(q) >= 0; }) ||
        seriesName(m.seriesId).toLowerCase().indexOf(q) >= 0 || (m.venue || "").toLowerCase().indexOf(q) >= 0;
    });
    return banner() + '<h2 class="sec-title">' + esc(t("fixtures")) + " / " + esc(t("results")) + "</h2>" +
      (q && ms.length ? ms.map(function (m) { return matchCard(m, false); }).join("") : '<p class="empty">' + esc(t("no_matches")) + "</p>");
  }

  var lastHash = null;
  function render() {
    var hash = location.hash || "#/";
    var hashChanged = hash !== lastHash; lastHash = hash;
    var parts = hash.replace(/^#\//, "").split("/");
    var route = parts[0] || "";
    var main = $("#view");
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      a.classList.toggle("on", a.getAttribute("data-nav") === route || (route === "" && a.getAttribute("data-nav") === ""));
    });
    if (route === "" ) main.innerHTML = viewHome();
    else if (route === "fixtures") main.innerHTML = viewList("upcoming");
    else if (route === "results") main.innerHTML = viewList("finished");
    else if (route === "series" && parts[1]) main.innerHTML = viewSeriesDetail(parts[1]);
    else if (route === "series") main.innerHTML = viewSeries();
    else if (route === "points") main.innerHTML = viewPoints(parts[1]);
    else if (route === "match") main.innerHTML = viewMatch(parts[1], parts[2]);
    else if (route === "news") main.innerHTML = viewNews();
    else if (route === "favourites") main.innerHTML = viewFavs();
    else if (route === "search") main.innerHTML = viewSearch(decodeURIComponent(parts.slice(1).join("/") || ""));
    else main.innerHTML = viewHome();
    if (hashChanged) window.scrollTo(0, 0);
  }

  function bindChrome() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    var sp = $("#searchInput"); if (sp) sp.placeholder = t("search_ph");
    var lb = $("#langBtn"); if (lb) lb.textContent = t("language");
  }

  document.addEventListener("click", function (e) {
    var star = e.target.closest(".star");
    if (star) {
      e.preventDefault(); e.stopPropagation();
      if (star.hasAttribute("data-match")) toggleFavMatch(star.getAttribute("data-match"));
      else if (star.hasAttribute("data-team")) toggleFavTeam(star.getAttribute("data-team"));
      return;
    }
    var sc = e.target.closest("[data-series]");
    if (sc && !e.target.closest("a")) { location.hash = "#/series/" + sc.getAttribute("data-series"); return; }
    var card = e.target.closest("[data-open]");
    if (card) location.hash = "#/match/" + card.getAttribute("data-open");
  });

  $("#langBtn").addEventListener("click", function () {
    lang = lang === "en" ? "bn" : "en";
    storeSet("scoreline.lang", lang);
    bindChrome(); render();
  });
  $("#searchInput").addEventListener("input", function (e) {
    var v = e.target.value.trim();
    location.hash = v ? "#/search/" + encodeURIComponent(v) : "#/";
  });
  $("#refreshBtn").addEventListener("click", function () { if (Api.clearCache) Api.clearCache(); load(true); });
  window.addEventListener("hashchange", render);

  function load(manual) {
    return Promise.all([Api.getAllMatches(), Api.getSeries()]).then(function (res) {
      DATA.matches = res[0]; DATA.series = res[1];
      /* "Last checked" is when the underlying data was actually fetched
         from the API — with the quota-shield cache that can be a few
         minutes ago, and the label says so rather than pretending now. */
      var dt = (Api.dataTime && Api.dataTime()) || Date.now();
      lastChecked = new Date(dt).toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      var sids = {};
      DATA.matches.forEach(function (m) { sids[m.seriesId] = 1; });
      return Promise.all(Object.keys(sids).map(function (sid) {
        return Api.getPointsTable(sid).then(function (rows) { DATA.pointsCache[sid] = rows; }).catch(function () { DATA.pointsCache[sid] = []; });
      }));
    }).then(function () {
      if (!DATA.news) return Api.getNews().then(function (n) { DATA.news = n; });
    }).then(function () {
      DATA.stale = Api.takeStaleFlag ? Api.takeStaleFlag() : false;
      render(); if (manual) bindChrome();
    })
      .catch(function (err) { $("#view").innerHTML = '<p class="empty">' + esc(String(err && err.message || err)) + "</p>"; });
  }

  bindChrome();
  load(false);
  if (Api.isLive()) setInterval(function () { load(false); }, (window.SL_CONFIG.refreshSeconds || 60) * 1000);
})();
