#!/bin/zsh
# Run a second build with an isolated calendar file and automated launch checks.
set -eu
cd "$(dirname "$0")/.."
folder=$(mktemp -d "$PWD/.build/check.XXXXXXXX")
app="$folder/DaymarkCheck.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources/Web"
cp Web/* "$app/Contents/Resources/Web/"
cp Native/Info.plist "$app/Contents/"
plutil -replace CFBundleIdentifier -string local.daymark.test "$app/Contents/Info.plist"
sed -e 's@FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).*@Bundle.main.bundleURL.deletingLastPathComponent()@' -e 's@Daymark/calendar.json@calendar.json@' -e '/case "save":/i\
        case "passed": UserDefaults.standard.synchronize(); print("Passed", body["stage"]!); exit(0)\
        case "failed": print("Failed", body); exit(1)
' -e '/^app.run()/i\
DispatchQueue.main.asyncAfter(deadline:.now()+12){ print("Timeout"); exit(1) }
' Native/main.swift > "$folder/main.swift"
cat >> "$app/Contents/Resources/Web/app.js" <<'JS'
setTimeout(()=>{
  try {
    if (!native || readFailed || !document.querySelector('.current')) throw Error("Failed to load native calendar");
    $('holidays').click();
    listHolidays(2027);
    if ($('holidayDates').children.length!==14) throw Error('Missing NSW holidays');
    $('holidayDates').lastElementChild.click();
    if(!document.querySelector('.selected.holiday .off') || !$('dayList').textContent.includes('Boxing Day')) throw Error('Holiday navigation failed');
    $('today').click();
    if (data.items.length===0) {
      $('appearance').value='dark';
      $('appearance').dispatchEvent(new Event('change'));
      $('add').click();
      setKind('deadline');
      $('title').value='Native check 🌇';
      $('editForm').requestSubmit();
      $('pad').value='Notepad check\nSecond line\nThird line';
      $('pad').dispatchEvent(new Event('input'));
      $('pad').focus();
      $('pad').setSelectionRange(15,15);
      document.querySelector('#notes [data-strike]').click();
      $('pad').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',altKey:true}));
      if($('pad').value!=='Second line\nNotepad check\nThird line') throw Error('Move up failed');
      $('expand').click();
      document.querySelector('#bigNote [data-move="1"]').click();
      if($('pad').value!=='Notepad check\nSecond line\nThird line') throw Error('Expanded move failed');
      document.querySelector('#bigNote [data-move="1"]').click();
      if(data.items.length!==1)throw Error('Save failed');
      native.postMessage({action:'passed', stage:'create'});
    } else {
      if(document.querySelector('#notes .struck')?.textContent!=='Second line') throw Error('Strikethrough not restored');
      if ($('appearance').value !== 'dark' || window.initialAppearance !== 'dark' || !document.documentElement.classList.contains('dark')) throw Error('Appearance not restored');
      if ($('dayList').querySelector('strong').textContent!=='Native check 🌇' || $('pad').value!=='Notepad check\nThird line\nSecond line') throw Error('Wrong data after relaunch');
      native.postMessage({action:'passed', stage:'reload'});
    }
  } catch(e) {window.webkit.messageHandlers.daymark.postMessage({action:'failed',error:String(e)})}
},600);
JS
swiftc -module-cache-path .build/Modules "$folder/main.swift" -o "$app/Contents/MacOS/Daymark"
codesign --force --sign - "$app"
"$app/Contents/MacOS/Daymark"
grep -q 'Notepad check' "$folder/calendar.json"
"$app/Contents/MacOS/Daymark"
