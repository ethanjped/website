(function (root) {
  "use strict";

  var KM_PER_MILE = 1.609344;
  var METERS_PER_MILE = 1609.344;
  var FEET_PER_METER = 3.280839895;
  // Calibrated from Jones & Doust (1996) / Pugh (1970) so outdoor air drag
  // equals ~1% treadmill incline at ~3.75 m/s (7:09/mi), scaling with v^2.
  var AIR_DRAG_K = 0.144;

  var RACE_DISTANCES = [
    { id: "400m", label: "400m", km: 0.4 },
    { id: "800m", label: "800m", km: 0.8 },
    { id: "1k", label: "1 km", km: 1.0 },
    { id: "1mi", label: "1 mile", km: KM_PER_MILE },
    { id: "5k", label: "5km", km: 5.0 },
    { id: "10k", label: "10km", km: 10.0 },
    { id: "10mi", label: "10 mile", km: 10 * KM_PER_MILE },
    { id: "half", label: "Half Marathon", km: 21.0975 },
    { id: "30k", label: "30km", km: 30 * KM_PER_MILE},
    { id: "marathon", label: "Marathon", km: 42.195 }
  ];

  var INCLINE_PRESETS = [0, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12];

  function formatDuration(totalSeconds) {
    if (!isFinite(totalSeconds) || totalSeconds <= 0) {
      return "—";
    }
    var rounded = Math.round(totalSeconds);
    var hours = Math.floor(rounded / 3600);
    var minutes = Math.floor((rounded % 3600) / 60);
    var seconds = rounded % 60;
    var secStr = seconds < 10 ? "0" + seconds : String(seconds);
    if (hours > 0) {
      var minStr = minutes < 10 ? "0" + minutes : String(minutes);
      return hours + ":" + minStr + ":" + secStr;
    }
    return minutes + ":" + secStr;
  }

  function splitMinutesSeconds(totalSeconds) {
    if (!isFinite(totalSeconds) || totalSeconds <= 0) {
      return { min: 0, sec: 0 };
    }
    var rounded = Math.round(totalSeconds);
    return {
      min: Math.floor(rounded / 60),
      sec: rounded % 60
    };
  }

  function secPerMileToSecPerKm(secPerMile) {
    return secPerMile / KM_PER_MILE;
  }

  function secPerKmToSecPerMile(secPerKm) {
    return secPerKm * KM_PER_MILE;
  }

  function secPerMileToMph(secPerMile) {
    return secPerMile > 0 ? 3600 / secPerMile : 0;
  }

  function mphToSecPerMile(mph) {
    return mph > 0 ? 3600 / mph : 0;
  }

  function secPerKmToKmh(secPerKm) {
    return secPerKm > 0 ? 3600 / secPerKm : 0;
  }

  function kmhToSecPerKm(kmh) {
    return kmh > 0 ? 3600 / kmh : 0;
  }

  function mphToMPerMin(mph) {
    return (mph * METERS_PER_MILE) / 60;
  }

  function mPerMinToMph(mPerMin) {
    return (mPerMin * 60) / METERS_PER_MILE;
  }

  function kmhToMPerMin(kmh) {
    return (kmh * 1000) / 60;
  }

  function mPerMinToKmh(mPerMin) {
    return (mPerMin * 60) / 1000;
  }

  function treadmillToOutdoor(opts) {
    var mPerMin = opts.mPerMin;
    var gradePct = opts.gradePct;
    var includeAir = Boolean(opts.includeAirResistance);

    if (!isFinite(mPerMin) || mPerMin <= 0 || !isFinite(gradePct)) {
      return { outMPerMin: 0, vo2Gross: 0, mets: 0 };
    }

    var G = gradePct / 100;
    var vo2NetTm = 0.2 * mPerMin + 0.9 * mPerMin * G;
    if (vo2NetTm <= 0) {
      return { outMPerMin: 0, vo2Gross: 3.5, mets: 1 };
    }

    var outMPerMin;
    if (includeAir) {
      var a = AIR_DRAG_K / 3600;
      var b = 0.2;
      var c = vo2NetTm;
      outMPerMin = (-b + Math.sqrt(b * b + 4 * a * c)) / (2 * a);
    } else {
      outMPerMin = vo2NetTm / 0.2;
    }

    var vo2Gross = 3.5 + vo2NetTm;
    return {
      outMPerMin: outMPerMin,
      vo2Gross: vo2Gross,
      mets: vo2Gross / 3.5
    };
  }

  function outdoorToTreadmill(opts) {
    var outMPerMin = opts.outMPerMin;
    var gradePct = opts.gradePct;
    var includeAir = Boolean(opts.includeAirResistance);

    if (!isFinite(outMPerMin) || outMPerMin <= 0 || !isFinite(gradePct)) {
      return { tmMPerMin: 0, vo2Gross: 0, mets: 0 };
    }

    var G = gradePct / 100;
    var denom = 0.2 + 0.9 * G;
    var airCost = includeAir ? AIR_DRAG_K * Math.pow(outMPerMin / 60, 2) : 0;
    var vo2NetOut = 0.2 * outMPerMin + airCost;
    var tmMPerMin = denom > 0 ? vo2NetOut / denom : 0;
    var vo2Gross = 3.5 + vo2NetOut;

    return {
      tmMPerMin: tmMPerMin,
      vo2Gross: vo2Gross,
      mets: vo2Gross / 3.5
    };
  }

  var api = {
    KM_PER_MILE: KM_PER_MILE,
    RACE_DISTANCES: RACE_DISTANCES,
    INCLINE_PRESETS: INCLINE_PRESETS,
    formatDuration: formatDuration,
    splitMinutesSeconds: splitMinutesSeconds,
    secPerMileToSecPerKm: secPerMileToSecPerKm,
    secPerKmToSecPerMile: secPerKmToSecPerMile,
    secPerMileToMph: secPerMileToMph,
    mphToSecPerMile: mphToSecPerMile,
    secPerKmToKmh: secPerKmToKmh,
    kmhToSecPerKm: kmhToSecPerKm,
    mphToMPerMin: mphToMPerMin,
    mPerMinToMph: mPerMinToMph,
    kmhToMPerMin: kmhToMPerMin,
    mPerMinToKmh: mPerMinToKmh,
    treadmillToOutdoor: treadmillToOutdoor,
    outdoorToTreadmill: outdoorToTreadmill
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.RunningTools = api;

  if (typeof document === "undefined") {
    return;
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTabs();
    initPaceTool();
    initTreadmillTool();
  });

  function $(id) {
    return document.getElementById(id);
  }

  function numVal(el, fallback) {
    var v = parseFloat(el.value);
    return isFinite(v) ? v : fallback;
  }

  function intVal(el, fallback) {
    var v = parseInt(el.value, 10);
    return isFinite(v) ? v : fallback;
  }

  function initTabs() {
    var tabs = document.querySelectorAll(".tool-tab");
    var panels = document.querySelectorAll(".tool-panel");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var target = tab.getAttribute("data-tab");
        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        panels.forEach(function (p) {
          p.classList.toggle("active", p.id === "panel-" + target);
        });
      });
    });
  }

  function initPaceTool() {
    var miMin = $("pace-mi-min");
    var miSec = $("pace-mi-sec");
    var kmMin = $("pace-km-min");
    var kmSec = $("pace-km-sec");
    var mphInput = $("pace-mph");
    var kmhInput = $("pace-kmh");

    var raceSelect = $("race-dist-select");
    var raceH = $("race-time-h");
    var raceM = $("race-time-m");
    var raceS = $("race-time-s");

    var customDist = $("custom-dist-val");
    var customUnit = $("custom-dist-unit");
    var customTimeOut = $("custom-dist-time");
    var splitsBody = $("pace-splits-body");

    if (!miMin || !splitsBody) {
      return;
    }

    var currentSecPerMile = 480; // Default 8:00 / mi

    function renderPaceUI(source) {
      var secPerKm = secPerMileToSecPerKm(currentSecPerMile);
      var mph = secPerMileToMph(currentSecPerMile);
      var kmh = secPerKmToKmh(secPerKm);

      if (source !== "mi") {
        var miParts = splitMinutesSeconds(currentSecPerMile);
        miMin.value = miParts.min;
        miSec.value = miParts.sec < 10 ? "0" + miParts.sec : miParts.sec;
      }
      if (source !== "km") {
        var kmParts = splitMinutesSeconds(secPerKm);
        kmMin.value = kmParts.min;
        kmSec.value = kmParts.sec < 10 ? "0" + kmParts.sec : kmParts.sec;
      }
      if (source !== "mph") {
        mphInput.value = mph > 0 ? mph.toFixed(2) : "";
      }
      if (source !== "kmh") {
        kmhInput.value = kmh > 0 ? kmh.toFixed(2) : "";
      }
      if (source !== "race") {
        var selectedKm = parseFloat(raceSelect.value) || 5;
        var totalRaceSec = Math.round(selectedKm * secPerKm);
        var h = Math.floor(totalRaceSec / 3600);
        var m = Math.floor((totalRaceSec % 3600) / 60);
        var s = totalRaceSec % 60;
        raceH.value = h;
        raceM.value = m < 10 ? "0" + m : m;
        raceS.value = s < 10 ? "0" + s : s;
      }

      $("stat-pace-mi").textContent = formatDuration(currentSecPerMile) + " /mi";
      $("stat-pace-km").textContent = formatDuration(secPerKm) + " /km";
      $("stat-speed-mph").textContent = mph.toFixed(2) + " mph";
      $("stat-speed-kmh").textContent = kmh.toFixed(2) + " km/h";

      splitsBody.innerHTML = "";
      RACE_DISTANCES.forEach(function (d) {
        var tr = document.createElement("tr");
        var timeSec = d.km * secPerKm;
        tr.innerHTML =
          "<td>" + d.label + "</td>" +
          "<td class=\"num\">" + d.km.toFixed(d.km < 1 ? 1 : 2) + " km</td>" +
          "<td class=\"num\"><strong>" + formatDuration(timeSec) + "</strong></td>";
        splitsBody.appendChild(tr);
      });

      updateCustomDistance(secPerKm);
    }

    function updateCustomDistance(secPerKm) {
      var val = numVal(customDist, 0);
      var distKm = customUnit.value === "mi" ? val * KM_PER_MILE : val;
      customTimeOut.textContent = distKm > 0 ? formatDuration(distKm * secPerKm) : "—";
    }

    function onMiChange() {
      var total = intVal(miMin, 0) * 60 + intVal(miSec, 0);
      if (total > 0) {
        currentSecPerMile = total;
        renderPaceUI("mi");
      }
    }

    function onKmChange() {
      var total = intVal(kmMin, 0) * 60 + intVal(kmSec, 0);
      if (total > 0) {
        currentSecPerMile = secPerKmToSecPerMile(total);
        renderPaceUI("km");
      }
    }

    function onMphChange() {
      var mph = numVal(mphInput, 0);
      if (mph > 0) {
        currentSecPerMile = mphToSecPerMile(mph);
        renderPaceUI("mph");
      }
    }

    function onKmhChange() {
      var kmh = numVal(kmhInput, 0);
      if (kmh > 0) {
        currentSecPerMile = secPerKmToSecPerMile(kmhToSecPerKm(kmh));
        renderPaceUI("kmh");
      }
    }

    function onRaceChange() {
      var distKm = parseFloat(raceSelect.value) || 5;
      var totalSec = intVal(raceH, 0) * 3600 + intVal(raceM, 0) * 60 + intVal(raceS, 0);
      if (totalSec > 0 && distKm > 0) {
        currentSecPerMile = secPerKmToSecPerMile(totalSec / distKm);
        renderPaceUI("race");
      }
    }

    miMin.addEventListener("input", onMiChange);
    miSec.addEventListener("input", onMiChange);
    kmMin.addEventListener("input", onKmChange);
    kmSec.addEventListener("input", onKmChange);
    mphInput.addEventListener("input", onMphChange);
    kmhInput.addEventListener("input", onKmhChange);

    raceSelect.addEventListener("change", onRaceChange);
    raceH.addEventListener("input", onRaceChange);
    raceM.addEventListener("input", onRaceChange);
    raceS.addEventListener("input", onRaceChange);

    customDist.addEventListener("input", function () {
      updateCustomDistance(secPerMileToSecPerKm(currentSecPerMile));
    });
    customUnit.addEventListener("change", function () {
      updateCustomDistance(secPerMileToSecPerKm(currentSecPerMile));
    });

    renderPaceUI("init");
  }

  function initTreadmillTool() {
    var modeBtns = document.querySelectorAll(".tm-mode-btn");
    var speedInput = $("tm-speed");
    var speedUnit = $("tm-speed-unit");
    var paceMin = $("tm-pace-min");
    var paceSec = $("tm-pace-sec");
    var paceUnit = $("tm-pace-unit");
    var inclineInput = $("tm-incline");
    var airToggle = $("tm-air-resistance");
    var durationInput = $("tm-duration");
    var weightInput = $("tm-weight");
    var weightUnit = $("tm-weight-unit");
    var inclineBtns = document.querySelectorAll(".tm-incline-btn");
    var tableBody = $("tm-incline-table-body");

    if (!speedInput || !tableBody) {
      return;
    }

    var mode = "tm-to-out"; // or "out-to-tm"
    var currentMph = 7.5; // 8:00/mi

    function syncSpeedAndPace(source) {
      if (source === "speed") {
        var s = numVal(speedInput, 0);
        if (s <= 0) return false;
        currentMph = speedUnit.value === "kmh" ? s / KM_PER_MILE : s;
      } else if (source === "pace") {
        var totalSec = intVal(paceMin, 0) * 60 + intVal(paceSec, 0);
        if (totalSec <= 0) return false;
        var secPerMile = paceUnit.value === "km" ? secPerKmToSecPerMile(totalSec) : totalSec;
        currentMph = mphToSecPerMile(secPerMile) > 0 ? secPerMileToMph(secPerMile) : 0;
      }

      if (source !== "speed") {
        var displaySpeed = speedUnit.value === "kmh" ? currentMph * KM_PER_MILE : currentMph;
        speedInput.value = displaySpeed.toFixed(1);
      }
      if (source !== "pace") {
        var secPerUnit = paceUnit.value === "km"
          ? secPerMileToSecPerKm(mphToSecPerMile(currentMph))
          : mphToSecPerMile(currentMph);
        var parts = splitMinutesSeconds(secPerUnit);
        paceMin.value = parts.min;
        paceSec.value = parts.sec < 10 ? "0" + parts.sec : parts.sec;
      }
      return true;
    }

    function renderTreadmill() {
      var gradePct = numVal(inclineInput, 0);
      var includeAir = airToggle.checked;
      var durationMin = numVal(durationInput, 0);
      var weightVal = numVal(weightInput, 0);
      var weightKg = weightUnit.value === "lbs" ? weightVal * 0.45359237 : weightVal;

      var inputMPerMin = mphToMPerMin(currentMph);

      inclineBtns.forEach(function (btn) {
        var val = parseFloat(btn.getAttribute("data-incline"));
        btn.classList.toggle("active", Math.abs(val - gradePct) < 0.01);
      });

      var primaryLabel = $("tm-primary-label");
      var primaryVal = $("tm-primary-val");
      var primarySub = $("tm-primary-sub");
      var secondaryLabel = $("tm-secondary-label");
      var secondaryVal = $("tm-secondary-val");
      var secondarySub = $("tm-secondary-sub");

      var tmMPerMin;
      var vo2Gross;
      var mets;

      if (mode === "tm-to-out") {
        var res = treadmillToOutdoor({
          mPerMin: inputMPerMin,
          gradePct: gradePct,
          includeAirResistance: includeAir
        });
        tmMPerMin = inputMPerMin;
        vo2Gross = res.vo2Gross;
        mets = res.mets;

        var outMph = mPerMinToMph(res.outMPerMin);
        var outKmh = mPerMinToKmh(res.outMPerMin);
        var outSecMi = mphToSecPerMile(outMph);
        var outSecKm = secPerMileToSecPerKm(outSecMi);

        primaryLabel.textContent = "Equivalent Outdoor Pace";
        primaryVal.textContent = formatDuration(outSecMi) + " /mi";
        primarySub.textContent = formatDuration(outSecKm) + " /km • " + outMph.toFixed(2) + " mph (" + outKmh.toFixed(1) + " km/h)";

        var tmSecMi = mphToSecPerMile(currentMph);
        var tmSecKm = secPerMileToSecPerKm(tmSecMi);
        secondaryLabel.textContent = "Treadmill Belt Pace (" + gradePct.toFixed(1) + "%)";
        secondaryVal.textContent = formatDuration(tmSecMi) + " /mi";
        secondarySub.textContent = formatDuration(tmSecKm) + " /km • " + currentMph.toFixed(1) + " mph";
      } else {
        var resOut = outdoorToTreadmill({
          outMPerMin: inputMPerMin,
          gradePct: gradePct,
          includeAirResistance: includeAir
        });
        tmMPerMin = resOut.tmMPerMin;
        vo2Gross = resOut.vo2Gross;
        mets = resOut.mets;

        var tmMph = mPerMinToMph(tmMPerMin);
        var tmKmh = mPerMinToKmh(tmMPerMin);
        var tmSecMi2 = mphToSecPerMile(tmMph);
        var tmSecKm2 = secPerMileToSecPerKm(tmSecMi2);

        primaryLabel.textContent = "Set Treadmill Speed (" + gradePct.toFixed(1) + "%)";
        primaryVal.textContent = tmMph.toFixed(1) + " mph";
        primarySub.textContent = tmKmh.toFixed(1) + " km/h • " + formatDuration(tmSecMi2) + " /mi (" + formatDuration(tmSecKm2) + " /km)";

        var outSecMi2 = mphToSecPerMile(currentMph);
        var outSecKm2 = secPerMileToSecPerKm(outSecMi2);
        secondaryLabel.textContent = "Target Outdoor Pace";
        secondaryVal.textContent = formatDuration(outSecMi2) + " /mi";
        secondarySub.textContent = formatDuration(outSecKm2) + " /km • " + currentMph.toFixed(2) + " mph";
      }

      $("tm-stat-mets").textContent = mets.toFixed(1) + " METs";
      $("tm-stat-vo2").textContent = "VO₂: " + vo2Gross.toFixed(1) + " ml/kg/min";

      if (durationMin > 0 && tmMPerMin > 0) {
        var distKm = (tmMPerMin * durationMin) / 1000;
        var distMi = distKm / KM_PER_MILE;
        var elevM = tmMPerMin * durationMin * Math.max(0, gradePct / 100);
        var elevFt = elevM * FEET_PER_METER;
        var kcal = weightKg > 0 ? ((vo2Gross * weightKg) / 200) * durationMin : 0;

        $("tm-stat-session").textContent = distMi.toFixed(2) + " mi / " + distKm.toFixed(2) + " km";
        $("tm-stat-session-sub").textContent =
          "Climb: " + Math.round(elevFt) + " ft (" + Math.round(elevM) + " m)" +
          (kcal > 0 ? " • ~" + Math.round(kcal) + " kcal" : "");
      } else {
        $("tm-stat-session").textContent = "—";
        $("tm-stat-session-sub").textContent = "Enter duration & weight above";
      }

      // Build incline comparison table
      $("tm-table-col-header").textContent =
        mode === "tm-to-out" ? "Equivalent Outdoor Pace" : "Required Treadmill Speed";

      tableBody.innerHTML = "";
      INCLINE_PRESETS.forEach(function (inc) {
        var tr = document.createElement("tr");
        if (Math.abs(inc - gradePct) < 0.01) {
          tr.classList.add("is-selected");
        }

        if (mode === "tm-to-out") {
          var rowRes = treadmillToOutdoor({
            mPerMin: inputMPerMin,
            gradePct: inc,
            includeAirResistance: includeAir
          });
          var rMph = mPerMinToMph(rowRes.outMPerMin);
          var rSecMi = mphToSecPerMile(rMph);
          var rSecKm = secPerMileToSecPerKm(rSecMi);
          tr.innerHTML =
            "<td class=\"num\">" + inc.toFixed(1) + "%</td>" +
            "<td class=\"num\"><strong>" + formatDuration(rSecMi) + " /mi</strong></td>" +
            "<td class=\"num\">" + formatDuration(rSecKm) + " /km</td>" +
            "<td class=\"num\">" + rMph.toFixed(2) + " mph (" + mPerMinToKmh(rowRes.outMPerMin).toFixed(1) + " km/h)</td>";
        } else {
          var rowOut = outdoorToTreadmill({
            outMPerMin: inputMPerMin,
            gradePct: inc,
            includeAirResistance: includeAir
          });
          var tMph = mPerMinToMph(rowOut.tmMPerMin);
          var tSecMi = mphToSecPerMile(tMph);
          var tSecKm = secPerMileToSecPerKm(tSecMi);
          tr.innerHTML =
            "<td class=\"num\">" + inc.toFixed(1) + "%</td>" +
            "<td class=\"num\"><strong>" + tMph.toFixed(1) + " mph</strong> (" + mPerMinToKmh(rowOut.tmMPerMin).toFixed(1) + " km/h)</td>" +
            "<td class=\"num\">" + formatDuration(tSecMi) + " /mi</td>" +
            "<td class=\"num\">" + formatDuration(tSecKm) + " /km</td>";
        }
        tableBody.appendChild(tr);
      });
    }

    modeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        mode = btn.getAttribute("data-mode");
        modeBtns.forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        $("tm-speed-label").textContent =
          mode === "tm-to-out" ? "Treadmill Speed" : "Target Outdoor Speed";
        $("tm-pace-label").textContent =
          mode === "tm-to-out" ? "Treadmill Pace" : "Target Outdoor Pace";
        $("tm-incline-label").textContent =
          mode === "tm-to-out" ? "Treadmill Incline (%)" : "Desired Treadmill Incline (%)";
        renderTreadmill();
      });
    });

    speedInput.addEventListener("input", function () {
      if (syncSpeedAndPace("speed")) renderTreadmill();
    });
    speedUnit.addEventListener("change", function () {
      syncSpeedAndPace("refresh");
      renderTreadmill();
    });
    paceMin.addEventListener("input", function () {
      if (syncSpeedAndPace("pace")) renderTreadmill();
    });
    paceSec.addEventListener("input", function () {
      if (syncSpeedAndPace("pace")) renderTreadmill();
    });
    paceUnit.addEventListener("change", function () {
      syncSpeedAndPace("refresh");
      renderTreadmill();
    });

    inclineInput.addEventListener("input", renderTreadmill);
    airToggle.addEventListener("change", renderTreadmill);
    durationInput.addEventListener("input", renderTreadmill);
    weightInput.addEventListener("input", renderTreadmill);
    weightUnit.addEventListener("change", renderTreadmill);

    inclineBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        inclineInput.value = btn.getAttribute("data-incline");
        renderTreadmill();
      });
    });

    syncSpeedAndPace("init");
    renderTreadmill();
  }
})(typeof window !== "undefined" ? window : globalThis);
