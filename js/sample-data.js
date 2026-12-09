/* ScoreLine — bundled SAMPLE data (clearly labelled in the UI).
   Realistic model data so every section renders end-to-end before a live
   API key is added. All innings totals below equal batting runs + extras;
   bowling runs equal total − byes − leg-byes. Verified by tools/check.js. */
(function () {
  "use strict";

  var SERIES = [
    { id: "ban-ind-t20", name: "India tour of Bangladesh, T20I Series", short: "BAN v IND T20Is", format: "T20I", status: "live", region: "International" },
    { id: "nzl-pak-odi", name: "Pakistan tour of New Zealand, ODI Series", short: "NZ v PAK ODIs", format: "ODI", status: "finished", region: "International" },
    { id: "ashes-2025", name: "The Ashes 2025-26", short: "The Ashes", format: "Test", status: "upcoming", region: "International" },
    { id: "ipl-2026", name: "Indian Premier League 2026", short: "IPL 2026", format: "T20", status: "upcoming", region: "League" },
    { id: "bpl-2026", name: "Bangladesh Premier League 2026", short: "BPL 2026", format: "T20", status: "live", region: "League" },
    { id: "psl-2026", name: "Pakistan Super League 2026", short: "PSL 2026", format: "T20", status: "finished", region: "League" },
    { id: "bbl-2026", name: "Big Bash League 2025-26", short: "BBL 2025-26", format: "T20", status: "upcoming", region: "League" }
  ];

  function bat(name, howOut, r, b, f4, f6) { return { name: name, howOut: howOut, r: r, b: b, fours: f4, sixes: f6 }; }
  function bowl(name, o, m, r, w) { return { name: name, overs: o, maidens: m, runs: r, wkts: w }; }

  var MATCHES = [
    {
      id: "m-live-1", seriesId: "ban-ind-t20", format: "T20I", status: "live",
      startISO: "2026-12-09T13:30:00Z", venue: "Shere Bangla National Stadium, Dhaka",
      toss: "India won the toss and chose to field",
      statusText: "India need 88 runs from 63 balls",
      teams: [
        { name: "Bangladesh", short: "BAN", colour: "#006A4E", innings: [{ runs: 176, wkts: 7, overs: "20" }] },
        { name: "India", short: "IND", colour: "#2456A6", innings: [{ runs: 89, wkts: 2, overs: "9.3" }] }
      ],
      scorecard: [
        {
          team: "Bangladesh", runs: 176, wkts: 7, overs: "20",
          batting: [
            bat("Tanzid Hasan", "c Kuldeep b Bumrah", 44, 30, 6, 1),
            bat("Litton Das", "b Hardik", 31, 22, 4, 1),
            bat("Towhid Hridoy", "c Suryakumar b Kuldeep", 18, 15, 1, 1),
            bat("Shakib Al Hasan", "c Gill b Arshdeep", 36, 25, 3, 2),
            bat("Mahmudullah", "b Bumrah", 12, 9, 2, 0),
            bat("Jaker Ali", "c Sanju b Hardik", 9, 7, 1, 0),
            bat("Rishad Hossain", "not out", 14, 9, 0, 1),
            bat("Taskin Ahmed", "b Axar", 2, 2, 0, 0),
            bat("Mustafizur Rahman", "not out", 0, 1, 0, 0)
          ],
          didNotBat: ["Shoriful Islam", "Hasan Mahmud"],
          extras: { total: 10, wides: 6, noBalls: 1, byes: 2, legByes: 1 },
          fallOfWickets: ["1-58 (Tanzid Hasan, 6.2 ov)", "2-84 (Litton Das, 9.5 ov)", "3-112 (Towhid Hridoy, 13.1 ov)", "4-148 (Shakib Al Hasan, 16.4 ov)", "5-158 (Mahmudullah, 17.6 ov)", "6-168 (Jaker Ali, 19.1 ov)", "7-174 (Taskin Ahmed, 19.5 ov)"],
          bowling: [
            bowl("Jasprit Bumrah", "4", 0, 28, 2),
            bowl("Arshdeep Singh", "4", 0, 34, 1),
            bowl("Hardik Pandya", "4", 0, 39, 2),
            bowl("Kuldeep Yadav", "4", 0, 31, 1),
            bowl("Axar Patel", "4", 0, 41, 1)
          ]
        },
        {
          team: "India", runs: 89, wkts: 2, overs: "9.3", inProgress: true,
          batting: [
            bat("Abhishek Sharma", "c Litton b Taskin", 38, 19, 6, 1),
            bat("Sanju Samson", "b Mustafizur", 5, 6, 1, 0),
            bat("Shubman Gill", "batting", 24, 21, 3, 0),
            bat("Suryakumar Yadav", "batting", 18, 11, 1, 1)
          ],
          didNotBat: ["Hardik Pandya", "Axar Patel", "Kuldeep Yadav", "Jasprit Bumrah", "Arshdeep Singh"],
          extras: { total: 4, wides: 3, noBalls: 1, byes: 0, legByes: 0 },
          fallOfWickets: ["1-44 (Abhishek Sharma, 3.4 ov)", "2-52 (Sanju Samson, 5.1 ov)"],
          bowling: [
            bowl("Taskin Ahmed", "3", 0, 26, 1),
            bowl("Mustafizur Rahman", "2.3", 0, 30, 1),
            bowl("Shoriful Islam", "2", 0, 19, 0),
            bowl("Shakib Al Hasan", "2", 0, 14, 0)
          ]
        }
      ],
      commentary: [
        { over: "9.3", text: "Mustafizur to Suryakumar, 1 run, slower ball on off, pushed to long-on." },
        { over: "9.2", text: "Mustafizur to Suryakumar, SIX! Picked the length early and launched over deep midwicket." },
        { over: "9.1", text: "Mustafizur to Gill, 1 run, back of a length, worked off the hips to fine leg." },
        { over: "8.6", text: "Shakib to Gill, 2 runs, swept fine, good chase in the deep keeps it to two." },
        { over: "8.5", text: "Shakib to Suryakumar, 1 run, driven down to long-off." },
        { over: "8.4", text: "Shakib to Gill, FOUR! Short and punished through extra cover." }
      ]
    },
    {
      id: "m-fin-1", seriesId: "nzl-pak-odi", format: "ODI", status: "finished",
      startISO: "2026-12-07T01:00:00Z", venue: "Eden Park, Auckland",
      toss: "Pakistan won the toss and chose to field",
      result: "New Zealand won by 14 runs",
      statusText: "New Zealand won by 14 runs",
      teams: [
        { name: "New Zealand", short: "NZ", colour: "#111111", innings: [{ runs: 312, wkts: 8, overs: "50" }] },
        { name: "Pakistan", short: "PAK", colour: "#0B6E4F", innings: [{ runs: 298, wkts: 9, overs: "50" }] }
      ],
      scorecard: [
        {
          team: "New Zealand", runs: 312, wkts: 8, overs: "50",
          batting: [
            bat("Devon Conway", "c Rizwan b Shaheen", 84, 88, 9, 2),
            bat("Rachin Ravindra", "b Naseem", 67, 55, 8, 2),
            bat("Daryl Mitchell", "c Babar b Haris", 52, 49, 5, 1),
            bat("Tom Latham", "lbw b Shadab", 38, 36, 4, 0),
            bat("Glenn Phillips", "c Fakhar b Shaheen", 21, 17, 2, 1),
            bat("Mark Chapman", "b Shaheen", 0, 2, 0, 0),
            bat("James Neesham", "c Agha b Iftikhar", 9, 11, 1, 0),
            bat("Mitchell Santner", "not out", 18, 24, 1, 0),
            bat("Matt Henry", "run out (Babar)", 4, 9, 0, 0),
            bat("Trent Boult", "not out", 1, 9, 0, 0)
          ],
          didNotBat: ["Lockie Ferguson"],
          extras: { total: 18, wides: 11, noBalls: 2, byes: 3, legByes: 2 },
          fallOfWickets: ["1-118 (Ravindra, 19.3 ov)", "2-172 (Conway, 29.5 ov)", "3-238 (Mitchell, 38.2 ov)", "4-262 (Latham, 42.1 ov)", "5-284 (Phillips, 45.3 ov)", "6-284 (Chapman, 45.5 ov)", "7-296 (Neesham, 47.4 ov)", "8-306 (Henry, 49.2 ov)"],
          bowling: [
            bowl("Shaheen Afridi", "10", 0, 62, 3),
            bowl("Naseem Shah", "10", 0, 68, 1),
            bowl("Haris Rauf", "10", 0, 74, 1),
            bowl("Shadab Khan", "10", 0, 57, 1),
            bowl("Iftikhar Ahmed", "10", 0, 46, 1)
          ]
        },
        {
          team: "Pakistan", runs: 298, wkts: 9, overs: "50",
          batting: [
            bat("Fakhar Zaman", "c Latham b Boult", 33, 29, 5, 1),
            bat("Babar Azam", "c Phillips b Henry", 94, 102, 10, 1),
            bat("Mohammad Rizwan", "b Boult", 71, 78, 6, 1),
            bat("Saud Shakeel", "c Santner b Ferguson", 28, 24, 3, 0),
            bat("Agha Salman", "lbw b Santner", 17, 15, 2, 0),
            bat("Iftikhar Ahmed", "c Conway b Boult", 21, 19, 1, 1),
            bat("Shadab Khan", "c Neesham b Phillips", 12, 10, 1, 0),
            bat("Shaheen Afridi", "b Ferguson", 8, 9, 1, 0),
            bat("Haris Rauf", "b Henry", 0, 1, 0, 0),
            bat("Naseem Shah", "not out", 2, 6, 0, 0),
            bat("Abrar Ahmed", "not out", 0, 7, 0, 0)
          ],
          didNotBat: [],
          extras: { total: 12, wides: 8, noBalls: 1, byes: 2, legByes: 1 },
          fallOfWickets: ["1-52 (Fakhar, 8.2 ov)", "2-178 (Rizwan, 31.4 ov)", "3-232 (Babar, 39.1 ov)", "4-248 (Saud, 41.3 ov)", "5-262 (Agha, 43.5 ov)", "6-276 (Iftikhar, 45.6 ov)", "7-284 (Shadab, 47.2 ov)", "8-292 (Shaheen, 48.4 ov)", "9-292 (Haris, 48.5 ov)"],
          bowling: [
            bowl("Trent Boult", "10", 0, 56, 3),
            bowl("Matt Henry", "10", 0, 64, 2),
            bowl("Mitchell Santner", "10", 0, 52, 1),
            bowl("Lockie Ferguson", "10", 0, 72, 2),
            bowl("Glenn Phillips", "10", 0, 51, 1)
          ]
        }
      ],
      commentary: []
    },
    {
      id: "m-fin-2", seriesId: "psl-2026", format: "T20", status: "finished",
      startISO: "2026-12-05T14:00:00Z", venue: "Gaddafi Stadium, Lahore",
      toss: "Karachi Kings won the toss and chose to field",
      result: "Lahore Qalandars won by 13 runs",
      statusText: "Lahore Qalandars won by 13 runs",
      teams: [
        { name: "Lahore Qalandars", short: "LAH", colour: "#0E7A3D", innings: [{ runs: 168, wkts: 8, overs: "20" }] },
        { name: "Karachi Kings", short: "KAR", colour: "#1D4E9E", innings: [{ runs: 155, wkts: 10, overs: "18.5" }] }
      ],
      scorecard: [
        {
          team: "Lahore Qalandars", runs: 168, wkts: 8, overs: "20",
          batting: [
            bat("Fakhar Zaman", "c Shan b Hasan", 55, 38, 6, 2),
            bat("Abdullah Shafique", "b Tabraiz", 34, 26, 4, 1),
            bat("Sam Billings", "c Tim b Daniel", 22, 18, 2, 1),
            bat("Sikandar Raza", "b Mir", 18, 12, 1, 1),
            bat("David Wiese", "c Kieron b Hasan", 11, 9, 1, 0),
            bat("Jahandad Khan", "run out (Shan)", 8, 5, 1, 0),
            bat("Shaheen Afridi", "b Blessing", 6, 5, 1, 0),
            bat("Rashid Khan", "not out", 3, 4, 0, 0),
            bat("Haris Rauf", "b Hasan", 1, 2, 0, 0),
            bat("Zaman Khan", "not out", 0, 1, 0, 0)
          ],
          didNotBat: ["Salman Mirza"],
          extras: { total: 10, wides: 5, noBalls: 1, byes: 2, legByes: 2 },
          fallOfWickets: ["1-72 (Fakhar, 8.3 ov)", "2-98 (Abdullah, 12.1 ov)", "3-126 (Sam, 15.2 ov)", "4-138 (Sikandar, 16.5 ov)", "5-148 (David, 17.4 ov)", "6-156 (Jahandad, 18.3 ov)", "7-160 (Shaheen, 19.1 ov)", "8-164 (Haris, 19.4 ov)"],
          bowling: [
            bowl("Hasan Ali", "4", 0, 41, 3),
            bowl("Blessing Muzarabani", "4", 0, 33, 1),
            bowl("Tabraiz Shamsi", "4", 0, 29, 1),
            bowl("Daniel Sams", "4", 0, 31, 1),
            bowl("Mir Hamza", "4", 0, 30, 1)
          ]
        },
        {
          team: "Karachi Kings", runs: 155, wkts: 10, overs: "18.5",
          batting: [
            bat("Shan Masood", "c Fakhar b Shaheen", 41, 30, 5, 1),
            bat("Tim Seifert", "b Rashid", 28, 21, 4, 0),
            bat("Shoaib Malik", "lbw b Rashid", 19, 16, 2, 0),
            bat("Kieron Pollard", "c David b Haris", 24, 18, 2, 1),
            bat("Irfan Khan", "b Shaheen", 9, 8, 1, 0),
            bat("Daniel Sams", "c Sam b Zaman", 7, 6, 1, 0),
            bat("Hasan Ali", "run out (Jahandad)", 5, 4, 0, 0),
            bat("Tabraiz Shamsi", "b Haris", 2, 3, 0, 0),
            bat("Mir Hamza", "c Rashid b Shaheen", 1, 2, 0, 0),
            bat("Zahid Mahmood", "b Zaman", 0, 1, 0, 0),
            bat("Blessing Muzarabani", "not out", 4, 4, 0, 0)
          ],
          didNotBat: [],
          extras: { total: 15, wides: 9, noBalls: 2, byes: 2, legByes: 2 },
          fallOfWickets: ["1-38 (Tim, 5.2 ov)", "2-74 (Shan, 10.1 ov)", "3-96 (Shoaib, 12.4 ov)", "4-118 (Kieron, 14.6 ov)", "5-124 (Irfan, 15.5 ov)", "6-134 (Daniel, 16.6 ov)", "7-141 (Hasan, 17.4 ov)", "8-149 (Tabraiz, 18.1 ov)", "9-152 (Mir, 18.3 ov)", "10-155 (Zahid, 18.5 ov)"],
          bowling: [
            bowl("Shaheen Afridi", "3.5", 0, 41, 3),
            bowl("Zaman Khan", "4", 0, 33, 2),
            bowl("Haris Rauf", "4", 0, 36, 2),
            bowl("Rashid Khan", "4", 0, 28, 2),
            bowl("Jahandad Khan", "3", 0, 13, 0)
          ]
        }
      ],
      commentary: []
    },
    {
      id: "m-up-1", seriesId: "ashes-2025", format: "Test", status: "upcoming",
      startISO: "2026-12-17T00:30:00Z", venue: "Adelaide Oval, Adelaide",
      toss: "", statusText: "Match starts 17 Dec, 06:30 local",
      teams: [
        { name: "Australia", short: "AUS", colour: "#B8860B", innings: [] },
        { name: "England", short: "ENG", colour: "#3B5BB5", innings: [] }
      ],
      scorecard: [], commentary: []
    },
    {
      id: "m-up-2", seriesId: "ipl-2026", format: "T20", status: "upcoming",
      startISO: "2026-12-12T14:00:00Z", venue: "M. A. Chidambaram Stadium, Chennai",
      toss: "", statusText: "Match starts 12 Dec, 19:30 local",
      teams: [
        { name: "Chennai Super Kings", short: "CSK", colour: "#C9A227", innings: [] },
        { name: "Mumbai Indians", short: "MI", colour: "#2B5EA7", innings: [] }
      ],
      scorecard: [], commentary: []
    },
    {
      id: "m-up-3", seriesId: "bpl-2026", format: "T20", status: "upcoming",
      startISO: "2026-12-10T12:30:00Z", venue: "Sylhet International Cricket Stadium, Sylhet",
      toss: "", statusText: "Match starts 10 Dec, 18:30 local",
      teams: [
        { name: "Rangpur Riders", short: "RAN", colour: "#7A4FA3", innings: [] },
        { name: "Dhaka Capitals", short: "DHK", colour: "#B03A2E", innings: [] }
      ],
      scorecard: [], commentary: []
    },
    {
      id: "m-up-4", seriesId: "bbl-2026", format: "T20", status: "upcoming",
      startISO: "2026-12-15T08:15:00Z", venue: "The Gabba, Brisbane",
      toss: "", statusText: "Match starts 15 Dec, 18:15 local",
      teams: [
        { name: "Brisbane Heat", short: "HEA", colour: "#1F8AAD", innings: [] },
        { name: "Sydney Sixers", short: "SIX", colour: "#C13584", innings: [] }
      ],
      scorecard: [], commentary: []
    }
  ];

  var POINTS = {
    "ipl-2026": [
      { team: "Chennai Super Kings", short: "CSK", p: 8, w: 6, l: 2, t: 0, nr: 0, pts: 12, nrr: 0.842 },
      { team: "Mumbai Indians", short: "MI", p: 8, w: 5, l: 3, t: 0, nr: 0, pts: 10, nrr: 0.315 },
      { team: "Royal Challengers Bengaluru", short: "RCB", p: 8, w: 5, l: 3, t: 0, nr: 0, pts: 10, nrr: 0.102 },
      { team: "Kolkata Knight Riders", short: "KKR", p: 8, w: 4, l: 4, t: 0, nr: 0, pts: 8, nrr: -0.214 },
      { team: "Sunrisers Hyderabad", short: "SRH", p: 8, w: 3, l: 5, t: 0, nr: 0, pts: 6, nrr: -0.388 },
      { team: "Delhi Capitals", short: "DC", p: 8, w: 1, l: 7, t: 0, nr: 0, pts: 2, nrr: -0.957 }
    ],
    "bpl-2026": [
      { team: "Rangpur Riders", short: "RAN", p: 6, w: 5, l: 1, t: 0, nr: 0, pts: 10, nrr: 0.655 },
      { team: "Dhaka Capitals", short: "DHK", p: 6, w: 4, l: 2, t: 0, nr: 0, pts: 8, nrr: 0.21 },
      { team: "Khulna Tigers", short: "KHU", p: 6, w: 2, l: 4, t: 0, nr: 0, pts: 4, nrr: -0.33 },
      { team: "Sylhet Strikers", short: "SYL", p: 6, w: 1, l: 5, t: 0, nr: 0, pts: 2, nrr: -0.535 }
    ]
  };

  var NEWS_PLACEHOLDER = [
    { title: "ScoreLine news is on its way", source: "ScoreLine", when: "", text: "The news feed switches on when a live data source is connected. Headlines will appear here with full source attribution and links to the original story.", url: "" },
    { title: "How the live scores will work", source: "ScoreLine", when: "", text: "Once the owner adds a free CricketData.org API key in the site config, this page and every score on the site update from live data automatically.", url: "" }
  ];

  window.SL_SAMPLE = { series: SERIES, matches: MATCHES, points: POINTS, news: NEWS_PLACEHOLDER };
  if (typeof module !== "undefined" && module.exports) module.exports = window.SL_SAMPLE;
})();
