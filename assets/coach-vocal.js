(() => {
  const cfg = window.CANADACASE_CONFIG || {};
  const $ = (selector) => document.querySelector(selector);
  const authPanel = $("#auth-panel");
  const authStatus = $("#auth-status");
  const loginLink = $("#login-link");
  const coachPanel = $("#coach-panel");
  const examSelect = $("#exam");
  const taskSelect = $("#task");
  const levelSelect = $("#level");
  const promptInput = $("#prompt");
  const messagesHost = $("#messages");
  const messageForm = $("#message-form");
  const messageInput = $("#message");
  const sendButton = $("#send-message");
  const startButton = $("#start-session");
  const endButton = $("#end-session");
  const voiceButton = $("#voice-hold");
  const voiceStatus = $("#voice-status");
  const sessionStatus = $("#session-status");
  const reviewPanel = $("#review-panel");
  const reviewContent = $("#review-content");
  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase) {
    authStatus.textContent = "Configuration de connexion indisponible. Revenez à l'accueil CanadaCase.";
    return;
  }
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  let session = null;
  let messages = [];
  let active = false;
  let busy = false;
  let holding = false;
  let recorder = null;
  let stream = null;
  let chunks = [];
  let recordingStartedAt = 0;

  function setBusy(value) {
    busy = value;
    sendButton.disabled = !active || value;
    messageInput.disabled = !active || value;
    voiceButton.disabled = !active || value;
    endButton.disabled = !active || value || messages.length < 2;
    startButton.disabled = active || value;
  }
  function addBubble(role, content) {
    const empty = messagesHost.querySelector(".empty-state");
    if (empty) empty.remove();
    const bubble = document.createElement("div");
    bubble.className = "bubble " + (role === "user" ? "user" : "assistant");
    const label = document.createElement("span");
    label.className = "bubble-label";
    label.textContent = role === "user" ? "VOUS" : "CANADACASE · COACH";
    const body = document.createElement("div");
    body.textContent = content;
    bubble.append(label, body);
    messagesHost.append(bubble);
    messagesHost.scrollTop = messagesHost.scrollHeight;
  }
  function currentPrompt() {
    return (promptInput.value || "").trim().slice(0, 1200);
  }
  function currentTask() {
    return (taskSelect.value || "Conversation libre").slice(0, 300);
  }
  function currentExam() {
    return examSelect.value;
  }
  async function sendUserMessage(content, allowBusy = false) {
    const text = String(content || "").trim();
    if (!text || !active || (busy && !allowBusy)) return;
    messages.push({ role: "user", content: text });
    if (messages.length > 60) messages = messages.slice(-60);
    addBubble("user", text);
    setBusy(true);
    sessionStatus.textContent = "Le coach prépare sa réponse…";
    try {
      const { data, error } = await sb.functions.invoke("language-coach", {
        body: {
          action: "chat",
          exam: currentExam(),
          task: currentTask(),
          prompt: currentPrompt(),
          messages
        }
      });
      if (error) throw error;
      if (!data?.reply) throw new Error(data?.error || "Le coach n'a pas renvoyé de réponse.");
      messages.push({ role: "assistant", content: data.reply });
      if (messages.length > 60) messages = messages.slice(-60);
      addBubble("assistant", data.reply);
      sessionStatus.textContent = data.model ? "Réponse générée · " + data.model : "Le coach est prêt pour votre prochaine réponse.";
    } catch (error) {
      sessionStatus.textContent = "Réponse indisponible : " + (error?.message || "erreur inconnue");
    } finally {
      setBusy(false);
      if (active) messageInput.focus();
    }
  }
  async function startSession() {
    if (active || busy) return;
    messages = [];
    messagesHost.innerHTML = "";
    reviewPanel.classList.add("hidden");
    active = true;
    setBusy(false);
    sessionStatus.textContent = "Séance démarrée. Le coach vous accueille…";
    await sendUserMessage("Bonjour, je suis prêt à commencer l'entraînement.");
  }
  async function finishSession() {
    if (!active || busy || !messages.some(item => item.role === "user")) return;
    setBusy(true);
    sessionStatus.textContent = "Préparation de votre bilan pédagogique…";
    try {
      const { data, error } = await sb.functions.invoke("language-coach", {
        body: {
          action: "review",
          exam: currentExam(),
          task: currentTask(),
          prompt: currentPrompt(),
          level: levelSelect.value,
          messages
        }
      });
      if (error) throw error;
      if (!data?.feedback) throw new Error(data?.error || "Le bilan n'a pas pu être généré.");
      reviewContent.textContent = data.feedback;
      reviewPanel.classList.remove("hidden");
      sessionStatus.textContent = "Bilan terminé. Votre séance est clôturée.";
      active = false;
      messageInput.disabled = true;
      sendButton.disabled = true;
      voiceButton.disabled = true;
      endButton.disabled = true;
      startButton.disabled = false;
    } catch (error) {
      sessionStatus.textContent = "Bilan indisponible : " + (error?.message || "erreur inconnue");
      setBusy(false);
    }
  }
  async function uploadAndTranscribe(blob) {
    const mimeType = (blob.type || "audio/webm").split(";")[0].toLowerCase();
    const ext = mimeType.includes("mp4") ? "m4a" : mimeType.includes("mpeg") ? "mp3" : mimeType.includes("wav") ? "wav" : "webm";
    const path = session.user.id + "/" + crypto.randomUUID() + "." + ext;
    const { error: uploadError } = await sb.storage.from("language-recordings").upload(path, blob, { contentType: mimeType, upsert: false });
    if (uploadError) throw uploadError;
    const selectedExam = currentExam() === "Conversation libre" ? "TCF Canada" : currentExam();
    const { error: rowError } = await sb.from("language_voice_submissions").insert({
      user_id: session.user.id,
      exam: selectedExam,
      skill: "Expression orale",
      level: levelSelect.value,
      prompt: currentTask() + " — " + currentPrompt(),
      audio_path: path,
      mime_type: mimeType,
      duration_seconds: Math.max(1, Math.round((Date.now() - recordingStartedAt) / 1000))
    });
    if (rowError) {
      await sb.storage.from("language-recordings").remove([path]);
      throw rowError;
    }
    const { data, error } = await sb.functions.invoke("language-coach", { body: { action: "transcribe", file_path: path } });
    if (error) throw error;
    if (!data?.transcript) throw new Error(data?.error || "Aucune transcription n'a été obtenue.");
    if (data.persisted === false) voiceStatus.textContent = data.warning || "Transcription obtenue, mais non enregistrée dans l'historique.";
    else voiceStatus.textContent = "Transcription sauvegardée. Envoi au coach…";
    await sendUserMessage(data.transcript, true);
  }
  async function beginRecording() {
    if (!holding || recorder || busy) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      voiceStatus.textContent = "Ce navigateur ne prend pas en charge l'enregistrement audio.";
      holding = false;
      return;
    }
    try {
      voiceStatus.textContent = "Autorisez le microphone et maintenez le bouton…";
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!holding) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
        return;
      }
      chunks = [];
      const mime = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(type => MediaRecorder.isTypeSupported(type));
      recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
      recorder.onerror = () => { voiceStatus.textContent = "Erreur pendant l'enregistrement."; };
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: recorder?.mimeType || "audio/webm" });
        if (stream) stream.getTracks().forEach(track => track.stop());
        stream = null;
        recorder = null;
        voiceButton.classList.remove("is-recording");
        if (blob.size < 1200) {
          voiceStatus.textContent = "Enregistrement trop court. Maintenez le bouton plus longtemps.";
          return;
        }
        voiceStatus.textContent = "Envoi et transcription du vocal…";
        setBusy(true);
        try {
          await uploadAndTranscribe(blob);
          voiceStatus.textContent = "Vocal transcrit et envoyé au coach.";
        } catch (error) {
          voiceStatus.textContent = "Vocal non traité : " + (error?.message || "erreur inconnue");
        } finally {
          setBusy(false);
        }
      };
      recorder.start();
      recordingStartedAt = Date.now();
      voiceButton.classList.add("is-recording");
      voiceStatus.textContent = "Enregistrement en cours… relâchez pour envoyer.";
    } catch (error) {
      holding = false;
      voiceStatus.textContent = "Microphone indisponible : " + (error?.message || "autorisez l'accès au microphone.");
      if (stream) stream.getTracks().forEach(track => track.stop());
      stream = null;
    }
  }
  function stopRecording() {
    holding = false;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    else if (!recorder && stream) {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    }
  }

  examSelect.addEventListener("change", () => {
    const exam = currentExam();
    if (exam === "TCF Canada") taskSelect.value = "TCF Canada tâche 1 — entretien dirigé";
    else if (exam === "TEF Canada") taskSelect.value = "TEF Canada section A — obtenir des renseignements";
    else taskSelect.value = "Conversation libre";
    if (exam === "Conversation libre") taskSelect.value = "Conversation libre";
  });
  startButton.addEventListener("click", startSession);
  endButton.addEventListener("click", finishSession);
  messageForm.addEventListener("submit", event => {
    event.preventDefault();
    const value = messageInput.value.trim();
    if (!value) return;
    messageInput.value = "";
    sendUserMessage(value);
  });
  voiceButton.addEventListener("pointerdown", event => {
    if (!active || busy) return;
    event.preventDefault();
    holding = true;
    try { voiceButton.setPointerCapture(event.pointerId); } catch {}
    beginRecording();
  });
  voiceButton.addEventListener("pointerup", event => {
    event.preventDefault();
    stopRecording();
  });
  voiceButton.addEventListener("pointercancel", stopRecording);
  voiceButton.addEventListener("lostpointercapture", stopRecording);
  voiceButton.addEventListener("keydown", event => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat && active && !busy) {
      event.preventDefault();
      holding = true;
      beginRecording();
    }
  });
  voiceButton.addEventListener("keyup", event => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      stopRecording();
    }
  });

  sb.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    session = data.session;
    if (!session) {
      authStatus.textContent = "Connectez-vous à votre compte CanadaCase pour utiliser le coach vocal.";
      loginLink.classList.remove("hidden");
      return;
    }
    authPanel.classList.add("hidden");
    coachPanel.classList.remove("hidden");
    sessionStatus.textContent = "Connecté. Choisissez votre examen, votre tâche et votre niveau.";
  }).catch(error => {
    authStatus.textContent = "Vérification de session impossible : " + (error?.message || "erreur inconnue");
    loginLink.classList.remove("hidden");
  });
})();
