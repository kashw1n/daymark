const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../Web/calendar.js');

test('each month covers complete Monday–Sunday weeks including leap days and DST changes',()=>{
  for(let year=2024;year<=2030;year++) for(let m=0;m<12;m++){
    const days=C.range(new Date(year,m,15),false);
    assert.equal(days.length%7,0);
    assert.equal(days[0].getDay(),1);
    assert.equal(days.at(-1).getDay(),0);
    assert.equal(new Set(days.map(C.key)).size,days.length);
    assert.equal(days.filter(d=>d.getMonth()===m).length,new Date(year,m+1,0).getDate());
  }
});
test('navigation clamps to February and handles year boundaries',()=>{
  assert.equal(C.key(C.move(C.parse('2024-01-31'),1)),'2024-02-29');
  assert.equal(C.key(C.move(C.parse('2025-03-31'),-1)),'2025-02-28');
  assert.equal(C.key(C.move(C.parse('2025-12-31'),1)),'2026-01-31');
  assert.equal(C.key(C.range(C.parse('2026-01-01'),true)[0]),'2025-12-29');
});
test('overdue deadlines remain until completed, excluding notes and previous events',()=>{
  const items=['event','deadline','note'].flatMap(kind=>[1,2,3].map(day=>({kind,title:kind,time:'',date:'2026-12-0'+day})));
  assert.deepEqual(C.next(items,'2026-12-02').map(i=>i.kind),['deadline','deadline','event']);
  items[3].done=true;
  assert.deepEqual(C.next(items,'2026-12-02').map(i=>i.kind),['deadline','event']);
});

const H=require('../Web/holidays.js');
// All statewide dates in the NSW Government 2026 and 2027 tables.
test('NSW published holiday dates, excluding the bank-only closure',()=>{
  const dates=year=>H.forYear(year).map(h=>h.date.slice(5)).join(' ');
  assert.equal(dates(2026),'01-01 01-26 04-03 04-04 04-05 04-06 04-25 04-27 06-08 10-05 12-25 12-26 12-28');
  assert.equal(dates(2027),'01-01 01-26 03-26 03-27 03-28 03-29 04-25 04-26 06-14 10-04 12-25 12-26 12-27 12-28');
  assert.equal(H.on('2026-12-28')[0].name,'Boxing Day');
  assert.equal(H.on('2027-12-27')[0].name,'Christmas Day');
  assert.equal(H.on('2027-12-28')[0].additional,true);
  assert.equal(H.on('2027-04-26')[0].additional,true);
});
test('NSW weekend rules, years with one-offs and coincident holidays',()=>{
  assert.equal(H.on('2025-01-26').length,0);
  assert.equal(H.on('2025-01-27')[0].name,'Australia Day');
  assert.equal(H.on('2028-01-03')[0].additional,true);
  assert.equal(H.on('2022-09-22')[0].name,'National Day of Mourning');
  assert.equal(H.on('2022-12-27')[0].name,'Christmas Day');
  assert.equal(H.on('2032-04-26').length,0);
  assert.deepEqual(H.on('2038-04-25').map(h=>h.name),['Easter Sunday','Anzac Day']);
});
