/* =============================================================================
   THE HANDLEY CUP — PLAYER TAGS / BADGES
   Every badge is worked out automatically from players-data.js and
   events-data.js, so there is nothing to keep up to date by hand.
   Requires: players-data.js (PLAYERS) and events-data.js (EVENTS).
   ========================================================================= */

const TAG_DEFS = [
  { id: 'ever-present', icon: '🔥', label: 'Ever-present', desc: 'Has attended every Handley Cup.' },
  { id: 'veteran', icon: '🎖️', label: 'Veteran', desc: 'Has attended 4 or more Handley Cups.' },
  { id: 'comeback', icon: '↩️', label: 'Comeback Kid', desc: 'Missed at least one event, then came back.' },
  { id: 'one-and-done', icon: '👋', label: 'One & Done', desc: 'Played once and has not been back since.' },
  { id: 'og', icon: '🏛️', label: 'OG', desc: 'First attended one of the first four Handley Cups (18/19 to 21/22).' },
  { id: 'golden-era', icon: '✨', label: 'Golden Era', desc: 'First attended in 22/23, 23/24 or 24/25.' },
  { id: 'new-era', icon: '🌱', label: 'New Era', desc: 'First attended in the most recent event, 25/26.' },
  { id: 'one-eighty', icon: '💯', label: '180 Club', desc: 'Has hit a 180 at the Handley Cup.' },
  { id: 'ton-checkout', icon: '🎯', label: 'Ton-Plus Checkout', desc: 'Has hit a checkout of 100 or more.' },
  { id: 'quick-leg', icon: '⚡', label: 'Quick Leg', desc: 'Has a recorded leg of 15 darts or fewer.' },
  { id: 'avg-80', icon: '📈', label: '80+ Average', desc: 'Has averaged 80 or more in a match.' },
  { id: 'finalist', icon: '🏁', label: 'Finalist', desc: 'Has reached a Cup or Plate final.' },
  { id: 'cup-champion', icon: '👑', label: 'Cup Champion', desc: 'Has won the Handley Cup.' },
  { id: 'plate-champion', icon: '🏅', label: 'Plate Champion', desc: "Has won the Parson's Plate." },
  { id: 'debut-winner', icon: '🎉', label: 'Won on Debut', desc: 'Won a title in their first ever appearance.' },
  { id: 'unique-nationality', icon: '🌍', label: 'Unique Nationality', desc: 'The only player from their country to play in the Handley Cup.' },
  { id: 'perfect-groups', icon: '💎', label: 'Perfect Group Stage', desc: 'Won every group game in a single year (minimum 3 games).' }
];

const TAG_BY_ID = {};
TAG_DEFS.forEach(t => { TAG_BY_ID[t.id] = t; });

// player id -> array of tag ids (built once, on demand)
let _tagCache = null;
function buildTagCache() {
  const cache = {};
  const hasEvents = (typeof EVENTS !== 'undefined');
  const allYears = hasEvents ? Object.keys(EVENTS).sort() : [];
  const latest = allYears[allYears.length - 1];

  // group-stage results per player per year (for "Perfect Group Stage")
  const groupRec = {};
  if (hasEvents) {
    allYears.forEach(y => {
      Object.values(EVENTS[y].groupFixtures || {}).forEach(matches => {
        (matches || []).forEach(m => {
          if (m.score1 == null || m.score2 == null) return;
          [[m.player1Id, m.score1, m.score2], [m.player2Id, m.score2, m.score1]].forEach(([id, lf, la]) => {
            const r = (groupRec[id] = groupRec[id] || {});
            const e = (r[y] = r[y] || { w: 0, n: 0 });
            e.n++; if (lf > la) e.w++;
          });
        });
      });
    });
  }

  const natCount = {};
  PLAYERS.forEach(p => { if (p.nationality) natCount[p.nationality] = (natCount[p.nationality] || 0) + 1; });

  PLAYERS.forEach(p => {
    const tl = p.timeline || [];
    if (!tl.length) { cache[p.id] = []; return; }
    const years = [...new Set(tl.map(t => t.year))].sort();
    const first = years[0], idx = y => allYears.indexOf(y);
    const tags = [];
    if (hasEvents && years.length === allYears.length) tags.push('ever-present');
    if (years.length >= 4) tags.push('veteran');
    if (hasEvents && years.some((y, i) => i > 0 && idx(y) - idx(years[i - 1]) > 1)) tags.push('comeback');
    if (years.length === 1 && hasEvents && first !== latest) tags.push('one-and-done');
    if (hasEvents) {
      const f = idx(first);
      tags.push(f <= 3 ? 'og' : (f <= 6 ? 'golden-era' : 'new-era'));
    }
    const count = (p.oneEighties && typeof p.oneEighties === 'object') ? p.oneEighties.count : p.oneEighties;
    if (count > 0) tags.push('one-eighty');
    if (p.highestCheckout && (p.highestCheckout.value || 0) >= 100) tags.push('ton-checkout');
    if (p.quickestLeg && p.quickestLeg.darts && p.quickestLeg.darts <= 15) tags.push('quick-leg');
    if (p.highestAverage && p.highestAverage.value >= 80) tags.push('avg-80');
    if (tl.some(t => t.result === 'Winner' || t.result === 'Runner-Up')) tags.push('finalist');
    if (tl.some(t => t.result === 'Winner' && t.competition === 'Handley Cup')) tags.push('cup-champion');
    if (tl.some(t => t.result === 'Winner' && t.competition === "Parson's Plate")) tags.push('plate-champion');
    if (tl.some(t => t.result === 'Winner' && t.year === first)) tags.push('debut-winner');
    const gr = groupRec[p.id] || {};
    if (Object.values(gr).some(e => e.n >= 3 && e.w === e.n)) tags.push('perfect-groups');
    if (p.nationality && natCount[p.nationality] === 1) tags.push('unique-nationality');
    cache[p.id] = tags;
  });
  return cache;
}
function tagsFor(playerOrId) {
  if (!_tagCache) _tagCache = buildTagCache();
  const id = typeof playerOrId === 'string' ? playerOrId : playerOrId.id;
  return _tagCache[id] || [];
}
// Small pill for a tag. Pass `link:true` on a profile to link through to the Badges page.
function tagChipHtml(tagId, opts) {
  const t = TAG_BY_ID[tagId];
  if (!t) return '';
  const o = opts || {};
  const inner = `<span class="tag-icon">${t.icon}</span>${o.iconOnly ? '' : `<span class="tag-label">${t.label}</span>`}`;
  return `<span class="tag-chip${o.iconOnly ? ' tag-chip-icon' : ''}" title="${t.label} — ${t.desc}">${inner}</span>`;
}
