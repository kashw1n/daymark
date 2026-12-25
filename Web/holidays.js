// NSW Public Holidays Act 2010, s 4. Keep these separate from personal entries.
// https://www.nsw.gov.au/about-nsw/public-holidays
// https://legislation.nsw.gov.au/view/html/inforce/current/act-2010-115#sec.4
const NSWHolidays = ((calendar) => {
  const years = new Map();
  const firstYear = 2012;
  const lastPublishedYear = 2027;

  // Gregorian Easter Sunday (Meeus/Jones/Butcher algorithm).
  function easter(year) {
    const floor = Math.floor;
    const a = year % 19, b = floor(year/100), c = year % 100;
    const f = floor((b+8)/25), g = floor((b-f+1)/3);
    const h = (19*a+b-floor(b/4)-g+15)%30;
    const l = (32+2*(b%4)+2*floor(c/4)-h-c%4)%7;
    const m = floor((a+11*h+22*l)/451);
    const offset = h+l-7*m+114;
    return new Date(year, floor(offset/31)-1, offset%31+1, 12);
  }
  function forYear(year) {
    if(year < firstYear) return [];
    if(years.has(year)) return years.get(year);
    const days = [];
    const date = (month, day) => new Date(year, month-1, day, 12);
    const nextMonday = d => calendar.add(d, (8-d.getDay())%7);
    const weekend = d => d.getDay()===0 || d.getDay()===6;
    function mark(d, name, additional=false) {
      days.push({date:calendar.key(d), name, additional});
    }
    const newYear = date(1,1);
    mark(newYear, 'New Year’s Day');
    if(weekend(newYear)) mark(nextMonday(newYear), 'New Year’s Day', true);
    const australia = date(1,26);
    mark(weekend(australia) ? nextMonday(australia) : australia, 'Australia Day');

    const sunday = easter(year);
    ['Good Friday','Easter Saturday','Easter Sunday','Easter Monday'].forEach((name,index) =>
      mark(calendar.add(sunday,index-2), name));
    mark(date(4,25), 'Anzac Day');
    // One-off declarations, not an annual Monday rule.
    if(year===2026 || year===2027) mark(nextMonday(date(4,25)), 'Anzac Day', true);
    mark(nextMonday(date(6,8)), year<2023 ? 'Queen’s Birthday' : 'King’s Birthday');
    if(year===2022) mark(date(9,22), 'National Day of Mourning');
    mark(nextMonday(date(10,1)), 'Labour Day');
    for(const [day, name] of [[25,'Christmas Day'],[26,'Boxing Day']]) {
      const d = date(12,day);
      mark(d, name);
      // Saturday → Monday, Sunday → Tuesday, preserving both holidays.
      if(weekend(d)) mark(calendar.add(d,2), name, true);
    }
    days.sort((a,b)=>a.date.localeCompare(b.date));
    years.set(year, days);
    return days;
  }
  // Anzac Day and Easter can coincide. Preserve both names in the same cell.
  function on(key) {
    return forYear(Number(key.slice(0,4))).filter(day=>day.date===key);
  }
  return {forYear, on, firstYear, lastPublishedYear};
})(typeof module !== 'undefined' ? require('./calendar.js') : CalendarMath);
if (typeof module !== 'undefined') module.exports = NSWHolidays;
