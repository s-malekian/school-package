(function () {
  'use strict';

  var loadedScripts = {};

  function loadScriptOnce(url) {
    if (loadedScripts[url]) return loadedScripts[url];
    loadedScripts[url] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () {
        delete loadedScripts[url];
        reject(new Error('خطا در بارگذاری کتابخانه خواندن فایل از اینترنت. اتصال اینترنت را بررسی کنید.'));
      };
      document.head.appendChild(s);
    });
    return loadedScripts[url];
  }

  function toEnDigits(s) {
    if (s === null || s === undefined) return '';
    var fa = '۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩';
    var en = '01234567890123456789';
    var str = String(s);
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var idx = fa.indexOf(str[i]);
      out += idx >= 0 ? en[idx] : str[i];
    }
    return out;
  }

  function normalizePersian(s) {
    return String(s || '')
      .replace(/ي/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/[\u200c\u200f\u200e\ufeff]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeHeaderKey(s) {
    return normalizePersian(toEnDigits(s))
      .toLowerCase()
      .replace(/[\(\)\[\]\{\}\:\-\_\.\/\\،,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanDigitsOnly(s) {
    return toEnDigits(String(s || '')).replace(/[^0-9]/g, '');
  }

  function normalizeNationalId(raw) {
    var d = cleanDigitsOnly(raw);
    if (!d) return '';
    // Excel sometimes strips leading zero from 9-digit Iranian National IDs -> restore leading 0
    if (d.length === 9 && d.charAt(0) !== '9') d = '0' + d;
    if (d.length === 8 && d.charAt(0) !== '9') d = '00' + d;
    return d;
  }

  function normalizeMobile(raw) {
    var d = cleanDigitsOnly(raw);
    if (!d) return '';
    if (d.length === 10 && d.charAt(0) === '9') d = '0' + d;
    if (d.length === 12 && d.indexOf('98') === 0) d = '0' + d.slice(2);
    return d;
  }

  function normalizeGrade(raw) {
    var t = normalizePersian(toEnDigits(raw));
    if (!t) return '';
    if (t.indexOf('دهم') !== -1 || t === '10' || /\b10\b/.test(t)) return 'پایه دهم';
    if (t.indexOf('یازدهم') !== -1 || t === '11' || /\b11\b/.test(t)) return 'پایه یازدهم';
    if (t.indexOf('دوازدهم') !== -1 || t === '12' || /\b12\b/.test(t)) return 'پایه دوازدهم';
    if (t.indexOf('سایر') !== -1) return 'سایر';
    return t;
  }

  function normalizeMajor(raw) {
    var t = normalizePersian(raw);
    if (!t) return '';
    if (t.indexOf('ریاضی') !== -1) return 'ریاضی فیزیک';
    if (t.indexOf('تجربی') !== -1) return 'علوم تجربی';
    if (t.indexOf('انسانی') !== -1) return 'علوم انسانی';
    if (t.indexOf('سایر') !== -1) return 'سایر';
    return t;
  }

  function splitFullName(full) {
    var clean = normalizePersian(full).replace(/^(آقای|خانم|دانش\s*آموز)\s+/i, '').trim();
    if (!clean) return { firstName: '', lastName: '' };
    var parts = clean.split(' ').filter(Boolean);
    if (parts.length === 1) return { firstName: parts[0], lastName: '' };
    if (parts.length === 2) return { firstName: parts[0], lastName: parts[1] };

    // Handle common 2-word Persian given names (محمد رضا، امیر حسین، سید علی، ...)
    var compoundStarts = {
      'محمد': 1, 'امیر': 1, 'سید': 1, 'سیده': 1, 'علی': 1, 'ابو': 1, 'عبد': 1, 'غلام': 1, 'فاطمه': 1, 'زهرا': 1
    };
    if (compoundStarts[parts[0]] && parts.length >= 3) {
      return { firstName: parts[0] + ' ' + parts[1], lastName: parts.slice(2).join(' ') };
    }
    return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
  }

  function mapHeaderToField(headerText) {
    var h = normalizeHeaderKey(headerText);
    if (!h) return '';

    // National ID / Access Code
    if (h.indexOf('کد ملی') !== -1 || h.indexOf('کدملی') !== -1 || h.indexOf('شماره ملی') !== -1 || h.indexOf('شناسه ملی') !== -1 || h.indexOf('کد ورود') !== -1 || h === 'nationalid' || h === 'national id' || h === 'nid' || h === 'code') {
      return 'nationalId';
    }
    // Combined Full Name
    if (h.indexOf('نام و نام خانوادگی') !== -1 || h.indexOf('نام کامل') !== -1 || h.indexOf('اسم و فامیل') !== -1 || h === 'دانش آموز' || h === 'fullname' || h === 'full name') {
      return 'fullName';
    }
    // Last Name (check BEFORE First Name because "نام خانوادگی" contains "نام")
    if (h.indexOf('خانوادگی') !== -1 || h.indexOf('فامیل') !== -1 || h.indexOf('شهرت') !== -1 || h === 'lastname' || h === 'last name' || h === 'surname') {
      return 'lastName';
    }
    // Father Name (check BEFORE First Name because "نام پدر" contains "نام")
    if (h.indexOf('پدر') !== -1 || h.indexOf('فرزند') !== -1 || h === 'father' || h === 'fathername' || h === 'father name') {
      return 'fatherName';
    }
    // School Name (check BEFORE First Name because "نام مدرسه" contains "نام")
    if (h.indexOf('مدرسه') !== -1 || h.indexOf('آموزشگاه') !== -1 || h.indexOf('دبیرستان') !== -1 || h.indexOf('کلاس') !== -1 || h.indexOf('شعبه') !== -1 || h === 'school' || h === 'schoolname') {
      return 'schoolName';
    }
    // First Name
    if (h === 'نام' || h === 'اسم' || h === 'نام دانش آموز' || h === 'نام کوچک' || h === 'firstname' || h === 'first name' || h === 'name') {
      return 'firstName';
    }
    // Birth Date
    if (h.indexOf('تولد') !== -1 || h === 'birthdate' || h === 'birth date' || h === 'dob') {
      return 'birthDate';
    }
    // Grade
    if (h.indexOf('پایه') !== -1 || h.indexOf('مقطع') !== -1 || h === 'grade') {
      return 'grade';
    }
    // Major
    if (h.indexOf('رشته') !== -1 || h === 'major' || h === 'field') {
      return 'major';
    }
    // Parent Mobile (check BEFORE student mobile)
    if (h.indexOf('ولی') !== -1 || h.indexOf('والد') !== -1 || h.indexOf('سرپرست') !== -1 || h.indexOf('مادر') !== -1 || h.indexOf('منزل') !== -1 || h.indexOf('parent') !== -1) {
      return 'parentMobile';
    }
    // Student Mobile
    if (h.indexOf('تماس') !== -1 || h.indexOf('موبایل') !== -1 || h.indexOf('همراه') !== -1 || h.indexOf('تلفن') !== -1 || h.indexOf('شماره') !== -1 || h.indexOf('mobile') !== -1 || h.indexOf('phone') !== -1) {
      return 'studentMobile';
    }
    // Address
    if (h.indexOf('آدرس') !== -1 || h.indexOf('سکونت') !== -1 || h.indexOf('نشانی') !== -1 || h.indexOf('منطقه') !== -1 || h.indexOf('address') !== -1) {
      return 'address';
    }
    // GPA
    if (h.indexOf('معدل') !== -1 || h.indexOf('نمره') !== -1 || h === 'gpa') {
      return 'gpa';
    }
    // Notes
    if (h.indexOf('یادداشت') !== -1 || h.indexOf('توضیح') !== -1 || h.indexOf('ملاحظ') !== -1 || h.indexOf('notes') !== -1) {
      return 'notes';
    }
    // Status
    if (h === 'وضعیت' || h.indexOf('وضعیت کد') !== -1 || h === 'status') {
      return 'is_active';
    }
    return '';
  }

  function finalizeRecord(rec) {
    if (!rec) return null;
    var nid = normalizeNationalId(rec.nationalId || '');
    if (!nid || nid.length < 4 || nid.length > 20) return null;

    var firstName = normalizePersian(rec.firstName || '');
    var lastName = normalizePersian(rec.lastName || '');
    if ((!firstName || !lastName) && rec.fullName) {
      var sp = splitFullName(rec.fullName);
      if (!firstName) firstName = sp.firstName;
      if (!lastName) lastName = sp.lastName;
    }

    var activeVal = true;
    if (rec.is_active === false) activeVal = false;
    else if (typeof rec.is_active === 'string') {
      var st = normalizePersian(rec.is_active);
      if (st.indexOf('مسدود') !== -1 || st.indexOf('غیرفعال') !== -1 || st.indexOf('قفل') !== -1) activeVal = false;
    }

    var bDate = toEnDigits(normalizePersian(rec.birthDate || '')).replace(/[\-\.]/g, '/');
    var gpaClean = toEnDigits(normalizePersian(rec.gpa || ''));

    return {
      nationalId: nid,
      firstName: firstName,
      lastName: lastName,
      fatherName: normalizePersian(rec.fatherName || ''),
      birthDate: bDate === '—' ? '' : bDate,
      schoolName: normalizePersian(rec.schoolName || '').replace(/^—$/, ''),
      grade: normalizeGrade(rec.grade || ''),
      major: normalizeMajor(rec.major || ''),
      studentMobile: normalizeMobile(rec.studentMobile || ''),
      parentMobile: normalizeMobile(rec.parentMobile || ''),
      address: normalizePersian(rec.address || '').replace(/^—$/, ''),
      gpa: gpaClean === '—' ? '' : gpaClean,
      notes: normalizePersian(rec.notes || '').replace(/^—$/, ''),
      is_active: activeVal
    };
  }

  // Parse a 2D array of rows (from Excel, CSV, or HTML/Word tables)
  function extractFromMatrix(rows) {
    if (!rows || !rows.length) return [];

    // Check 1: Single-student vertical Key-Value table (e.g. 2-col or 4-col official dossier table!)
    var kvObj = {};
    var kvHits = 0;
    for (var r = 0; r < Math.min(rows.length, 25); r++) {
      var row = rows[r] || [];
      if (row.length === 2 || row.length === 4) {
        for (var c = 0; c < row.length - 1; c += 2) {
          var fk = mapHeaderToField(row[c]);
          var fv = String(row[c + 1] === undefined || row[c + 1] === null ? '' : row[c + 1]).trim();
          if (fk && fv && fv !== '—') {
            kvObj[fk] = fv;
            kvHits++;
          }
        }
      }
    }

    // Check 2: Find the best horizontal header row within the first 12 rows
    var bestHeaderIdx = -1;
    var bestScore = 0;
    var bestMap = {};

    for (var i = 0; i < Math.min(rows.length, 12); i++) {
      var curRow = rows[i] || [];
      var colMap = {};
      var score = 0;
      var hasNid = false;
      for (var j = 0; j < curRow.length; j++) {
        var f = mapHeaderToField(curRow[j]);
        if (f && !colMap[j]) {
          colMap[j] = f;
          score++;
          if (f === 'nationalId') hasNid = true;
        }
      }
      if (hasNid) score += 2;
      if (score > bestScore && score >= 2) {
        bestScore = score;
        bestHeaderIdx = i;
        bestMap = colMap;
      }
    }

    // If it looks like a single vertical Key-Value dossier (no horizontal table header found, or only 1 record)
    if (bestHeaderIdx === -1 && kvHits >= 2 && kvObj.nationalId) {
      var single = finalizeRecord(kvObj);
      return single ? [single] : [];
    }

    var results = [];
    if (bestHeaderIdx !== -1) {
      for (var ri = bestHeaderIdx + 1; ri < rows.length; ri++) {
        var dRow = rows[ri] || [];
        var rec = {};
        var anyVal = false;
        for (var ci in bestMap) {
          if (!Object.prototype.hasOwnProperty.call(bestMap, ci)) continue;
          var fieldName = bestMap[ci];
          var cellVal = dRow[Number(ci)];
          if (cellVal !== undefined && cellVal !== null && String(cellVal).trim() !== '') {
            rec[fieldName] = String(cellVal).trim();
            anyVal = true;
          }
        }
        if (anyVal) {
          var fin = finalizeRecord(rec);
          if (fin) results.push(fin);
        }
      }
    }

    // Fallback: Headerless table (e.g. col0=Name, col1=LastName, col2=NationalID)
    if (!results.length) {
      for (var fr = 0; fr < rows.length; fr++) {
        var lineText = (rows[fr] || []).join(' | ');
        var parsed = extractRecordFromFreeLine(lineText);
        if (parsed) results.push(parsed);
      }
    }

    // If still nothing but vertical KV had a student, return it
    if (!results.length && kvHits >= 2 && kvObj.nationalId) {
      var s2 = finalizeRecord(kvObj);
      if (s2) results.push(s2);
    }
    return results;
  }

  function extractRecordFromFreeLine(line) {
    var txt = normalizePersian(toEnDigits(line));
    if (!txt || txt.length < 5) return null;

    var rec = {};
    // Extract mobile numbers first (09xxxxxxxxx) so they are never mistaken for National IDs
    var mobMatches = txt.match(/\b0?9\d{9}\b/g) || [];
    if (mobMatches.length >= 1) rec.studentMobile = normalizeMobile(mobMatches[0]);
    if (mobMatches.length >= 2) rec.parentMobile = normalizeMobile(mobMatches[1]);
    var stripped = txt.replace(/\b0?9\d{9}\b/g, ' ');

    // Extract Jalali birth date (13xx/xx/xx or 14xx/xx/xx)
    var bMatch = stripped.match(/\b(1[34]\d{2}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})\b/);
    if (bMatch) {
      rec.birthDate = bMatch[1];
      stripped = stripped.replace(bMatch[0], ' ');
    }

    // Extract Grade & Major if present
    if (stripped.indexOf('دهم') !== -1) { rec.grade = 'پایه دهم'; stripped = stripped.replace(/پایه\s*دهم|دهم/g, ' '); }
    else if (stripped.indexOf('یازدهم') !== -1) { rec.grade = 'پایه یازدهم'; stripped = stripped.replace(/پایه\s*یازدهم|یازدهم/g, ' '); }
    else if (stripped.indexOf('دوازدهم') !== -1) { rec.grade = 'پایه دوازدهم'; stripped = stripped.replace(/پایه\s*دوازدهم|دوازدهم/g, ' '); }

    if (stripped.indexOf('ریاضی') !== -1) { rec.major = 'ریاضی فیزیک'; stripped = stripped.replace(/ریاضی\s*فیزیک|ریاضی/g, ' '); }
    else if (stripped.indexOf('تجربی') !== -1) { rec.major = 'علوم تجربی'; stripped = stripped.replace(/علوم\s*تجربی|تجربی/g, ' '); }
    else if (stripped.indexOf('انسانی') !== -1) { rec.major = 'علوم انسانی'; stripped = stripped.replace(/علوم\s*انسانی|انسانی/g, ' '); }

    // Find National ID (prefer 10-digit, fallback 6-10 digits, avoid short row numbers 1..999)
    var idMatches = stripped.match(/\b\d{6,10}\b/g) || [];
    if (!idMatches.length) return null;
    // Prefer 10-digit match first
    var chosenId = idMatches[0];
    for (var i = 0; i < idMatches.length; i++) {
      if (idMatches[i].length === 10) { chosenId = idMatches[i]; break; }
    }
    rec.nationalId = chosenId;
    stripped = stripped.replace(chosenId, ' ');

    // Remaining Persian words -> Name
    var persianChunks = stripped.match(/[\u0600-\u06FF]+/g) || [];
    var stopWords = { 'ردیف': 1, 'کد': 1, 'ملی': 1, 'نام': 1, 'خانوادگی': 1, 'پایه': 1, 'رشته': 1, 'فعال': 1, 'مسدود': 1, 'پدر': 1, 'تلفن': 1, 'موبایل': 1, 'شماره': 1 };
    var nameWords = [];
    for (var w = 0; w < persianChunks.length; w++) {
      if (!stopWords[persianChunks[w]]) nameWords.push(persianChunks[w]);
    }
    if (nameWords.length) {
      rec.fullName = nameWords.slice(0, 4).join(' ');
    }
    return finalizeRecord(rec);
  }

  // Parse free text (from PDF, Word paragraphs, or TXT) supporting both Key-Value forms and line lists!
  function extractFromTextLines(lines) {
    var cleanLines = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = normalizePersian(lines[i]);
      if (ln) cleanLines.push(ln);
    }
    if (!cleanLines.length) return [];

    // Try 1: Key-Value form detection (supports 1 or multiple records separated by blank/repeated nationalId)
    var kvRecords = [];
    var curKv = {};
    var curKvCount = 0;
    for (var k = 0; k < cleanLines.length; k++) {
      var kvMatch = cleanLines[k].match(/^([^:：=]{2,35})[:：=]\s*(.+)$/);
      if (kvMatch) {
        var fKey = mapHeaderToField(kvMatch[1]);
        var fVal = kvMatch[2].trim();
        if (fKey && fVal) {
          if (fKey === 'nationalId' && curKv.nationalId) {
            var doneRec = finalizeRecord(curKv);
            if (doneRec) kvRecords.push(doneRec);
            curKv = {};
            curKvCount = 0;
          }
          curKv[fKey] = fVal;
          curKvCount++;
        }
      }
    }
    if (curKvCount >= 2 && curKv.nationalId) {
      var lastRec = finalizeRecord(curKv);
      if (lastRec) kvRecords.push(lastRec);
    }
    if (kvRecords.length > 0) return kvRecords;

    // Try 2: Tab/comma/semicolon/pipe separated table
    var delimRows = [];
    for (var d = 0; d < cleanLines.length; d++) {
      if (cleanLines[d].indexOf('\t') !== -1) delimRows.push(cleanLines[d].split('\t'));
      else if (cleanLines[d].indexOf('|') !== -1) delimRows.push(cleanLines[d].split('|'));
      else if (cleanLines[d].indexOf(';') !== -1) delimRows.push(cleanLines[d].split(';'));
      else if (cleanLines[d].indexOf(',') !== -1) delimRows.push(cleanLines[d].split(','));
    }
    if (delimRows.length >= 2) {
      var tabRes = extractFromMatrix(delimRows);
      if (tabRes.length > 0) return tabRes;
    }

    // Try 3: Line-by-line smart student extractor
    var listRes = [];
    for (var r = 0; r < cleanLines.length; r++) {
      var item = extractRecordFromFreeLine(cleanLines[r]);
      if (item) listRes.push(item);
    }
    return listRes;
  }

  function parseHtmlTables(htmlStr) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(htmlStr, 'text/html');
    var tables = doc.querySelectorAll('table');
    var allResults = [];
    for (var t = 0; t < tables.length; t++) {
      var trs = tables[t].querySelectorAll('tr');
      var matrix = [];
      for (var r = 0; r < trs.length; r++) {
        var cells = trs[r].querySelectorAll('th, td');
        var rowArr = [];
        for (var c = 0; c < cells.length; c++) {
          rowArr.push(normalizePersian(cells[c].textContent || ''));
        }
        if (rowArr.length) matrix.push(rowArr);
      }
      var extracted = extractFromMatrix(matrix);
      for (var e = 0; e < extracted.length; e++) allResults.push(extracted[e]);
    }
    if (!allResults.length) {
      var rawText = (doc.body && doc.body.innerText) ? doc.body.innerText : (doc.body ? doc.body.textContent : '');
      allResults = extractFromTextLines(String(rawText || '').split(/\r?\n/));
    }
    return allResults;
  }

  function parseCsvText(csvStr) {
    var lines = String(csvStr || '').replace(/^\uFEFF/, '').split(/\r?\n/);
    var matrix = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].trim();
      if (!ln) continue;
      // Detect delimiter
      var sep = ln.indexOf('\t') !== -1 ? '\t' : (ln.indexOf(';') !== -1 ? ';' : ',');
      var cells = [];
      var cur = '';
      var inQ = false;
      for (var c = 0; c < ln.length; c++) {
        var ch = ln[c];
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === sep && !inQ) { cells.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      cells.push(cur.trim());
      matrix.push(cells);
    }
    return extractFromMatrix(matrix);
  }

  function deduplicateRecords(list) {
    var seen = {};
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || !r.nationalId) continue;
      if (seen[r.nationalId]) continue;
      seen[r.nationalId] = true;
      out.push(r);
    }
    return out;
  }

  function readFileAsArrayBuffer(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (e) { resolve(e.target.result); };
      reader.onerror = function () { reject(new Error('خطا در خواندن فایل انتخاب‌شده.')); };
      reader.readAsArrayBuffer(file);
    });
  }

  function readFileAsText(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (e) { resolve(String(e.target.result || '')); };
      reader.onerror = function () { reject(new Error('خطا در خواندن فایل متنی.')); };
      reader.readAsText(file, 'UTF-8');
    });
  }

  function parseExcelFile(file) {
    // Check if this .xls is actually an HTML table (e.g. exported by our portal!)
    return readFileAsArrayBuffer(file).then(function (buf) {
      var headBytes = new Uint8Array(buf.slice(0, 512));
      var headText = '';
      for (var i = 0; i < headBytes.length; i++) headText += String.fromCharCode(headBytes[i]);
      if (/<html|<table|<!doctype/i.test(headText)) {
        return readFileAsText(file).then(function (txt) {
          return deduplicateRecords(parseHtmlTables(txt));
        });
      }

      return loadScriptOnce('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js').then(function () {
        if (!window.XLSX) throw new Error('کتابخانه خواندن اکسل بارگذاری نشد.');
        var wb = window.XLSX.read(buf, { type: 'array' });
        var all = [];
        for (var s = 0; s < wb.SheetNames.length; s++) {
          var ws = wb.Sheets[wb.SheetNames[s]];
          var matrix = window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
          var rows = extractFromMatrix(matrix);
          for (var r = 0; r < rows.length; r++) all.push(rows[r]);
        }
        return deduplicateRecords(all);
      });
    });
  }

  function parseWordFile(file) {
    return readFileAsArrayBuffer(file).then(function (buf) {
      var headBytes = new Uint8Array(buf.slice(0, 512));
      var headText = '';
      for (var i = 0; i < headBytes.length; i++) headText += String.fromCharCode(headBytes[i]);

      // HTML-based .doc (like our portal's Word export!)
      if (/<html|<table|<!doctype/i.test(headText)) {
        return readFileAsText(file).then(function (txt) {
          return deduplicateRecords(parseHtmlTables(txt));
        });
      }

      // Modern .docx (ZIP signature PK)
      if (headBytes.length >= 2 && headBytes[0] === 0x50 && headBytes[1] === 0x4B) {
        return loadScriptOnce('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js').then(function () {
          if (!window.mammoth) throw new Error('کتابخانه خواندن فایل ورد بارگذاری نشد.');
          return window.mammoth.convertToHtml({ arrayBuffer: buf }).then(function (res) {
            var htmlOut = (res && res.value) ? res.value : '';
            var fromTables = parseHtmlTables(htmlOut);
            if (fromTables.length) return deduplicateRecords(fromTables);
            return window.mammoth.extractRawText({ arrayBuffer: buf }).then(function (rawRes) {
              return deduplicateRecords(extractFromTextLines(String((rawRes && rawRes.value) || '').split(/\r?\n/)));
            });
          });
        });
      }

      throw new Error('فرمت قدیمی باینری .doc پشتیبانی نمی‌شود؛ لطفاً فایل را در Word با فرمت .docx ذخیره و دوباره آپلود کنید.');
    });
  }

  function parsePdfFile(file) {
    return readFileAsArrayBuffer(file).then(function (buf) {
      return loadScriptOnce('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js').then(function () {
        var lib = window.pdfjsLib;
        if (!lib) throw new Error('کتابخانه خواندن PDF بارگذاری نشد.');
        lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
        return lib.getDocument({ data: new Uint8Array(buf) }).promise.then(function (pdf) {
          var pagePromises = [];
          for (var p = 1; p <= pdf.numPages; p++) {
            pagePromises.push(pdf.getPage(p).then(function (page) {
              return page.getTextContent().then(function (tc) {
                // Group text fragments by visual Y coordinate into lines (RTL right-to-left sort)
                var lineMap = [];
                var items = tc.items || [];
                for (var i = 0; i < items.length; i++) {
                  var it = items[i];
                  var str = String(it.str || '').trim();
                  if (!str) continue;
                  var x = (it.transform && it.transform[4]) || 0;
                  var y = (it.transform && it.transform[5]) || 0;
                  var placed = false;
                  for (var l = 0; l < lineMap.length; l++) {
                    if (Math.abs(lineMap[l].y - y) <= 5) {
                      lineMap[l].items.push({ x: x, str: str });
                      placed = true;
                      break;
                    }
                  }
                  if (!placed) lineMap.push({ y: y, items: [{ x: x, str: str }] });
                }
                // Sort lines top-to-bottom (higher Y first in PDF space)
                lineMap.sort(function (a, b) { return b.y - a.y; });
                var pageLines = [];
                for (var m = 0; m < lineMap.length; m++) {
                  // Sort items right-to-left for Persian reading order
                  lineMap[m].items.sort(function (a, b) { return b.x - a.x; });
                  var joined = [];
                  for (var q = 0; q < lineMap[m].items.length; q++) joined.push(lineMap[m].items[q].str);
                  pageLines.push(joined.join(' '));
                }
                return pageLines;
              });
            }));
          }
          return Promise.all(pagePromises).then(function (allPages) {
            var lines = [];
            for (var a = 0; a < allPages.length; a++) {
              for (var b = 0; b < allPages[a].length; b++) lines.push(allPages[a][b]);
            }
            return deduplicateRecords(extractFromTextLines(lines));
          });
        });
      });
    });
  }

  window.SMStudentImporter = {
    parseFile: function (file) {
      if (!file) return Promise.reject(new Error('فایلی انتخاب نشده است.'));
      var name = String(file.name || '').toLowerCase();
      if (/\.xlsx$|\.xls$/i.test(name)) return parseExcelFile(file);
      if (/\.docx$|\.doc$/i.test(name)) return parseWordFile(file);
      if (/\.pdf$/i.test(name)) return parsePdfFile(file);
      if (/\.csv$/i.test(name)) {
        return readFileAsText(file).then(function (txt) { return deduplicateRecords(parseCsvText(txt)); });
      }
      if (/\.txt$|\.html$|\.htm$/i.test(name)) {
        return readFileAsText(file).then(function (txt) {
          if (/<table/i.test(txt)) return deduplicateRecords(parseHtmlTables(txt));
          return deduplicateRecords(extractFromTextLines(txt.split(/\r?\n/)));
        });
      }
      return Promise.reject(new Error('فرمت فایل پشتیبانی نمی‌شود. از فایل‌های اکسل (.xlsx/.xls/.csv)، ورد (.docx/.doc) یا پی‌دی‌اف (.pdf) استفاده کنید.'));
    },

    buildSampleExcelHtml: function () {
      return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" lang="fa" dir="rtl"><head><meta charset="UTF-8">' +
        '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>نمونه ورود دانش‌آموزان</x:Name><x:WorksheetOptions><x:DisplayRightToLeft/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->' +
        '<style>body{font-family:"B Nazanin",Tahoma,sans-serif;direction:rtl}table{border-collapse:collapse}th,td{border:1px solid #94a3b8;padding:6px 9px;text-align:right;font-size:12pt}th{background:#1e1b4b;color:#fff;font-weight:bold}</style></head><body>' +
        '<table><thead><tr>' +
          '<th>کد ملی</th><th>نام</th><th>نام خانوادگی</th><th>نام پدر</th><th>تاریخ تولد</th><th>نام مدرسه</th><th>پایه</th><th>رشته</th><th>تماس دانش‌آموز</th><th>تماس ولی</th><th>محل سکونت</th><th>معدل</th><th>یادداشت</th>' +
        '</tr></thead><tbody>' +
          '<tr><td style="mso-number-format:\'\\@\'">0012345678</td><td>علی</td><td>رضایی</td><td>محمد</td><td>1388/05/15</td><td>دبیرستان میرداماد</td><td>پایه دهم</td><td>ریاضی فیزیک</td><td style="mso-number-format:\'\\@\'">09121112233</td><td style="mso-number-format:\'\\@\'">09124445566</td><td>تهران، منطقه ۳</td><td>19.25</td><td>نمونه ردیف اول</td></tr>' +
          '<tr><td style="mso-number-format:\'\\@\'">0087654321</td><td>پارسا</td><td>احمدی</td><td>حسین</td><td>1387/09/20</td><td>دبیرستان شهید بهشتی</td><td>پایه یازدهم</td><td>علوم تجربی</td><td style="mso-number-format:\'\\@\'">09127778899</td><td style="mso-number-format:\'\\@\'">09123334455</td><td>تهران، منطقه ۲</td><td>18.90</td><td>نمونه ردیف دوم</td></tr>' +
        '</tbody></table></body></html>';
    }
  };
})();
