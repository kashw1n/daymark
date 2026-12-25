// Reorder logical lines while keeping the native textarea for plain-text editing.
function noteEditor(field,save) {
  const box = field.parentElement;
  const buttons = box.previousElementSibling.querySelectorAll('[data-move]');
  const strike = box.previousElementSibling.querySelector('[data-strike]');
  const tracks = document.createElement('div');
  tracks.className = 'noteTracks';
  tracks.setAttribute('aria-hidden', 'true');
  box.append(tracks);
  let lines, starts, drag, frame, pendingMove, editStart;
  let marked = new Set();

  function selection() {
    const start = field.selectionStart, end = field.selectionEnd;
    const lineAt = index => starts.findLastIndex(offset => offset <= index);
    // A selection ending at the start of a line excludes that line.
    return {first:lineAt(start), last:lineAt(Math.max(start,end-1)),
      start, end, direction:field.selectionDirection};
  }
  function controls() {
    const {first,last} = selection();
    buttons[0].disabled = first === 0;
    buttons[1].disabled = last === lines.length-1;
    const selected = selectedItems(first,last);
    strike.disabled = !selected.length;
    const count = selected.filter(i=>marked.has(i)).length;
    strike.setAttribute('aria-pressed',count===0?'false':count===selected.length?'true':'mixed');
  }
  function selectedItems(first,last) {
    const result = [];
    for(let i=first;i<=last;i++) if(lines[i]?.trim()) result.push(i);
    return result;
  }
  function commit() {
    refresh();
    save(field,[...marked].sort((a,b)=>a-b));
  }
  function toggleStrike() {
    const {first,last} = selection();
    const selected = selectedItems(first,last);
    if(!selected.length) return;
    const clear = selected.every(i=>marked.has(i));
    for(const i of selected) clear ? marked.delete(i) : marked.add(i);
    field.focus({preventScroll:true});
    commit();
  }
  strike.onmousedown = e=>e.preventDefault();
  strike.onclick = toggleStrike;
  function align() {
    tracks.style.width = field.clientWidth+'px';
    tracks.style.transform = 'translateY('+(-field.scrollTop)+'px)';
  }
  function refresh() {
    if(drag) cancel();
    lines = field.value.split('\n');
    let offset = 0;
    starts = lines.map(line => {
      const start = offset;
      offset += line.length+1;
      return start;
    });
    box.classList.toggle('multiline',lines.length>1);
    tracks.replaceChildren();
    // The overlay follows wrapping and scrolling without changing the plain text.
    lines.forEach((line,index) => {
      const row = document.createElement('div');
      row.className = 'noteTrack';
      row.classList.toggle('struck',marked.has(index));
      row.textContent = line || '\u200b';
      tracks.append(row);
      if(lines.length===1) return;
      const handle = document.createElement('span');
      handle.className = 'grip';
      handle.title = 'Drag to move line '+(index+1);
      handle.onpointerdown = e => begin(e,index);
      row.append(handle);
    });
    align();
    controls();
  }
  function reveal(index) {
    const row = tracks.children[index];
    if(!row) return;
    const height = field.clientHeight;
    const top = row.offsetTop;
    if(top < field.scrollTop || row.offsetHeight > height) field.scrollTop = top;
    else if(top+row.offsetHeight > field.scrollTop+height) field.scrollTop = top+row.offsetHeight-height;
    align();
  }
  function load(text, strikes=[], source) {
    marked = new Set(strikes);
    editStart = undefined;
    if(field.value !== text) field.value = text;
    field.setSelectionRange(source?.selectionStart ?? 0,source?.selectionEnd ?? 0,source?.selectionDirection ?? 'none');
    field.scrollTop = 0;
    refresh();
    if(source) reveal(selection().first);
  }
  function move(range, gap) {
    const {first,last,start,end,direction} = range;
    if(gap<0 || gap>lines.length || (gap>=first && gap<=last+1)) return;
    const low = Math.min(first,gap), high = Math.max(last,gap-1);
    const block = lines.slice(first,last+1);
    const other = gap<first ? lines.slice(low,first) : lines.slice(last+1,high+1);
    const replacement = (gap<first ? [...block,...other] : [...other,...block]).join('\n');
    const from = starts[low], to = starts[high]+lines[high].length;
    const shift = (other.join('\n').length+1)*(gap<first ? -1 : 1);
    field.focus({preventScroll:true});
    // Apply the same permutation to the formatting, even for identical lines.
    const order = lines.map((_,i)=>i);
    const moved = order.splice(first,block.length);
    order.splice(gap<first ? gap : gap-block.length,0,...moved);
    pendingMove = new Set(order.flatMap((index,i)=>marked.has(index)?[i]:[]));
    if(replacement !== field.value.slice(from,to)) {
      field.setSelectionRange(from,to);
      // insertText participates in WebKit's native Undo/Redo history.
      if(!document.execCommand('insertText',false,replacement)) {
        field.setRangeText(replacement,from,to);
        field.dispatchEvent(new Event('input',{bubbles:true}));
      }
    } else changed();
    field.setSelectionRange(start+shift,end+shift,direction);
    controls();
    reveal(gap<first ? gap : gap-1);
  }
  function step(delta) {
    const range = selection();
    move(range, delta<0 ? range.first-1 : range.last+2);
  }
  for(const button of buttons) {
    button.onmousedown = e => e.preventDefault();
    button.onclick = () => step(Number(button.dataset.move));
  }
  field.addEventListener('keydown',e=>{
    if(!e.isComposing && (e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase()==='x') {
      e.preventDefault();
      toggleStrike();
      return;
    }
    if(e.isComposing || !e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if(e.key!=='ArrowUp' && e.key!=='ArrowDown') return;
    e.preventDefault();
    step(e.key==='ArrowUp' ? -1 : 1);
  });

  function begin(e,index) {
    if(e.button!==0 || drag) return;
    e.preventDefault();
    let range = selection();
    if(index<range.first || index>range.last) {
      range = {first:index,last:index,start:starts[index],end:starts[index],direction:'none'};
    }
    drag = {range,id:e.pointerId,y:e.clientY,gap:index};
    box.setPointerCapture(e.pointerId);
    box.classList.add('dragging');
    for(let i=range.first;i<=range.last;i++) tracks.children[i].classList.add('moving');
    document.addEventListener('keydown',cancelKey,true);
  }
  function cancelKey(e) {
    if(e.key==='Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      cancel();
    }
  }
  function cancel() {
    if(!drag) return;
    cancelAnimationFrame(frame);
    box.releasePointerCapture(drag.id);
    drag = null;
    box.classList.remove('dragging');
    for(const row of tracks.children) row.classList.remove('before','after','moving');
    document.removeEventListener('keydown',cancelKey,true);
  }
  function position() {
    const rect = box.getBoundingClientRect();
    const y = drag.y-rect.top;
    const edge = Math.min(26,rect.height/4);
    const speed = y<edge ? -6 : y>rect.height-edge ? 6 : 0;
    const old = field.scrollTop;
    if(speed) field.scrollTop += speed;
    align();
    const at = y+field.scrollTop;
    const rows = [...tracks.children];
    const index = rows.findIndex(row=>at<row.offsetTop+row.offsetHeight/2);
    drag.gap = index<0 ? lines.length : index;
    tracks.querySelector('.before,.after')?.classList.remove('before','after');
    if(drag.gap<drag.range.first || drag.gap>drag.range.last+1) {
      if(index<0) rows.at(-1).classList.add('after');
      else rows[index].classList.add('before');
    }
    if(field.scrollTop!==old) frame=requestAnimationFrame(position);
  }
  box.onpointermove = e=>{
    if(e.pointerId!==drag?.id) return;
    drag.y = e.clientY;
    cancelAnimationFrame(frame);
    position();
  };
  box.onpointerup = e=>{
    if(e.pointerId!==drag?.id) return;
    const {range,gap} = drag;
    cancel();
    const rect = box.getBoundingClientRect();
    if(e.clientX<rect.left-32 || e.clientX>rect.right+32) return;
    if(gap>=range.first && gap<=range.last+1) {
      field.focus({preventScroll:true});
      field.setSelectionRange(range.start,range.end,range.direction);
      controls();
    } else move(range,gap);
  };
  box.onlostpointercapture = box.onpointercancel = cancel;
  field.addEventListener('scroll',align);
  // Track the unchanged text on either side of an edit. Inserting a newline
  // before an item moves its mark with it. A new line starts unchecked.
  function editedMarks() {
    const before = lines.join('\n'), after = field.value;
    const next = after.split('\n');
    let left = 0, right = 0;
    const limit = Math.min(before.length, after.length, editStart ?? Infinity);
    while(left<limit && before[left]===after[left]) left++;
    while(right<Math.min(before.length,after.length)-left &&
          before[before.length-1-right]===after[after.length-1-right]) right++;
    const result = new Set();
    for(const i of marked) {
      if(!lines[i]) continue;
      const start = starts[i], end = start+lines[i].length;
      if(start<left && next[i]?.trim()) result.add(i);
      else if(end>before.length-right) {
        const newIndex=i+next.length-lines.length;
        if(next[newIndex]?.trim()) result.add(newIndex);
      }
    }
    return result;
  }
  function changed() {
    marked = pendingMove ?? (marked.size ? editedMarks() : marked);
    pendingMove = editStart = undefined;
    commit();
  }
  field.addEventListener('beforeinput',()=>{editStart=field.selectionStart});
  field.addEventListener('input',changed);
  for(const event of ['selectionchange','select','keyup','click','focus']) field.addEventListener(event,controls);
  new ResizeObserver(align).observe(field);
  refresh();
  return {load};
}
