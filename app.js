/* Hardware-aware calibration model. No data leaves the browser. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const clamp = (value, min = 0, max = 200) => Math.max(min, Math.min(max, Math.round(value)));

  let latest = null;

  function read() {
    const refresh = $('refresh').value === 'custom'
      ? Number($('refreshCustom').value)
      : Number($('refresh').value);

    return {
      platform: $('platform').value,
      brand: $('brand').value.trim(),
      model: $('model').value.trim(),
      ram: Number($('ram').value),
      cpu: $('cpu').value.trim(),
      gpu: $('gpu').value.trim(),
      resolution: $('resolution').value,
      tier: $('tier').value,
      refresh,
      fps: Number($('fps').value),
      stability: $('stability').value,
      size: $('size').value,
      fingers: Number($('fingers').value),
      style: $('style').value,
      drag: $('drag').value,
      sampling: $('sampling').value,
      aimStyle: $('aimStyle').value,
      weapon: $('weapon').value,
      recoilControl: $('recoilControl').value,
      currentDpi: $('currentDpi').value ? Number($('currentDpi').value) : null
    };
  }

  function validate(d) {
    if (!Number.isFinite(d.refresh) || d.refresh < 30 || d.refresh > 240) {
      return 'Enter a screen refresh rate from 30 to 240 Hz.';
    }
    if (d.resolution === 'unknown') {
      return 'Select a screen resolution for a more accurate profile.';
    }
    if (d.platform === 'android' && d.currentDpi !== null &&
      (d.currentDpi < 200 || d.currentDpi > 700)) {
      return 'Android DPI must be between 200 and 700, or leave it blank.';
    }
    return '';
  }

  function recommend(d) {
    const cpu = classifyChip(d.cpu, 'cpu');
    const gpu = classifyChip(d.gpu, 'gpu');
    const hardware = clamp(56 +
      { low: 20, mid: 0, high: -16 }[d.tier] +
      { 2: 12, 3: 10, 4: 7, 6: 4, 8: 0, 12: -5, 16: -8 }[d.ram] +
      { low: 8, mid: 0, high: -6, flagship: -10 }[cpu] +
      { low: 6, mid: 0, high: -5, flagship: -8 }[gpu] +
      (d.refresh <= 60 ? 6 : d.refresh <= 90 ? 3 : d.refresh <= 120 ? 0 : -5) +
      { hd: 4, fhd: 0, qhd: -4, unknown: 0 }[d.resolution] +
      { small: 4, standard: 0, large: -4 }[d.size], 0, 100);
    const touch = clamp(50 +
      { light: -12, medium: 0, heavy: 12 }[d.drag] +
      { 2: 5, 3: 0, 4: -5 }[d.fingers] +
      { unknown: 0, 120: 8, 180: 6, 240: 4, 360: 2, 480: 0, 600: -2 }[d.sampling], 0, 100);
    const player = clamp(50 +
      { balanced: 0, drag: 18, onetap: 8, spray: -8 }[d.aimStyle] +
      { balanced: 0, smg: 8, ar: 0, shotgun: 12, sniper: -16 }[d.weapon] +
      { balanced: 0, rush: 6, steady: -6 }[d.style] +
      { good: -4, average: 0, 'needs-help': -8 }[d.recoilControl], 0, 100);
    const fpsStability = clamp(50 +
      { 30: 14, 40: 9, 60: 0, 90: -7, 120: -12 }[d.fps] +
      { unstable: -10, mostly: -4, stable: 0, locked: 3 }[d.stability], 0, 100);
    const weighted = hardware * 0.30 + touch * 0.30 + player * 0.25 + fpsStability * 0.15;
    let general = clamp(95 + weighted, 70, 200);
    if (d.platform === 'ios') general = clamp(general - 3, 70, 200);
    latest = { factors: { hardware, touch, player, fpsStability, weighted } };

    return {
      'General': clamp(general),
      'Red Dot': clamp(general - 8),
      '2x Scope': clamp(general - (d.weapon === 'sniper' ? 18 : 10) - (d.recoilControl === 'needs-help' ? 5 : 0)),
      '4x Scope': clamp(general - 20 - (d.recoilControl === 'needs-help' ? 5 : 0)),
      'Sniper Scope': clamp(general - 34 - (d.recoilControl === 'needs-help' ? 5 : 0)),
      'Free Look': clamp(general - 5)
    };
  }

  function classifyChip(value, kind) {
    const text = value.toLowerCase();
    if (!text) return 'mid';

    if (kind === 'cpu') {
      if (/a18|a17|a16|8[6-9][0-9]|9[0-9][0-9]|dimensity\s*(92|93|94)|exynos\s*24/.test(text)) return 'flagship';
      if (/a15|a14|7[6-9][0-9]|8[0-5][0-9]|dimensity\s*(8|7[0-9]|920|900)|exynos\s*(20|21|22)/.test(text)) return 'high';
      if (/6[0-9][0-9]|helio|dimensity\s*(6|5|4)|exynos\s*(7|8|9)/.test(text)) return 'low';
      return 'mid';
    }

    if (/adreno\s*(7[4-9][0-9]|8[0-9][0-9])|mali-g7|immortalis|apple gpu/.test(text)) return 'flagship';
    if (/adreno\s*(6[5-9][0-9]|7[0-3][0-9])|mali-g(68|78|710|715)|mali-g(5|6)/.test(text)) return 'high';
    if (/adreno\s*[4-5][0-9][0-9]|mali-g(52|57)|mali-t/.test(text)) return 'low';
    return 'mid';
  }

  function dpi(d) {
    if (d.platform === 'ios') {
      return {
        title: 'Not applicable',
        detail: 'iPhone has no Android DPI setting. Use in-game sensitivity only.'
      };
    }

    return {
      title: d.currentDpi ? 'Keep ' + d.currentDpi + ' DPI' : 'Keep current DPI',
      detail: 'There is no verified model-specific DPI value here. Changing Android display density affects the whole interface and will not remove weapon recoil or fix hit registration.'
    };
  }

  function render(d, values) {
    const factors = latest && latest.factors;
    const grid = $('valueGrid');
    grid.replaceChildren();

    Object.entries(values).forEach(([name, value]) => {
      const el = document.createElement('div');
      el.className = 'value';
      el.innerHTML = '<strong>' + value + '</strong><span>' + name + '</span>';
      grid.append(el);
    });

    const model = d.model || 'Custom ' + (d.platform === 'ios' ? 'iPhone' : 'Android') + ' device';
    const device = [d.brand, model].filter(Boolean).join(' ');
    $('resultTitle').textContent = device + ' - estimated profile';
    $('resultMeta').textContent = [
      d.platform === 'ios' ? 'iPhone / iOS' : 'Android / ' + d.ram + ' GB RAM',
      d.refresh + ' Hz display',
      d.fps + ' FPS (' + d.stability + ')',
      d.sampling === 'unknown' ? 'Touch sampling unknown' : d.sampling + ' Hz touch',
      d.fingers + ' fingers',
      d.weapon + ' / ' + d.aimStyle
    ].join(' · ');

    const dp = dpi(d);
    $('dpiResult').innerHTML =
      '<div class="dpi-main"><strong>' + dp.title + '</strong><span>' +
      (d.platform === 'ios' ? 'iOS has no Android DPI control' : 'No guessed DPI values') +
      '</span></div><p class="dpi-detail">' + dp.detail + '</p>';

    $('deviceCheck').textContent =
      'This is an unverified estimate, not a setting measured on your phone. Sensitivity cannot remove weapon recoil or fix ping, hit registration, or FPS drops.';

    $('factorBreakdown').innerHTML =
      '<strong>Conceptual inputs (not an official formula)</strong>' +
      '<div><span>Hardware · 30%</span><b>' + factors.hardware + '/100</b></div>' +
      '<div><span>Touch · 30%</span><b>' + factors.touch + '/100</b></div>' +
      '<div><span>Player / weapon · 25%</span><b>' + factors.player + '/100</b></div>' +
      '<div><span>FPS stability · 15%</span><b>' + factors.fpsStability + '/100</b></div>' +
      '<p>Weighted estimate: ' + Math.round(factors.weighted) +
      '. These weights are a conceptual heuristic, not validated device measurements.</p>';

    $('result').hidden = false;
    latest = { model: device, details: d, values, factors };

    try {
      localStorage.setItem('sensi-profile-v3', JSON.stringify(latest));
    } catch (e) {}

    $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 2000);
  }

  async function copy() {
    if (!latest) return;
    const dpiText = dpi(latest.details);
    const text = [
      latest.model + ' - Free Fire estimated profile',
      'Platform: ' + latest.details.platform,
      'Brand / model: ' + [latest.details.brand, latest.details.model].filter(Boolean).join(' '),
      'RAM: ' + latest.details.ram + ' GB',
      'CPU tier: ' + latest.details.cpu,
      'GPU tier: ' + latest.details.gpu,
      'Resolution: ' + latest.details.resolution,
      'Screen: ' + latest.details.refresh + ' Hz',
      'Stable FPS: ' + latest.details.fps,
      'Touch sampling: ' + latest.details.sampling + ' Hz',
      'Fingers: ' + latest.details.fingers,
      'Weapon / aim style: ' + latest.details.weapon + ' / ' + latest.details.aimStyle,
      '',
      ...Object.entries(latest.values).map(([key, value]) => key + ': ' + value),
      '',
      latest.details.platform === 'ios'
        ? 'Android DPI: not applicable on iOS'
        : 'Android DPI: ' + dpiText.title + ' (' + dpiText.detail + ')',
      '',
      'Unverified estimate only. Test in Training Grounds; sensitivity cannot guarantee headshots or remove weapon recoil.'
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      toast('Copied');
    } catch (e) {
      toast('Clipboard unavailable');
    }
  }

  $('refresh').addEventListener('change', () => {
    $('refreshCustom').hidden = $('refresh').value !== 'custom';
  });

  $('platform').addEventListener('change', () => {
    const ios = $('platform').value === 'ios';
    $('currentDpi').disabled = ios;
    $('currentDpi').placeholder = ios ? 'Not applicable on iOS' : 'Optional, e.g. 420';
  });

  $('sensiForm').addEventListener('submit', event => {
    event.preventDefault();
    const d = read();
    const error = validate(d);
    $('formError').textContent = error;
    $('formError').hidden = !error;
    if (error) return;
    render(d, recommend(d));
  });

  $('copyBtn').addEventListener('click', copy);

  $('calibrateBtn').addEventListener('click', () => {
    if (!latest) {
      $('calibrationAdvice').textContent = 'Generate a profile first; then use this observed-result test.';
      return;
    }

    const issue = $('aimIssue').value;
    const values = latest.values;
    const adjust = (name, amount) => {
      const previous = values[name];
      values[name] = clamp(previous + amount);
      if (name === 'General' || name === 'Red Dot') {
        values['Red Dot'] = Math.min(values['Red Dot'], Math.max(0, values['General'] - 1));
      }
      document.querySelectorAll('.value').forEach(card => {
        const label = card.querySelector('span').textContent;
        if (label === name || label === 'Red Dot') {
          card.querySelector('strong').textContent = values[label];
        }
      });
      return name + ': ' + previous + ' → ' + values[name];
    };
    const advice = {
      overshoot: () => 'Set ' + adjust('General', -5) +
        ' and ' + adjust('Red Dot', -5) + ' for the next Training Grounds test. Keep DPI unchanged; test 10 short upward drags.',
      undershoot: () => 'Set ' + adjust('General', 5) +
        ' and ' + adjust('Red Dot', 5) + ' for the next Training Grounds test. Keep DPI unchanged; test 10 short upward drags.',
      lateral: () => 'If the same test repeatedly overshoots sideways, set ' + adjust('Red Dot', -5) +
        ' and use a shorter, straighter drag. If the crosshair is steady but the shots miss, check weapon spread and ping instead.',
      'touch-delay': () => 'Do not compensate for lag with extreme sensitivity. Confirm the FPS is stable, check whether your phone/game exposes a touch sampling setting, and test again after the device cools.',
      'scope-2x': () => 'Set ' + adjust('2x Scope', -5) + ' for your next test. Change no other value; retest with the same weapon and distance.',
      'scope-4x': () => 'Set ' + adjust('4x Scope', -5) + ' for your next test. Change no other value; retest with the same weapon and distance.',
      'scope-sniper': () => 'Set ' + adjust('Sniper Scope', -5) + ' for your next test. Change no other value; retest with the same weapon and distance.',
      recoil: () => 'Sensitivity cannot remove a weapon’s recoil. Use short 3–5 shot bursts and pull down while firing. If scoped aim itself over-corrects, lower only that scope by 5 and retest.',
      miss: () => 'Do not raise sensitivity for this symptom. Check weapon range/spread, crosshair placement, ping and whether the game registers hits; sensitivity cannot fix hit registration.',
      lag: () => 'Sensitivity cannot fix stutter or input delay. Lower graphics, close background apps, let the phone cool, and test again only when FPS is stable.'
    };
    $('calibrationAdvice').textContent = advice[issue]();
  });

  $('oneClickBtn').addEventListener('click', async () => {
    const d = read();
    const error = validate(d);
    $('formError').textContent = error;
    $('formError').hidden = !error;
    if (error) return;

    const values = recommend(d);
    render(d, values);
    try {
      localStorage.setItem('sensi-saved-profile-v4', JSON.stringify({ model: d.model || 'Custom device', details: d, values }));
    } catch (e) {}
    await copy();
    toast('Estimate copied');
  });

  $('saveBtn').addEventListener('click', () => {
    if (!latest) return;
    try {
      localStorage.setItem('sensi-saved-profile-v3', JSON.stringify(latest));
      toast('Saved on this device');
    } catch (e) {
      toast('Browser storage unavailable');
    }
  });

  $('resetBtn').addEventListener('click', () => {
    $('sensiForm').reset();
    $('refreshCustom').hidden = true;
    $('result').hidden = true;
    $('formError').hidden = true;
    window.scrollTo({ top: $('generator').offsetTop, behavior: 'smooth' });
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
