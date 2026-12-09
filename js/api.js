/* ScoreLine — single data-adapter layer.
   Every view calls these functions and gets the internal model back,
   regardless of backend:
     - SAMPLE backend (default): bundled js/sample-data.js
     - CRICAPI backend: api.cricapi.com/v1 when config.apiKey is set
   CricAPI mapping was verified against the REAL API on 2026-12-09
   (currentMatches, series, series_points, match_scorecard) and corrected
   where the live shapes differed from the docs — see BUILD-NOTES. */
(function () {
  "use strict";
  var cfg = window.SL_CONFIG || { apiKey: "" };
  var LIVE = !!(cfg.apiKey && cfg.apiKey.trim());
  var cache = {};

  function sample() { return window.SL_SAMPLE; }

  function apiGet(path) {
    var url = cfg.apiBase + path + (path.indexOf("?") >= 0 ? "&" : "?") + "apikey=" + encodeURIComponent(cfg.apiKey);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("API " + r.status);
      return r.json();
    }).then(function (j) {
      if (j && j.status !== "success" && !j.data) throw new Error("API status " + (j && j.status));
      return j.data;
    });
  }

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
      teams = m.teams.map(function (n) { var t = info[n] || {}; return { name: n, short: t.shortname || n, colour: "#33506E", innings: [] }; });
    } else {
      teams = (m.teamInfo || []).map(function (t) { return { name: t.name, short: t.shortname || t.name, colour: "#33506E", innings: [] }; });
    }
    var assigned = {};
    (m.score || []).forEach(function (s, i) {
      var idx = inningsTeamIndex(s.inning, teams, assigned, i);
      if (teams[idx]) { teams[idx].innings.push({ runs: s.r || 0, wkts: s.w || 0, overs: String(s.o || "0") }); assigned[idx] = 1; }
    });
    var started = !!m.matchStarted, ended = !!m.matchEnded;
    var hasScore = !!(m.score && m.score.length);
    if (started && !ended) {
      /* Live-observed quirk (2026-12-09, deployed site): CricAPI can flag a
         match matchStarted=true before play has begun — its own status text
         then still says "Match not started" / "Upcoming", or the start time
         is still ahead with neither a toss nor a score. Such a match is a
         fixture, not live. It counts as started only once there is play
         evidence: a score, a toss, a status that describes play, or a
         start time that has actually arrived. */
      var stText = String(m.status || "");
      var notStartedText = /not started|upcoming|yet to begin|starts at/i.test(stText);
      var tossDone = /opt to (bat|bowl)|won the toss/i.test(stText) || !!m.tossWinner;
      var startMs = m.dateTimeGMT ? Date.parse(m.dateTimeGMT + "Z") : NaN;
      var startAhead = !isNaN(startMs) && startMs > Date.now();
      if (notStartedText || (startAhead && !hasScore && !tossDone)) started = false;
    }
    return {
      id: m.id, seriesId: m.series_id || "", format: (m.matchType || "").toUpperCase(),
      status: ended ? "finished" : (started ? "live" : "upcoming"),
      startISO: m.dateTimeGMT ? m.dateTimeGMT + "Z" : "",
      venue: m.venue || "", toss: m.tossWinner ? (m.tossWinner + " won the toss and chose to " + (m.tossChoice || "")) : "",
      result: ended ? (m.status || "") : "", statusText: m.status || "",
      teams: teams, scorecard: [], commentary: []
    };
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
    getLiveMatches: function () {
      if (!LIVE) return Promise.resolve(sample().matches.filter(function (m) { return m.status === "live"; }));
      return apiGet("/currentMatches?offset=0").then(function (d) { return (d || []).map(mapMatch).filter(function (m) { return m.status === "live"; }); });
    },
    getFixtures: function () {
      if (!LIVE) return Promise.resolve(sample().matches.filter(function (m) { return m.status === "upcoming"; }));
      return apiGet("/matches?offset=0").then(function (d) { return (d || []).map(mapMatch).filter(function (m) { return m.status === "upcoming"; }); });
    },
    getResults: function () {
      if (!LIVE) return Promise.resolve(sample().matches.filter(function (m) { return m.status === "finished"; }));
      return apiGet("/currentMatches?offset=0").then(function (d) { return (d || []).map(mapMatch).filter(function (m) { return m.status === "finished"; }); });
    },
    getAllMatches: function () {
      if (!LIVE) return Promise.resolve(sample().matches.slice());
      return Promise.all([Api.getLiveMatches(), Api.getFixtures(), Api.getResults()]).then(function (parts) {
        var seen = {}, out = [];
        parts.forEach(function (list) { list.forEach(function (m) { if (!seen[m.id]) { seen[m.id] = 1; out.push(m); } }); });
        return out;
      });
    },
    getSeries: function () {
      if (!LIVE) return Promise.resolve(sample().series.slice());
      if (cache.series) return Promise.resolve(cache.series);
      return apiGet("/series?offset=0").then(function (d) {
        cache.series = (d || []).map(function (s) { return { id: s.id, name: s.name, short: s.name, format: "", status: "", region: "" }; });
        return cache.series;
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
