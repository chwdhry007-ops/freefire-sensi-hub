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
      goal: $('goal').value,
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
    const tierBase = { low: 188, mid: 158, high: 132 }[d.tier];

    // Low FPS and weak frame stability need more drag control. High FPS
    // generally benefits from lower, more precise values.
    const fpsAdjustment = { 30: 18, 40: 13, 60: 3, 90: -7, 120: -14 }[d.fps] || 0;
    const ramAdjustment = { 2: 12, 3: 9, 4: 6, 6: 3, 8: 0, 12: -6, 16: -10 }[d.ram] || 0;
    const cpuAdjustment = { low: 11, mid: 4, high: -5, flagship: -9 }[cpu] || 0;
    const gpuAdjustment = { low: 9, mid: 3, high: -4, flagship: -8 }[gpu] || 0;
    const resolutionAdjustment = { hd: 8, fhd: 0, qhd: -7 }[d.resolution] || 0;
    const refreshAdjustment = d.refresh <= 60 ? 8 : d.refresh <= 90 ? 5 :
      d.refresh <= 120 ? 0 : d.refresh <= 144 ? -4 : -7;
    const stabilityAdjustment = { unstable: 16, mostly: 7, stable: 0, locked: -5 }[d.stability] || 0;
    const sizeAdjustment = { small: 5, standard: 0, large: -5 }[d.size] || 0;
    const fingerAdjustment = { 2: -8, 3: 0, 4: 8, 5: 12 }[d.fingers] || 0;
    const styleAdjustment = { balanced: 0, rush: 9, steady: -8 }[d.style] || 0;
    const dragAdjustment = { light: 12, medium: 0, heavy: -12 }[d.drag] || 0;
    const goalAdjustment = { balanced: 0, tracking: 5, drag: 12 }[d.goal] || 0;
    let general = tierBase +
      fpsAdjustment + ramAdjustment + cpuAdjustment + gpuAdjustment +
      resolutionAdjustment + refreshAdjustment + stabilityAdjustment +
      sizeAdjustment + fingerAdjustment + styleAdjustment +
      dragAdjustment + goalAdjustment;

    if (d.platform === 'ios') general -= 3;

    general = clamp(general, 70, 200);

    return {
      'General': clamp(general),
      'Red Dot': clamp(general - 8),
      '2x Scope': clamp(general - 10),
      '4x Scope': clamp(general - 20),
      'Sniper Scope': clamp(general - 34),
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
    const grid = $('valueGrid');
    grid.replaceChildren();

    Object.entries(values).forEach(([name, value]) => {
      const el = document.createElement('div');
      el.className = 'value';
      el.innerHTML = '<strong>' + value + '</strong><span>' + name + '</span>';
      grid.append(el);
    });

    const model = d.model || 'Custom ' + (d.platform === 'ios' ? 'iPhone' : 'Android') + ' device';
    $('resultTitle').textContent = model + ' - estimated profile';
    $('resultMeta').textContent =
      d.platform === 'ios' ? 'iPhone / iOS' : 'Android / ' + d.ram + ' GB RAM';

    const dp = dpi(d);
    $('dpiResult').innerHTML =
      '<div class="dpi-main"><strong>' + dp.title + '</strong><span>' +
      (d.platform === 'ios' ? 'iOS has no Android DPI control' : 'No guessed DPI values') +
      '</span></div><p class="dpi-detail">' + dp.detail + '</p>';

    $('deviceCheck').textContent =
      'This is an unverified estimate, not a setting measured on your phone. Sensitivity cannot remove weapon recoil or fix ping, hit registration, or FPS drops.';

    $('result').hidden = false;
    latest = { model, details: d, values };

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
      'RAM: ' + latest.details.ram + ' GB',
      'CPU tier: ' + latest.details.cpu,
      'GPU tier: ' + latest.details.gpu,
      'Resolution: ' + latest.details.resolution,
      'Screen: ' + latest.details.refresh + ' Hz',
      'Stable FPS: ' + latest.details.fps,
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
