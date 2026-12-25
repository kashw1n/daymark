const CalendarMath = (() => {
  const pad = n => String(n).padStart(2, '0');
  const key = d => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
  const parse = s => new Date(s + 'T12:00:00');
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  const first = d => add(d, 1 - d.getDate());
  const monday = d => add(d, -(d.getDay() + 6) % 7);
  function move(d, months, preferred = d.getDate()) {
    const start = new Date(d.getFullYear(), d.getMonth() + months, 1, 12);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0, 12);
    return add(start, Math.min(preferred, end.getDate()) - 1);
  }
  function range(d, weekly) {
    const start = monday(weekly ? d : first(d));
    const last = weekly ? add(start, 6) : add(monday(add(move(first(d),1), -1)), 6);
    const days = [];
    for (let day = start; day <= last; day = add(day, 1)) days.push(day);
    return days;
  }
  const sort = (a,b) => (a.date + a.time).localeCompare(b.date + b.time) || a.title.localeCompare(b.title);
  const next = (items, today) => items.filter(i => !i.done && i.kind !== 'note' && (i.date > today || (i.date < today && i.kind === 'deadline'))).sort(sort);
  return {key, parse, add, move, range, sort, next};
})();
if (typeof module !== 'undefined') module.exports = CalendarMath;
