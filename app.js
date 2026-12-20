/* Hardware-aware calibration model. No data leaves the browser. */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const clamp = (value, min = 0, max = 200) => Math.max(min, Math.min(max, Math.round(value)));

  let latest = null;

  // Conservative known-device calibration anchors. Values are deliberately
  // profile adjustments, not claims of guaranteed per-model headshot settings.
  const knownDevices = [
    { match: ['realme p4x', 'realme p4 x'], tier: 'mid', ram: 8, refresh: 144, cpu: 'Dimensity 7400', gpu: 'Mali-G615', anchor: 168 },
    { match: ['realme p4x 5g', 'realme p4 x 5g'], tier: 'mid', ram: 8, refresh: 144, cpu: 'Dimensity 7400', gpu: 'Mali-G615', anchor: 168 },
    { match: ['iphone 16', 'iphone 16 pro', 'iphone 15', 'iphone 15 pro'], tier: 'high', refresh: 120, anchor: 128 },
    { match: ['iphone 14', 'iphone 13', 'iphone 12'], tier: 'high', refresh: 60, anchor: 136 },
    { match: ['galaxy s25', 'galaxy s24', 'galaxy s23'], tier: 'high', refresh: 120, anchor: 130 },
    { match: ['galaxy s22', 'galaxy s21'], tier: 'high', refresh: 120, anchor: 136 },
    { match: ['redmi note 13', 'redmi note 14', 'poco x6', 'poco x7'], tier: 'mid', refresh: 120, anchor: 158 },
    { match: ['redmi 9', 'redmi 10', 'redmi 12', 'galaxy m', 'galaxy a'], tier: 'low', refresh: 90, anchor: 188 }
  ];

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
    const modelProfile = knownDeviceProfile(d);
    const tierBase = modelProfile.anchor || { low: 188, mid: 158, high: 132 }[d.tier];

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
    const tierMismatchAdjustment = modelProfile.tier && modelProfile.tier !== d.tier
      ? (modelProfile.tier === 'low' ? 8 : modelProfile.tier === 'high' ? -8 : 0)
      : 0;

    let general = tierBase +
      fpsAdjustment + ramAdjustment + cpuAdjustment + gpuAdjustment +
      resolutionAdjustment + refreshAdjustment + stabilityAdjustment +
      sizeAdjustment + fingerAdjustment + styleAdjustment +
      dragAdjustment + goalAdjustment + tierMismatchAdjustment;

    if (d.platform === 'ios') general -= 3;

    general = clamp(general, 70, 200);

    return {
      'General': clamp(general),
      'Red Dot': clamp(general + 4),
      '2x Scope': clamp(general - 10),
      '4x Scope': clamp(general - 20),
      'Sniper Scope': clamp(general - 34),
      'Free Look': clamp(general - 5)
    };
  }

  function knownDeviceProfile(d) {
    const model = d.model.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!model) return { anchor: null, tier: null };

    const match = knownDevices.find(profile =>
      profile.match.some(alias => model.includes(alias))
    );
    if (!match) return { anchor: null, tier: null };

    let anchor = match.anchor;
    if (match.match.some(alias => alias.includes('p4x'))) {
      anchor += d.ram === 8 ? 0 : d.ram === 12 ? -6 : d.ram === 16 ? -9 : d.ram <= 6 ? 8 : 0;
      if (d.ram === 12) anchor -= 2;
    }
    return { anchor, tier: match.tier };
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

    const modelProfile = knownDeviceProfile(d);
    const effectiveTier = modelProfile.tier || d.tier;
    const baseByTier = { low: 450, mid: 420, high: 390 };
    let base = baseByTier[effectiveTier];

    base += d.resolution === 'hd' ? 25 : d.resolution === 'qhd' ? -20 : 0;
    base += d.size === 'large' ? 15 : d.size === 'small' ? -15 : 0;
    base += d.ram <= 3 ? 20 : d.ram <= 6 ? 10 : d.ram >= 12 ? -20 : d.ram >= 16 ? -30 : 0;
    base += d.fps <= 30 ? 15 : d.fps >= 120 ? -15 : d.fps >= 90 ? -8 : 0;
    base += d.stability === 'unstable' ? 15 : d.stability === 'locked' ? -8 : 0;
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
    const dpiText = dpi(latest.details);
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
      latest.details.platform === 'ios'
        ? 'Android DPI: not applicable on iOS'
        : 'Android DPI: ' + dpiText.title + ' (' + dpiText.detail + ')',
      '',
      'Hardware-aware starting profile. Test in Training Grounds and tune one setting at a time.'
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
      $('tier').value = 'mid';
    } else if (normalized.includes('iphone')) {
      $('platform').value = 'ios';
      $('platform').dispatchEvent(new Event('change'));
      $('tier').value = 'high';
      $('currentDpi').value = '';
    } else if (/galaxys(21|22|23|24|25)/.test(normalized)) {
      $('platform').value = 'android';
      $('tier').value = 'high';
      $('refresh').value = '120';
      $('refreshCustom').hidden = true;
    } else if (/redmi(9|10|12)|galaxy(a|m)/.test(normalized)) {
      $('platform').value = 'android';
      $('tier').value = 'low';
      $('refresh').value = '90';
      $('refreshCustom').hidden = true;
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
