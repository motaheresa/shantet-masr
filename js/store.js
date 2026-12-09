// حفظ تقدم الطفل في المتصفح (localStorage)
(function () {
  const KEY = "shantet-masr-v1";

  const fresh = () => ({
    user: null,            // { name, city, origin }
    points: 0,
    learned: [],           // ids الكلمات اللي حفظها
    missions: [],          // ids الاكلات اللي خلص مهمتها
    occasions: [],         // ids المناسبات اللي قراها
    trip: [],              // ids اماكن رحلة الاحلام
    asked: 0,              // عدد اسئلة المساعد
    lantern: { colors: {}, saved: false },
    streak: { count: 0, last: null },
    week: { start: null, words: 0, missions: 0 }
  });

  let state = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = Object.assign(fresh(), JSON.parse(raw));
  } catch (e) { /* التخزين مقفول: نكمل من غير حفظ */ }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  const today = () => new Date().toISOString().slice(0, 10);
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

  // الايام المتواصلة وتقرير الاسبوع
  function touch() {
    if (!state.user) return;
    const t = today();
    if (state.streak.last !== t) {
      const gap = state.streak.last ? daysBetween(state.streak.last, t) : null;
      state.streak.count = gap === 1 ? state.streak.count + 1 : 1;
      state.streak.last = t;
    }
    if (!state.week.start || daysBetween(state.week.start, t) >= 7) state.week = { start: t, words: 0, missions: 0 };
    save();
  }

  const LEVELS = [
    { min: 0, name: "مبتدئ" },
    { min: 100, name: "مكتشف" },
    { min: 250, name: "مصري اصيل" },
    { min: 450, name: "سفير مصر" }
  ];
  function level() {
    let i = 0;
    LEVELS.forEach((l, k) => { if (state.points >= l.min) i = k; });
    const cur = LEVELS[i], next = LEVELS[i + 1];
    const pct = next ? Math.round(((state.points - cur.min) / (next.min - cur.min)) * 100) : 100;
    return { n: i + 1, name: cur.name, next: next ? next.name : null, toNext: next ? next.min - state.points : 0, pct };
  }

  window.Store = {
    get: () => state,
    save, touch, level,
    setUser(u) { state.user = u; touch(); save(); },
    add(n) { state.points += n; save(); },
    pushOnce(list, id) {
      if (state[list].includes(id)) return false;
      state[list].push(id); save(); return true;
    },
    remove(list, id) { state[list] = state[list].filter(x => x !== id); save(); },
    reset() { state = fresh(); save(); }
  };
})();
