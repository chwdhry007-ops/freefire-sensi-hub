/* Multi-factor device calibration model. No data leaves the browser. */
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
    const modelProfile = deviceProfile(d);
    const tierBase = { low: 184, mid: 154, high: 132 }[d.tier];

    const fpsAdjustment = { 30: 14, 40: 9, 60: 2, 90: -6, 120: -12 }[d.fps] || 0;
    const ramAdjustment = { 2: 10, 3: 8, 4: 5, 6: 2, 8: 0, 12: -5, 16: -9 }[d.ram] || 0;
    const cpuAdjustment = { low: 9, mid: 3, high: -4, flagship: -8 }[cpu] || 0;
    const gpuAdjustment = { low: 8, mid: 3, high: -3, flagship: -7 }[gpu] || 0;
    const resolutionAdjustment = { hd: 7, fhd: 0, qhd: -5, unknown: 0 }[d.resolution] || 0;
    const refreshAdjustment = d.refresh <= 60 ? 8 : d.refresh <= 90 ? 5 :
      d.refresh <= 120 ? 0 : d.refresh <= 144 ? -3 : -5;
    const stabilityAdjustment = { unstable: 12, mostly: 5, stable: 0, locked: -4 }[d.stability] || 0;
    const sizeAdjustment = { small: 4, standard: 0, large: -4 }[d.size] || 0;
    const fingerAdjustment = { 2: -7, 3: 0, 4: 7, 5: 11 }[d.fingers] || 0;
    const styleAdjustment = { balanced: 0, rush: 8, steady: -7 }[d.style] || 0;
    const dragAdjustment = { light: 10, medium: 0, heavy: -10 }[d.drag] || 0;
    const goalAdjustment = { balanced: 0, tracking: 4, drag: 10 }[d.goal] || 0;

    let general = tierBase + fpsAdjustment + ramAdjustment + cpuAdjustment +
      gpuAdjustment + resolutionAdjustment + refreshAdjustment +
      stabilityAdjustment + sizeAdjustment + fingerAdjustment +
      styleAdjustment + dragAdjustment + goalAdjustment + modelProfile;

    if (d.platform === 'ios') general -= 4;

    general = clamp(general, 60, 200);

    return {
      'General': clamp(general),
      'Red Dot': clamp(general + 4),
      '2x Scope': clamp(general - 10),
      '4x Scope': clamp(general - 20),
      'Sniper Scope': clamp(general - 34),
      'Free Look': clamp(general - 5)
    };
  }

  function deviceProfile(d) {
    const model = d.model.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (model.includes('realme') && model.includes('p4x')) {
      return d.ram === 8 ? 2 : d.ram === 12 ? -1 : 0;
    }
    if (model.includes('galaxys24') || model.includes('galaxys25')) return -3;
    if (model.includes('iphone15') || model.includes('iphone16')) return -4;
    if (model.includes('redmi') && model.includes('note')) return d.ram >= 8 ? 0 : 5;
    return model ? 0 : 0;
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

    const baseByTier = { low: 430, mid: 410, high: 390 };
    let base = baseByTier[d.tier];

    base += d.resolution === 'hd' ? 25 : d.resolution === 'qhd' ? -20 : 0;
    base += d.size === 'large' ? 15 : d.size === 'small' ? -15 : 0;
    base += d.ram <= 3 ? 20 : d.ram <= 6 ? 10 : d.ram >= 12 ? -20 : d.ram >= 16 ? -30 : 0;
    const cpu = classifyChip(d.cpu, 'cpu');
    const gpu = classifyChip(d.gpu, 'gpu');
    base += cpu === 'low' ? 20 : cpu === 'flagship' ? -15 : cpu === 'high' ? -8 : 0;
    base += gpu === 'low' ? 15 : gpu === 'flagship' ? -10 : gpu === 'high' ? -5 : 0;
    base = clamp(base, 300, 560);

    const low = clamp(base - 15, 300, 540);
    const high = clamp(base + 15, 320, 560);

    if (d.currentDpi) {
      return {
        title: base + ' DPI',
        detail: 'Safe test center around ' + base + ' DPI, within ' + low + '-' + high +
          ' DPI. Your current value is ' + d.currentDpi + ' DPI. Change in 10-20 DPI steps and test stability.'
      };
    }

    return {
      title: base + ' DPI',
      detail: 'Suggested test range: ' + low + '-' + high +
        ' DPI. Back up the original DPI before changing developer settings.'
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
    $('resultTitle').textContent = model + ' - calibrated profile';
    $('resultMeta').textContent =
      d.platform === 'ios' ? 'iPhone / iOS' : 'Android / ' + d.ram + ' GB RAM';

    const dp = dpi(d);
    $('dpiResult').innerHTML =
      '<div class="dpi-main"><strong>' + dp.title + '</strong><span>' +
      (d.platform === 'ios' ? 'iOS has no Android DPI control' : 'Device-scaled starting point') +
      '</span></div><p class="dpi-detail">' + dp.detail + '</p>';

    $('deviceCheck').textContent =
      d.refresh >= 144
        ? 'A ' + d.refresh + ' Hz screen and ' + d.fps + ' stable FPS are separate inputs. Only the stable in-game FPS affects frame-flow compensation.'
        : d.stability === 'unstable'
          ? 'Your unstable frame rate lowers precision. Use a lower graphics preset and retest after temperature and lag stabilize.'
          : 'Your CPU, GPU, resolution, stable FPS and frame stability are all included in this profile.';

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
    const text = [
      latest.model + ' - Free Fire calibrated profile',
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
      'Recommended one-click preset. Enter these values directly in the game settings.'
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

  $('model').addEventListener('input', () => {
    const normalized = $('model').value.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalized.includes('realme') && normalized.includes('p4x')) {
      $('ram').value = '8';
      $('refresh').value = '144';
      $('refreshCustom').hidden = true;
      $('size').value = 'standard';
      $('cpu').value = 'Dimensity 7400';
      $('gpu').value = 'Mali-G615';
      $('resolution').value = 'fhd';
    }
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
    toast('Preset ready and copied');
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
