(function () {
  'use strict';

  const STORAGE_KEY = 'cuecam.state.v1';
  const GEMINI_KEY_STORAGE = 'cuecam.geminiKey';
  const GEMINI_MODEL = 'gemini-2.5-flash';

  const DEFAULT_STATE = {
    title: 'Q4 Investor Update',
    lines: [
      'Thanks everyone for joining our Q4 update. We closed the quarter at $4.2M ARR, up 38% quarter-over-quarter.',
      'Our biggest momentum came from enterprise studio teams adopting live AI cueing across weekly executive briefings.',
      "Next, let's look at net dollar retention and our Q1 product roadmap milestones.",
      'We enter Q1 with 24 months of runway, two key ML engineering hires starting Monday, and strong enterprise pipeline coverage.'
    ],
    activeIndex: 1,
    tasks: [
      { id: 't1', title: 'Q4 ARR & Momentum', body: 'Share $4.2M ARR and 38% QoQ enterprise adoption.', tag: 'Live' },
      { id: 't2', title: 'Enterprise Retention', body: 'Highlight 124% NRR and multi-seat studio expansions.', tag: '00:45' },
      { id: 't3', title: 'Q1 Runway & Hiring', body: 'Outline 24-month runway and two key ML engineering hires.', tag: '01:30' }
    ],
    wpm: 135,
    fontSize: 30,
    opacity: 55,
    mirrored: false
  };

  const FALLBACK_SUGGESTIONS = [
    'Net dollar retention reached 124% this quarter, driven by multi-seat studio expansions.',
    'Our AI cueing engine reduced creator retake time by 42% across 1,200 recorded updates.',
    'We enter Q1 with 24 months of runway and two senior ML hires starting Monday.'
  ];

  // DOM Elements
  const enableCamBtn = document.getElementById('enable-cam-btn');
  const enableCamLabel = document.getElementById('enable-cam-label');
  const videoEl = document.getElementById('live-webcam-video');
  const fallbackImg = document.getElementById('studio-feed-fallback');
  const cameraSelect = document.getElementById('camera-select');
  const micSelect = document.getElementById('mic-select');

  const mirrorBtn = document.getElementById('mirror-toggle-btn');
  const mirrorThumb = document.getElementById('mirror-toggle-thumb');
  const scriptEl = document.getElementById('teleprompter-script');
  const prompterTitle = document.getElementById('prompter-title');

  const queueDrawerBtn = document.getElementById('queue-drawer-btn');
  const queueDockBtn = document.getElementById('queue-dock-btn');
  const queueDrawer = document.getElementById('task-queue-drawer');
  const queueList = document.getElementById('task-queue-list');
  const queueCountBadge = document.getElementById('queue-count-badge');
  const queueDockLabel = document.getElementById('queue-dock-label');

  const geminiForm = document.getElementById('gemini-task-form');
  const geminiInput = document.getElementById('gemini-task-input');
  const addTaskBtn = document.getElementById('add-task-btn');
  const pinCueBtn = document.getElementById('pin-cue-btn');
  const skipCueBtn = document.getElementById('skip-cue-btn');
  const suggestionText = document.getElementById('gemini-suggestion-text');
  const geminiModeBadge = document.getElementById('gemini-mode-badge');

  const playScrollBtn = document.getElementById('play-scroll-btn');
  const playScrollIcon = document.getElementById('play-scroll-icon');
  const playScrollLabel = document.getElementById('play-scroll-label');
  const resetScrollBtn = document.getElementById('reset-scroll-btn');

  const speedSlider = document.getElementById('speed-slider');
  const speedInput = document.getElementById('speed-input');
  const wpmBadge = document.getElementById('wpm-badge');

  const sizeSlider = document.getElementById('size-slider');
  const sizeValue = document.getElementById('size-value');

  const opacitySlider = document.getElementById('opacity-slider');
  const opacityValue = document.getElementById('opacity-value');
  const opacityBadge = document.getElementById('opacity-badge');
  const prompterCard = document.getElementById('teleprompter-card');

  const recordBtn = document.getElementById('record-btn');
  const recordBtnLabel = document.getElementById('record-btn-label');
  const recTimer = document.getElementById('rec-timer');
  const recDot = document.getElementById('rec-dot');
  const recStatusLabel = document.getElementById('rec-status-label');

  const recordingBanner = document.getElementById('recording-banner');
  const recordingMeta = document.getElementById('recording-meta');
  const previewRecordingBtn = document.getElementById('preview-recording-btn');
  const downloadRecordingLink = document.getElementById('download-recording-link');
  const dismissRecordingBtn = document.getElementById('dismiss-recording-btn');

  // Modals
  const editScriptBtn = document.getElementById('edit-script-btn');
  const scriptModal = document.getElementById('script-editor-modal');
  const closeScriptModalBtn = document.getElementById('close-script-modal-btn');
  const cancelScriptModalBtn = document.getElementById('cancel-script-modal-btn');
  const resetScriptDefaultBtn = document.getElementById('reset-script-default-btn');
  const saveScriptBtn = document.getElementById('save-script-btn');
  const scriptTitleInput = document.getElementById('script-title-input');
  const scriptBodyInput = document.getElementById('script-body-input');

  const geminiSettingsBtn = document.getElementById('gemini-settings-btn');
  const geminiModal = document.getElementById('gemini-settings-modal');
  const closeGeminiModalBtn = document.getElementById('close-gemini-modal-btn');
  const geminiApiKeyInput = document.getElementById('gemini-api-key-input');
  const saveGeminiKeyBtn = document.getElementById('save-gemini-key-btn');
  const clearGeminiKeyBtn = document.getElementById('clear-gemini-key-btn');

  const previewModal = document.getElementById('preview-modal');
  const closePreviewModalBtn = document.getElementById('close-preview-modal-btn');
  const recordedPreviewVideo = document.getElementById('recorded-preview-video');

  const uploadDocBtn = document.getElementById('upload-doc-btn');
  const uploadDocModal = document.getElementById('upload-doc-modal');
  const closeUploadModalBtn = document.getElementById('close-upload-modal-btn');
  const cancelUploadModalBtn = document.getElementById('cancel-upload-modal-btn');
  const docDropzone = document.getElementById('doc-dropzone');
  const docFileInput = document.getElementById('doc-file-input');
  const docFileDetails = document.getElementById('doc-file-details');
  const docFileNameEl = document.getElementById('doc-file-name');
  const docFileMetaEl = document.getElementById('doc-file-meta');
  const docSplitMode = document.getElementById('doc-split-mode');
  const docImportMode = document.getElementById('doc-import-mode');
  const docPreviewList = document.getElementById('doc-preview-list');
  const docUploadError = document.getElementById('doc-upload-error');
  const confirmUploadDocBtn = document.getElementById('confirm-upload-doc-btn');

  // Runtime State
  let state = loadState();
  let activeStream = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let lastRecordingUrl = null;
  let isRecording = false;
  let isScrolling = false;
  let secondsElapsed = 0;
  let timerInterval = null;
  let suggestionIdx = 0;
  let pendingUploadDoc = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        lines: Array.isArray(parsed.lines) && parsed.lines.length ? parsed.lines : [...DEFAULT_STATE.lines],
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [...DEFAULT_STATE.tasks]
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getGeminiKey() {
    return (localStorage.getItem(GEMINI_KEY_STORAGE) || '').trim();
  }

  function updateGeminiBadge() {
    const hasKey = Boolean(getGeminiKey());
    geminiModeBadge.textContent = hasKey ? 'Gemini AI Live' : 'Gemini Cueing';
  }

  // Render Teleprompter Script
  function renderScript() {
    prompterTitle.textContent = state.title;
    scriptEl.innerHTML = '';

    state.lines.forEach(function (line, index) {
      const p = document.createElement('p');
      const isActive = index === state.activeIndex;
      p.textContent = line;
      p.dataset.index = String(index);

      if (isActive) {
        p.className = 'script-line script-line-active font-headline text-dark-on-surface text-balance';
        p.style.fontSize = state.fontSize + 'px';
        p.style.lineHeight = Math.round(state.fontSize * 1.32) + 'px';
      } else {
        p.className = 'script-line script-line-idle font-body text-body-lg text-dark-on-surface-variant text-pretty';
      }

      p.addEventListener('click', function () {
        state.activeIndex = index;
        saveState();
        renderScript();
        scrollToActiveLine();
      });

      scriptEl.appendChild(p);
    });
  }

  function scrollToActiveLine() {
    const activeEl = scriptEl.querySelector('.script-line-active');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // Render Task Queue
  function renderTasks() {
    queueList.innerHTML = '';
    state.tasks.forEach(function (task, index) {
      const card = document.createElement('div');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      const isFirst = index === 0;
      card.className = 'task-item w-full rounded-md ' +
        (isFirst ? 'bg-dark-surface-container-high/80 border border-dark-secondary/40' : 'bg-dark-surface-container-low/75 border border-dark-outline-variant/30') +
        ' p-gutter-sm transition-colors duration-state-change ease-state-change hover:bg-dark-surface-bright cursor-pointer flex flex-col gap-gutter-xs';

      const header = document.createElement('header');
      header.className = 'flex items-center justify-between gap-gutter-sm';

      const titleEl = document.createElement('h3');
      titleEl.className = 'font-label text-label-lg text-dark-on-surface truncate';
      titleEl.textContent = (index + 1) + '. ' + task.title;

      const rightWrap = document.createElement('div');
      rightWrap.className = 'flex items-center gap-gutter-xs shrink-0';

      const tagEl = document.createElement('span');
      tagEl.className = 'font-mono text-label-sm ' + (task.tag === 'Live' ? 'text-dark-secondary' : 'text-dark-on-surface-variant') + ' tabular-nums';
      tagEl.textContent = task.tag || 'Cue';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Remove task');
      delBtn.className = 'text-dark-on-surface-variant hover:text-dark-error transition-colors';
      delBtn.innerHTML = '<span class="material-symbols-outlined text-body-md">close</span>';
      delBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        state.tasks = state.tasks.filter(function (t) { return t.id !== task.id; });
        saveState();
        renderTasks();
      });

      rightWrap.appendChild(tagEl);
      rightWrap.appendChild(delBtn);
      header.appendChild(titleEl);
      header.appendChild(rightWrap);

      const bodyEl = document.createElement('p');
      bodyEl.className = 'font-body text-body-md text-dark-on-surface-variant';
      bodyEl.textContent = task.body;

      card.appendChild(header);
      card.appendChild(bodyEl);

      card.addEventListener('click', function () {
        const existingIdx = state.lines.indexOf(task.body);
        if (existingIdx !== -1) {
          state.activeIndex = existingIdx;
        } else {
          state.lines.splice(state.activeIndex + 1, 0, task.body);
          state.activeIndex += 1;
        }
        saveState();
        renderScript();
        scrollToActiveLine();
      });

      queueList.appendChild(card);
    });

    const countLabel = state.tasks.length + (state.tasks.length === 1 ? ' task' : ' tasks');
    queueCountBadge.textContent = countLabel;
    queueDockLabel.textContent = 'Queue (' + state.tasks.length + ')';
  }

  // Apply Visual Controls
  function applyMirror(mirrored) {
    mirrorBtn.setAttribute('aria-checked', String(mirrored));
    if (mirrored) {
      mirrorBtn.classList.remove('bg-dark-surface-variant');
      mirrorBtn.classList.add('bg-dark-secondary');
      mirrorThumb.classList.add('translate-x-5', 'bg-dark-on-secondary');
      mirrorThumb.classList.remove('translate-x-0', 'bg-dark-on-surface');
      scriptEl.classList.add('scale-x-[-1]');
    } else {
      mirrorBtn.classList.add('bg-dark-surface-variant');
      mirrorBtn.classList.remove('bg-dark-secondary');
      mirrorThumb.classList.remove('translate-x-5', 'bg-dark-on-secondary');
      mirrorThumb.classList.add('translate-x-0', 'bg-dark-on-surface');
      scriptEl.classList.remove('scale-x-[-1]');
    }
  }

  function applySliders() {
    const clampedSlider = Math.min(300, Math.max(40, state.wpm));
    speedSlider.value = String(clampedSlider);
    if (document.activeElement !== speedInput) {
      speedInput.value = String(state.wpm);
    }
    wpmBadge.textContent = state.wpm + ' WPM';

    sizeSlider.value = String(state.fontSize);
    sizeValue.textContent = state.fontSize + 'px';

    opacitySlider.value = String(state.opacity);
    opacityValue.textContent = state.opacity + '%';
    opacityBadge.textContent = state.opacity + '% opacity';
    prompterCard.style.backgroundColor = 'rgba(37, 22, 70, ' + (state.opacity / 100) + ')';
  }

  // Webcam & Microphone Management
  function refreshDevices() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices().then(function (devices) {
      const cams = devices.filter(function (d) { return d.kind === 'videoinput'; });
      const mics = devices.filter(function (d) { return d.kind === 'audioinput'; });

      if (cams.length > 0 && cams[0].label) {
        const currentCam = cameraSelect.value;
        cameraSelect.innerHTML = '';
        cams.forEach(function (cam, i) {
          const opt = document.createElement('option');
          opt.value = cam.deviceId;
          opt.textContent = cam.label || 'Camera ' + (i + 1);
          opt.className = 'bg-dark-surface-container text-dark-on-surface';
          cameraSelect.appendChild(opt);
        });
        if ([...cameraSelect.options].some(function (o) { return o.value === currentCam; })) {
          cameraSelect.value = currentCam;
        }
      }

      if (mics.length > 0 && mics[0].label) {
        const currentMic = micSelect.value;
        micSelect.innerHTML = '';
        mics.forEach(function (mic, i) {
          const opt = document.createElement('option');
          opt.value = mic.deviceId;
          opt.textContent = mic.label || 'Microphone ' + (i + 1);
          opt.className = 'bg-dark-surface-container text-dark-on-surface';
          micSelect.appendChild(opt);
        });
        if ([...micSelect.options].some(function (o) { return o.value === currentMic; })) {
          micSelect.value = currentMic;
        }
      }
    });
  }

  async function startWebcam(videoDeviceId, audioDeviceId) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      enableCamLabel.textContent = 'Cam Unsupported';
      return null;
    }

    if (activeStream) {
      activeStream.getTracks().forEach(function (t) { t.stop(); });
    }

    const constraints = {
      video: videoDeviceId && videoDeviceId !== 'default'
        ? { deviceId: { exact: videoDeviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
        : { width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: audioDeviceId && audioDeviceId !== 'default'
        ? { deviceId: { exact: audioDeviceId } }
        : true
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      activeStream = stream;
      videoEl.srcObject = stream;
      videoEl.hidden = false;
      fallbackImg.hidden = true;
      enableCamLabel.textContent = 'Live Cam On';
      refreshDevices();
      return stream;
    } catch {
      enableCamLabel.textContent = 'Allow Live Cam';
      return null;
    }
  }

  // Real MediaRecorder Recording
  function formatTime(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, '0');
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return h + ':' + m + ':' + s;
  }

  function getSupportedMimeType() {
    const candidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4'
    ];
    for (const type of candidates) {
      if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  }

  async function toggleRecording() {
    if (isRecording) {
      isRecording = false;
      clearInterval(timerInterval);
      recordBtnLabel.textContent = 'Start recording';
      recStatusLabel.textContent = 'STANDBY';
      recDot.classList.remove('rec-dot-active');
      recDot.style.opacity = '0.4';

      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      }
      return;
    }

    if (!activeStream) {
      await startWebcam(cameraSelect.value, micSelect.value);
    }

    if (!activeStream) {
      alert('Please allow camera and microphone access to record video.');
      return;
    }

    recordedChunks = [];
    const mimeType = getSupportedMimeType();
    try {
      mediaRecorder = mimeType
        ? new MediaRecorder(activeStream, { mimeType })
        : new MediaRecorder(activeStream);
    } catch {
      mediaRecorder = new MediaRecorder(activeStream);
    }

    mediaRecorder.ondataavailable = function (event) {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = function () {
      const blobType = mediaRecorder.mimeType || 'video/webm';
      const blob = new Blob(recordedChunks, { type: blobType });
      if (lastRecordingUrl) {
        URL.revokeObjectURL(lastRecordingUrl);
      }
      lastRecordingUrl = URL.createObjectURL(blob);
      const ext = blobType.includes('mp4') ? 'mp4' : 'webm';
      const sizeMb = (blob.size / (1024 * 1024)).toFixed(1);
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');

      recordingMeta.textContent = 'Take saved (' + formatTime(secondsElapsed) + ' • ' + sizeMb + ' MB)';
      downloadRecordingLink.href = lastRecordingUrl;
      downloadRecordingLink.download = 'cuecam-' + timestamp + '.' + ext;
      recordedPreviewVideo.src = lastRecordingUrl;
      recordingBanner.hidden = false;
    };

    secondsElapsed = 0;
    recTimer.textContent = '00:00:00';
    isRecording = true;
    recordBtnLabel.textContent = 'Stop recording';
    recStatusLabel.textContent = 'REC';
    recDot.style.opacity = '1';
    recDot.classList.add('rec-dot-active');
    recordingBanner.hidden = true;

    mediaRecorder.start(250);
    timerInterval = setInterval(function () {
      secondsElapsed += 1;
      recTimer.textContent = formatTime(secondsElapsed);
    }, 1000);
  }

  // Gemini REST API Helper
  async function callGemini(promptText) {
    const apiKey = getGeminiKey();
    if (!apiKey) return null;

    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent?key=' + encodeURIComponent(apiKey);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 120 }
      })
    });

    if (!response.ok) {
      throw new Error('Gemini API error: ' + response.status);
    }

    const data = await response.json();
    const candidate = data.candidates && data.candidates[0];
    const text = candidate && candidate.content && candidate.content.parts && candidate.content.parts[0] && candidate.content.parts[0].text;
    return text ? text.trim().replace(/^["']|["']$/g, '') : null;
  }

  async function generateNextCue() {
    const apiKey = getGeminiKey();
    if (!apiKey) {
      suggestionIdx = (suggestionIdx + 1) % FALLBACK_SUGGESTIONS.length;
      suggestionText.textContent = '"' + FALLBACK_SUGGESTIONS[suggestionIdx] + '"';
      return;
    }

    skipCueBtn.disabled = true;
    suggestionText.textContent = 'Generating next line with Gemini...';
    try {
      const currentLine = state.lines[state.activeIndex] || '';
      const prompt = 'You are a live video teleprompter assistant. Based on the session "' + state.title + '" and the current spoken line: "' + currentLine + '", write ONE concise, natural-sounding next spoken sentence (under 25 words). Return only the sentence.';
      const result = await callGemini(prompt);
      if (result) {
        suggestionText.textContent = '"' + result + '"';
      }
    } catch {
      suggestionIdx = (suggestionIdx + 1) % FALLBACK_SUGGESTIONS.length;
      suggestionText.textContent = '"' + FALLBACK_SUGGESTIONS[suggestionIdx] + '"';
    } finally {
      skipCueBtn.disabled = false;
    }
  }

  // Auto-Scroll Loop
  function setScrolling(nextState) {
    isScrolling = nextState;
    playScrollIcon.textContent = isScrolling ? 'pause' : 'play_arrow';
    playScrollLabel.textContent = isScrolling ? 'Scrolling' : 'Paused';
  }

  let lastFrameTime = performance.now();
  function autoScrollStep(now) {
    const dt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    if (isScrolling && scriptEl.scrollHeight > scriptEl.clientHeight) {
      const pxPerSec = (state.wpm / 135) * 18;
      scriptEl.scrollTop += pxPerSec * dt;
      if (scriptEl.scrollTop + scriptEl.clientHeight >= scriptEl.scrollHeight - 1) {
        setScrolling(false);
      }
    }
    requestAnimationFrame(autoScrollStep);
  }
  requestAnimationFrame(autoScrollStep);

  // Event Listeners
  enableCamBtn.addEventListener('click', function () {
    startWebcam(cameraSelect.value, micSelect.value);
  });
  cameraSelect.addEventListener('change', function () {
    if (activeStream) startWebcam(cameraSelect.value, micSelect.value);
  });
  micSelect.addEventListener('change', function () {
    if (activeStream) startWebcam(cameraSelect.value, micSelect.value);
  });

  mirrorBtn.addEventListener('click', function () {
    state.mirrored = !state.mirrored;
    applyMirror(state.mirrored);
    saveState();
  });

  function toggleQueue() {
    const isHidden = queueDrawer.hidden;
    queueDrawer.hidden = !isHidden;
    queueDrawerBtn.setAttribute('aria-expanded', String(isHidden));
  }
  queueDrawerBtn.addEventListener('click', toggleQueue);
  queueDockBtn.addEventListener('click', toggleQueue);

  geminiForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const raw = geminiInput.value.trim();
    if (!raw) return;

    let cueText = raw;
    const apiKey = getGeminiKey();
    if (apiKey) {
      addTaskBtn.disabled = true;
      geminiInput.disabled = true;
      try {
        const prompt = 'Turn this brief note into ONE crisp, natural spoken teleprompter sentence (under 25 words) for "' + state.title + '": ' + raw;
        const generated = await callGemini(prompt);
        if (generated) cueText = generated;
      } catch {
        // Fall back to raw text
      } finally {
        addTaskBtn.disabled = false;
        geminiInput.disabled = false;
      }
    }

    state.lines.splice(state.activeIndex + 1, 0, cueText);
    state.activeIndex += 1;
    state.tasks.unshift({
      id: 't-' + Date.now(),
      title: raw.slice(0, 26) + (raw.length > 26 ? '…' : ''),
      body: cueText,
      tag: 'Queued'
    });

    geminiInput.value = '';
    saveState();
    renderScript();
    renderTasks();
    scrollToActiveLine();
  });

  pinCueBtn.addEventListener('click', function () {
    const clean = suggestionText.textContent.replace(/^"|"$/g, '').trim();
    if (!clean) return;
    state.lines.splice(state.activeIndex + 1, 0, clean);
    state.activeIndex += 1;
    saveState();
    renderScript();
    scrollToActiveLine();
    generateNextCue();
  });

  skipCueBtn.addEventListener('click', generateNextCue);

  playScrollBtn.addEventListener('click', function () {
    setScrolling(!isScrolling);
  });

  resetScrollBtn.addEventListener('click', function () {
    setScrolling(false);
    state.activeIndex = 0;
    saveState();
    renderScript();
    scriptEl.scrollTo({ top: 0, behavior: 'smooth' });
  });

  speedSlider.addEventListener('input', function () {
    state.wpm = Number(speedSlider.value);
    speedInput.value = String(state.wpm);
    applySliders();
    saveState();
  });

  function commitCustomWpm(enforceClamp) {
    const parsed = parseInt(speedInput.value, 10);
    if (Number.isNaN(parsed)) {
      if (enforceClamp) speedInput.value = String(state.wpm);
      return;
    }
    const nextWpm = enforceClamp ? Math.min(500, Math.max(10, parsed)) : Math.max(1, parsed);
    state.wpm = nextWpm;
    if (enforceClamp) speedInput.value = String(nextWpm);
    applySliders();
    saveState();
  }

  speedInput.addEventListener('input', function () {
    commitCustomWpm(false);
  });
  speedInput.addEventListener('change', function () {
    commitCustomWpm(true);
  });
  speedInput.addEventListener('blur', function () {
    commitCustomWpm(true);
  });
  wpmBadge.addEventListener('click', function () {
    speedInput.focus();
    speedInput.select();
  });

  sizeSlider.addEventListener('input', function () {
    state.fontSize = Number(sizeSlider.value);
    applySliders();
    renderScript();
    saveState();
  });

  opacitySlider.addEventListener('input', function () {
    state.opacity = Number(opacitySlider.value);
    applySliders();
    saveState();
  });

  recordBtn.addEventListener('click', toggleRecording);

  previewRecordingBtn.addEventListener('click', function () {
    previewModal.hidden = false;
  });
  closePreviewModalBtn.addEventListener('click', function () {
    recordedPreviewVideo.pause();
    previewModal.hidden = true;
  });
  dismissRecordingBtn.addEventListener('click', function () {
    recordingBanner.hidden = true;
  });

  // Script Editor Modal
  editScriptBtn.addEventListener('click', function () {
    scriptTitleInput.value = state.title;
    scriptBodyInput.value = state.lines.join('\n\n');
    scriptModal.hidden = false;
  });
  function closeScriptModal() {
    scriptModal.hidden = true;
  }
  closeScriptModalBtn.addEventListener('click', closeScriptModal);
  cancelScriptModalBtn.addEventListener('click', closeScriptModal);
  resetScriptDefaultBtn.addEventListener('click', function () {
    scriptTitleInput.value = DEFAULT_STATE.title;
    scriptBodyInput.value = DEFAULT_STATE.lines.join('\n\n');
  });
  saveScriptBtn.addEventListener('click', function () {
    const newTitle = scriptTitleInput.value.trim() || DEFAULT_STATE.title;
    const newLines = scriptBodyInput.value
      .split(/\n+/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (newLines.length === 0) return;

    state.title = newTitle;
    state.lines = newLines;
    state.activeIndex = 0;
    saveState();
    renderScript();
    scriptEl.scrollTo({ top: 0, behavior: 'smooth' });
    closeScriptModal();
  });

  // Gemini Settings Modal
  geminiSettingsBtn.addEventListener('click', function () {
    geminiApiKeyInput.value = getGeminiKey();
    geminiModal.hidden = false;
  });
  closeGeminiModalBtn.addEventListener('click', function () {
    geminiModal.hidden = true;
  });
  saveGeminiKeyBtn.addEventListener('click', function () {
    const key = geminiApiKeyInput.value.trim();
    if (key) {
      localStorage.setItem(GEMINI_KEY_STORAGE, key);
    } else {
      localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
    updateGeminiBadge();
    geminiModal.hidden = true;
  });
  clearGeminiKeyBtn.addEventListener('click', function () {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
    geminiApiKeyInput.value = '';
    updateGeminiBadge();
    geminiModal.hidden = true;
  });

  // Upload Text Document Modal
  function parseDocumentCues(rawText, splitMode) {
    const normalized = rawText.replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];
    const splitter = splitMode === 'lines' ? /\n+/ : /\n\s*\n+/;
    return normalized
      .split(splitter)
      .map(function (chunk) { return chunk.replace(/\s*\n\s*/g, ' ').trim(); })
      .filter(Boolean);
  }

  function renderUploadPreview() {
    if (!pendingUploadDoc) return;
    const cues = parseDocumentCues(pendingUploadDoc.text, docSplitMode.value);
    docPreviewList.innerHTML = '';

    if (cues.length === 0) {
      docUploadError.textContent = 'No readable text cues were found in this file.';
      docUploadError.hidden = false;
      confirmUploadDocBtn.disabled = true;
      docFileMetaEl.textContent = '0 cues';
      return;
    }

    docUploadError.hidden = true;
    confirmUploadDocBtn.disabled = false;
    docFileMetaEl.textContent = cues.length + (cues.length === 1 ? ' cue' : ' cues') + ' • ' + pendingUploadDoc.sizeLabel;

    cues.slice(0, 12).forEach(function (cue, idx) {
      const item = document.createElement('div');
      item.className = 'rounded bg-dark-surface-container/70 px-gutter-sm py-gutter-xs text-dark-on-surface';
      item.textContent = (idx + 1) + '. ' + cue;
      docPreviewList.appendChild(item);
    });

    if (cues.length > 12) {
      const more = document.createElement('div');
      more.className = 'font-label text-label-sm text-dark-secondary px-gutter-sm py-gutter-xs';
      more.textContent = '+ ' + (cues.length - 12) + ' more cues';
      docPreviewList.appendChild(more);
    }
  }

  function handleUploadedFile(file) {
    if (!file) return;
    docUploadError.hidden = true;

    const reader = new FileReader();
    reader.onload = function () {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const kb = Math.max(0.1, file.size / 1024).toFixed(1);
      pendingUploadDoc = {
        name: file.name,
        title: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() || state.title,
        sizeLabel: kb + ' KB',
        text: text
      };
      docFileNameEl.textContent = file.name;
      docFileDetails.hidden = false;
      renderUploadPreview();
    };
    reader.onerror = function () {
      docUploadError.textContent = 'Could not read that file. Please try a plain text document.';
      docUploadError.hidden = false;
      confirmUploadDocBtn.disabled = true;
    };
    reader.readAsText(file);
  }

  function openUploadModal() {
    uploadDocModal.hidden = false;
  }

  function closeUploadModal() {
    uploadDocModal.hidden = true;
  }

  uploadDocBtn.addEventListener('click', openUploadModal);
  closeUploadModalBtn.addEventListener('click', closeUploadModal);
  cancelUploadModalBtn.addEventListener('click', closeUploadModal);

  docDropzone.addEventListener('click', function () {
    docFileInput.click();
  });
  docDropzone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      docFileInput.click();
    }
  });
  docFileInput.addEventListener('change', function () {
    if (docFileInput.files && docFileInput.files[0]) {
      handleUploadedFile(docFileInput.files[0]);
    }
  });

  docDropzone.addEventListener('dragover', function (e) {
    e.preventDefault();
    docDropzone.classList.add('border-dark-secondary', 'bg-dark-surface-container-high/50');
  });
  docDropzone.addEventListener('dragleave', function () {
    docDropzone.classList.remove('border-dark-secondary', 'bg-dark-surface-container-high/50');
  });
  docDropzone.addEventListener('drop', function (e) {
    e.preventDefault();
    docDropzone.classList.remove('border-dark-secondary', 'bg-dark-surface-container-high/50');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUploadedFile(e.dataTransfer.files[0]);
    }
  });

  docSplitMode.addEventListener('change', renderUploadPreview);

  confirmUploadDocBtn.addEventListener('click', function () {
    if (!pendingUploadDoc) return;
    const cues = parseDocumentCues(pendingUploadDoc.text, docSplitMode.value);
    if (cues.length === 0) return;

    if (docImportMode.value === 'append') {
      state.lines = state.lines.concat(cues);
    } else {
      state.title = pendingUploadDoc.title;
      state.lines = cues;
      state.activeIndex = 0;
    }

    saveState();
    renderScript();
    if (docImportMode.value === 'replace') {
      scriptEl.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      scrollToActiveLine();
    }
    closeUploadModal();
  });

  // Keyboard Shortcuts
  document.addEventListener('keydown', function (e) {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      setScrolling(!isScrolling);
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      toggleRecording();
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      state.mirrored = !state.mirrored;
      applyMirror(state.mirrored);
      saveState();
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      if (state.activeIndex < state.lines.length - 1) {
        state.activeIndex += 1;
        saveState();
        renderScript();
        scrollToActiveLine();
      }
    } else if (e.code === 'ArrowUp') {
      e.preventDefault();
      if (state.activeIndex > 0) {
        state.activeIndex -= 1;
        saveState();
        renderScript();
        scrollToActiveLine();
      }
    } else if (e.code === 'Escape') {
      scriptModal.hidden = true;
      geminiModal.hidden = true;
      previewModal.hidden = true;
      uploadDocModal.hidden = true;
      recordedPreviewVideo.pause();
    }
  });

  // Initialize UI
  applyMirror(state.mirrored);
  applySliders();
  updateGeminiBadge();
  renderScript();
  renderTasks();
  startWebcam();
})();
