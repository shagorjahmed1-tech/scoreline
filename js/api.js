/* ScoreLine — single data-adapter layer.
   Every view calls these functions and gets the internal model back,
   regardless of backend:
     - SAMPLE backend (default): bundled js/sample-data.js
     - CRICAPI backend: api.cricapi.com/v1 when config.apiKey is set
   CricAPI mapping was verified against the REAL API on 2026-12-09
   (currentMatches, series, series_points, match_scorecard) and corrected
   where the live shapes differed from the docs — see BUILD-NOTES.

   QUOTA SHIELD (v2): the free key allows 100 hits/day shared by every
   visitor, so EVERY API response goes through a two-tier cache
   (in-memory + localStorage) and is only refetched when stale:
   match lists & scorecards 5 min, series list & points tables 6 h.
   When a refetch fails (quota exhausted, outage) the last cached body
   is served instead and Api.takeStaleFlag() reports it, so the UI can
   say so honestly. The manual Refresh button clears the cache first.
   Per-load hit cost is documented in BUILD-NOTES. */
(function () {
  "use strict";
  var cfg = window.SL_CONFIG || { apiKey: "" };
  var LIVE = !!(cfg.apiKey && cfg.apiKey.trim());

  function sample() { return window.SL_SAMPLE; }

  /* ---------------- response cache ---------------- */
  var LS_PREFIX = "slcache:";
  var memCache = {}, inflight = {};
  var staleServed = false, lastDataMs = 0;

  function lsRead(k) {
    try { var v = localStorage.getItem(LS_PREFIX + k); return v ? JSON.parse(v) : null; }
    catch (e) { return null; }
  }
  function lsWrite(k, ent) {
    try { localStorage.setItem(LS_PREFIX + k, JSON.stringify(ent)); } catch (e) { /* storage full/blocked: memory tier still works */ }
  }
  function lsClear() {
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(LS_PREFIX) === 0) keys.push(k); }
      keys.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* ignore */ }
  }
  function ttlFor(path) {
    if (path.indexOf("/series?") === 0 || path.indexOf("/series_points") === 0) return 6 * 60 * 60 * 1000;
    return 5 * 60 * 1000; /* /currentMatches, /matches, /match_scorecard */
  }
  function noteData(t) { if (t > lastDataMs) lastDataMs = t; }

  function fetchJson(path) {
    var url = cfg.apiBase + path + (path.indexOf("?") >= 0 ? "&" : "?") + "apikey=" + encodeURIComponent(cfg.apiKey);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("API " + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || (j.status !== "success" && !j.data)) throw new Error("API status " + (j && j.status));
      return j;
    });
  }

  /* Cached GET of a full response body. Fresh cache → zero hits.
     Stale cache + failed refetch → stale body served, flag set.
     No cache + failed fetch → rejects (the UI's failure state). */
  function cachedJson(path) {
    var ent = memCache[path] || lsRead(path);
    if (ent && typeof ent.t === "number" && ent.body) memCache[path] = ent; else ent = null;
    if (ent && Date.now() - ent.t < ttlFor(path)) { noteData(ent.t); return Promise.resolve(ent.body); }
    if (inflight[path]) return inflight[path];
    var p = fetchJson(path).then(function (body) {
      var e = { t: Date.now(), body: body };
      memCache[path] = e; lsWrite(path, e); noteData(e.t);
      delete inflight[path];
      return body;
    }).catch(function (err) {
      delete inflight[path];
      if (ent) { staleServed = true; noteData(ent.t); return ent.body; }
      throw err;
    });
    inflight[path] = p;
    return p;
  }

  function apiGet(path) { return cachedJson(path).then(function (j) { return j.data; }); }

  function ciEq(a, b) { return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase(); }

  /* Which team a score[] entry belongs to. Live-verified quirks (2026-12-09):
     labels are inconsistent — sometimes the batting team only, sometimes
     lower-cased ("kuwait Inning 1"), sometimes BOTH teams comma-joined
     ("Kuwait,Jersey Inning 1"), which does not say who batted. Innings are
     chronological, so a comma label takes the first team yet to bat. */
  function inningsTeamIndex(label, teams, assigned, i) {
    var core = String(label || "").replace(/\s+inning\s+\d+.*$/i, "").trim();
    var idx = -1, j;
    if (core.indexOf(",") >= 0) {
      for (j = 0; j < teams.length; j++) if (!assigned[j]) { idx = j; break; }
      if (idx < 0) {
        var last = core.split(",").pop().trim();
        for (j = 0; j < teams.length; j++) if (ciEq(teams[j].name, last)) { idx = j; break; }
      }
    } else if (core) {
      for (j = 0; j < teams.length; j++) if (ciEq(teams[j].name, core)) { idx = j; break; }
      if (idx < 0) {
        var cl = core.toLowerCase();
        for (j = 0; j < teams.length; j++) {
          var nm = teams[j].name.toLowerCase();
          if (cl.indexOf(nm) === 0 || nm.indexOf(cl) === 0) { idx = j; break; }
        }
      }
    }
    if (idx < 0) idx = i;
    if (idx >= teams.length) idx = teams.length - 1;
    return idx;
  }

  function mapMatch(m) {
    var info = {};
    (m.teamInfo || []).forEach(function (t) { info[t.name] = t; });
    var teams;
    if (m.teams && m.teams.length) {
      // teams[] order is the match-name order; teamInfo order can differ.
      // teamInfo also carries the team's flag/logo image (img) when present.
      teams = m.teams.map(function (n) { var t = info[n] || {}; return { name: n, short: t.shortname || n, colour: "#33506E", img: t.img || "", innings: [] }; });
    } else {
      teams = (m.teamInfo || []).map(function (t) { return { name: t.name, short: t.shortname || t.name, colour: "#33506E", img: t.img || "", innings: [] }; });
    }
    var assigned = {};
    (m.score || []).forEach(function (s, i) {
      var idx = inningsTeamIndex(s.inning, teams, assigned, i);
      if (teams[idx]) { teams[idx].innings.push({ runs: s.r || 0, wkts: s.w || 0, overs: String(s.o || "0") }); assigned[idx] = 1; }
    });
    var ended = !!m.matchEnded;
    var hasScore = !!(m.score && m.score.length);
    /* LIVE means play has actually begun (v2 rule, owner-verified on the
       deployed site): a score on the board is the evidence. A toss alone
       ("Singapore opt to bat", no score, teams still "Upcoming") is NOT
       live — CricAPI flags such matches matchStarted=true, and v1 trusted
       first the flag, then the toss; both put a not-started match under
       "Live now". A not-started status text vetoes even a stray score. */
    var notStartedText = /not started|upcoming|yet to begin|starts at/i.test(String(m.status || ""));
    var started = hasScore && !notStartedText;
    return {
      id: m.id, seriesId: m.series_id || "", name: m.name || "", format: (m.matchType || "").toUpperCase(),
      status: ended ? "finished" : (started ? "live" : "upcoming"),
      startISO: m.dateTimeGMT ? m.dateTimeGMT + "Z" : "",
      venue: m.venue || "", toss: m.tossWinner ? (m.tossWinner + " won the toss and chose to " + (m.tossChoice || "")) : "",
      result: ended ? (m.status || "") : "", statusText: m.status || "",
      teams: teams, scorecard: [], commentary: []
    };
  }

  /* ---- major-first ordering (owner's standing rule) ----
     Within Live and Upcoming lists, matches involving a full-member team
     or a major series come first — Bangladesh first among equals.
     Everything else keeps chronological order below; nothing is hidden. */
  var MAJOR_TEAMS = ["Bangladesh", "India", "Pakistan", "Australia", "England", "New Zealand", "South Africa", "Sri Lanka", "West Indies", "Afghanistan", "Zimbabwe", "Ireland"];
  var MAJOR_SERIES_PHRASES = ["world cup", "indian premier league", "bangladesh premier league", "pakistan super league", "big bash", "caribbean premier league", "the hundred", "ashes", "asia cup", "champions trophy"];
  var MAJOR_SERIES_ABBR = /\b(ipl|bpl|psl|bbl|cpl|sa20|ilt20)\b/i;

  function majorRank(m) {
    var names = (m.teams || []).map(function (t) { return String(t.name || "").toLowerCase(); });
    if (names.some(function (n) { return n.indexOf("bangladesh") >= 0; })) return 0;
    if (names.some(function (n) { return MAJOR_TEAMS.some(function (t) { return n.indexOf(t.toLowerCase()) >= 0; }); })) return 1;
    var hay = String(m.name || "").toLowerCase();
    if (MAJOR_SERIES_PHRASES.some(function (k) { return hay.indexOf(k) >= 0; }) || MAJOR_SERIES_ABBR.test(hay)) return 1;
    return 2;
  }
  function byMajorThenTime(a, b) {
    var r = majorRank(a) - majorRank(b);
    if (r) return r;
    return String(a.startISO || "").localeCompare(String(b.startISO || ""));
  }

  /* All currentMatches, pages 1+2 (the API paginates — the live capture
     reported totalRows 69 — and big matches can sit on page 2), mapped
     and deduped by id. Both pages ride the response cache. */
  function getCurrentAll() {
    return cachedJson("/currentMatches?offset=0").then(function (page1) {
      var rows = (page1.data || []).slice();
      var total = page1.info && page1.info.totalRows;
      if (rows.length && (total == null || total > rows.length)) {
        return cachedJson("/currentMatches?offset=" + rows.length).then(function (page2) {
          return rows.concat(page2.data || []);
        }).catch(function () { return rows; });
      }
      return rows;
    }).then(function (rows) {
      var seen = {}, out = [];
      rows.forEach(function (r) { if (r && r.id && !seen[r.id]) { seen[r.id] = 1; out.push(mapMatch(r)); } });
      return out;
    });
  }

  function mapScorecard(data, base) {
    /* Live-verified shape (2026-12-09): an innings object is
       {batting, bowling, catching, extras:{}, totals:{}, inning} — there are
       NO totalscore/totalwkt/totalovr fields and extras/totals come back
       empty. Totals therefore come from data.score[] (same chronological
       order), and extras are derived: total − Σ batting runs, with wides /
       no-balls summed from the bowling figures. Byes vs leg-byes cannot be
       separated from this endpoint, so the breakdown is flagged partial. */
    var raw = data.score || [];
    var out = [];
    (data.scorecard || []).forEach(function (inn, i) {
      var batRuns = (inn.batting || []).reduce(function (a, b) { return a + (b.r || 0); }, 0);
      var wd = (inn.bowling || []).reduce(function (a, b) { return a + (b.wd || 0); }, 0);
      var nb = (inn.bowling || []).reduce(function (a, b) { return a + (b.nb || 0); }, 0);
      var tot = raw[i] || {};
      var runs = tot.r != null ? tot.r : batRuns;
      out.push({
        team: inn.inning || "",
        runs: runs,
        wkts: tot.w != null ? tot.w : (inn.batting || []).filter(function (b) { return !!b.dismissal; }).length,
        overs: String(tot.o != null ? tot.o : "0"),
        batting: (inn.batting || []).map(function (b) {
          return { name: b.batsman && b.batsman.name || "", howOut: b["dismissal-text"] || (b.dismissal ? String(b.dismissal) : ""), r: b.r || 0, b: b.b || 0, fours: b["4s"] || 0, sixes: b["6s"] || 0 };
        }),
        didNotBat: [],
        extras: { total: Math.max(0, runs - batRuns), wides: wd, noBalls: nb, byes: 0, legByes: 0, partial: true },
        fallOfWickets: [],
        bowling: (inn.bowling || []).map(function (bw) {
          return { name: bw.bowler && bw.bowler.name || "", overs: String(bw.o || "0"), maidens: bw.m || 0, runs: bw.r || 0, wkts: bw.w || 0 };
        })
      });
    });
    if (!base.toss && data.tossWinner) {
      // currentMatches carries no toss fields; the scorecard response does.
      var tw = data.tossWinner;
      (base.teams || []).forEach(function (t) { if (ciEq(t.name, tw)) tw = t.name; });
      base.toss = tw + " won the toss and chose to " + (data.tossChoice || "");
    }
    base.scorecard = out;
    return base;
  }

  var Api = {
    isLive: function () { return LIVE; },
    /* Quota-shield reporting for the UI: takeStaleFlag() is true when the
       last load served any stale (cached-after-failed-refetch) data;
       dataTime() is when the freshest served data was actually fetched;
       clearCache() backs the manual Refresh button (a deliberate,
       owner-triggered fresh fetch). */
    takeStaleFlag: function () { var s = staleServed; staleServed = false; return s; },
    dataTime: function () { return lastDataMs || null; },
    clearCache: function () { memCache = {}; inflight = {}; lsClear(); },
    getLiveMatches: function () {
      if (!LIVE) return Promise.resolve(sample().matches.filter(function (m) { return m.status === "live"; }));
      return getCurrentAll().then(function (all) { return all.filter(function (m) { return m.status === "live"; }).sort(byMajorThenTime); });
    },
    getFixtures: function () {
      if (!LIVE) return Promise.resolve(sample().matches.filter(function (m) { return m.status === "upcoming"; }));
      /* Upcoming = not-yet-started matches from currentMatches PLUS the
         dedicated fixtures endpoint (/matches), which carries the big
         future fixtures (e.g. a Bangladesh T20I tomorrow) that never
         appear in currentMatches at all. Deduped by id; the
         currentMatches copy wins (it carries score/toss detail). */
      return Promise.all([
        getCurrentAll(),
        apiGet("/matches?offset=0").then(function (d) { return (d || []).map(mapMatch); }).catch(function () { return []; })
      ]).then(function (res) {
        var seen = {}, out = [];
        res[0].concat(res[1]).forEach(function (m) {
          if (!seen[m.id]) { seen[m.id] = 1; if (m.status === "upcoming") out.push(m); }
        });
        return out.sort(byMajorThenTime);
      });
    },
    getResults: function () {
      if (!LIVE) return Promise.resolve(sample().matches.filter(function (m) { return m.status === "finished"; }));
      return getCurrentAll().then(function (all) { return all.filter(function (m) { return m.status === "finished"; }); });
    },
    getAllMatches: function () {
      if (!LIVE) return Promise.resolve(sample().matches.slice());
      return Promise.all([getCurrentAll(), Api.getFixtures()]).then(function (res) {
        var live = res[0].filter(function (m) { return m.status === "live"; }).sort(byMajorThenTime);
        var fin = res[0].filter(function (m) { return m.status === "finished"; });
        return live.concat(res[1], fin);
      });
    },
    getSeries: function () {
      if (!LIVE) return Promise.resolve(sample().series.slice());
      return apiGet("/series?offset=0").then(function (d) {
        return (d || []).map(function (s) { return { id: s.id, name: s.name, short: s.name, format: "", status: "", region: "" }; });
      });
    },
    getPointsTable: function (seriesId) {
      if (!LIVE) return Promise.resolve((sample().points[seriesId] || []).slice());
      return apiGet("/series_points?id=" + encodeURIComponent(seriesId)).then(function (d) {
        /* Live-verified (2026-12-09): rows carry teamname/shortname/matches/
           wins/loss/ties/nr but NO points and NO nrr. Points are computed
           (2 per win, 1 per tie / no-result — the standard this site's sample
           tables already use), nrr stays null (view renders "–"), and rows
           are sorted here because the API does not return them in order. */
        return (d || []).map(function (r) {
          var w = r.wins || 0, t = r.ties || 0, nr = r.nr || 0;
          return { team: r.teamname || r.team || "", short: r.shortname || "", p: r.matches || 0, w: w, l: r.loss || 0, t: t, nr: nr, pts: r.points != null ? r.points : 2 * w + t + nr, nrr: (r.nrr != null && r.nrr !== "") ? Number(r.nrr) : null };
        }).sort(function (a, b) { return (b.pts - a.pts) || (b.w - a.w) || String(a.team).localeCompare(String(b.team)); });
      }).catch(function () { return []; });
    },
    getMatchDetail: function (id) {
      if (!LIVE) {
        var m = sample().matches.filter(function (x) { return x.id === id; })[0];
        return Promise.resolve(m || null);
      }
      return Api.getAllMatches().then(function (all) {
        var base = all.filter(function (x) { return x.id === id; })[0];
        if (!base) return null;
        return apiGet("/match_scorecard?id=" + encodeURIComponent(id)).then(function (d) { return mapScorecard(d || {}, base); }).catch(function () { return base; });
      });
    },
    getNews: function () {
      if (!cfg.newsFeedUrl) return Promise.resolve({ items: LIVE ? [] : sample().news, placeholder: !LIVE });
      return fetch(cfg.newsFeedUrl).then(function (r) { return r.text(); }).then(function (xml) {
        var doc = new DOMParser().parseFromString(xml, "text/xml");
        var nodes = doc.querySelectorAll("item, entry"), items = [];
        nodes.forEach(function (n, i) {
          if (i >= 12) return;
          var linkEl = n.querySelector("link");
          items.push({
            title: (n.querySelector("title") || {}).textContent || "",
            source: "RSS",
            when: (n.querySelector("pubDate, published, updated") || {}).textContent || "",
            text: "",
            url: linkEl ? (linkEl.getAttribute("href") || linkEl.textContent || "") : ""
          });
        });
        return { items: items, placeholder: false };
      }).catch(function () { return { items: [], placeholder: true }; });
    }
  };

  window.SL_API = Api;
})();
