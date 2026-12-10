(() => {
  "use strict";
  const config = window.CANADACASE_CONFIG;
  const form = document.getElementById("writing-form");
  const status = document.getElementById("auth-status");
  const loginHint = document.getElementById("login-hint");
  const feedbackPanel = document.getElementById("feedback-panel");
  const feedbackContent = document.getElementById("feedback-content");
  const saveStatus = document.getElementById("save-status");
  const historyStatus = document.getElementById("history-status");
  const historyList = document.getElementById("history-list");
  if (!config || !window.supabase || !form) {
    status.textContent = "Le service CanadaCase ne peut pas être initialisé. Rechargez la page.";
    return;
  }
  const client = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
  let currentUser = null;
  const exam = document.getElementById("exam");
  const task = document.getElementById("task");
  const answer = document.getElementById("answer");
  const prompt = document.getElementById("prompt");
  const level = document.getElementById("level");
  const correctButton = document.getElementById("correct-button");
  function updateTasks() {
    const previous = task.value;
    const values = exam.value === "TEF Canada"
      ? ["TEF Canada — Section A", "TEF Canada — Section B"]
      : ["TCF Canada — Tâche 1", "TCF Canada — Tâche 2", "TCF Canada — Tâche 3"];
    task.replaceChildren();
    values.forEach(value => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      task.append(option);
    });
    if (values.includes(previous)) task.value = previous;
  }
  exam.addEventListener("change", updateTasks);
  updateTasks();
  answer.addEventListener("input", () => {
    const count = answer.value.trim() ? answer.value.trim().split(/\s+/).length : 0;
    document.getElementById("word-count").textContent = count + (count > 1 ? " mots" : " mot");
  });
  function showAuthState() {
    const connected = Boolean(currentUser);
    form.classList.toggle("hidden", !connected);
    loginHint.classList.toggle("hidden", connected);
    status.textContent = connected ? "Connecté : votre correction sera conservée dans votre espace privé." : "Connexion requise pour lancer une correction et enregistrer l’historique.";
    historyStatus.textContent = connected ? "Chargement de votre historique…" : "Connectez-vous pour consulter votre historique.";
    if (connected) loadHistory();
  }
  async function loadHistory() {
    if (!currentUser) return;
    historyStatus.textContent = "Chargement de votre historique…";
    const { data, error } = await client.from("language_writing_reviews")
      .select("id,exam,task_label,level,prompt,answer,feedback,model,created_at")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(25);
    if (error) {
      historyStatus.textContent = "Historique indisponible : " + error.message;
      return;
    }
    historyList.replaceChildren();
    if (!data?.length) {
      historyStatus.textContent = "Aucune correction enregistrée pour le moment.";
      return;
    }
    historyStatus.textContent = data.length + " correction(s) récente(s).";
    data.forEach(item => {
      const details = document.createElement("details");
      details.className = "history-row";
      const summary = document.createElement("summary");
      summary.textContent = item.exam + " · " + item.task_label + " · " + item.level + " · " + new Date(item.created_at).toLocaleString("fr-FR");
      const question = document.createElement("p");
      question.textContent = "Sujet : " + (item.prompt || "Non renseigné");
      const production = document.createElement("p");
      production.textContent = "Votre texte : " + item.answer;
      const feedback = document.createElement("p");
      feedback.textContent = "Correction : " + item.feedback;
      details.append(summary, question, production, feedback);
      historyList.append(details);
    });
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!currentUser) { showAuthState(); return; }
    const text = answer.value.trim();
    if (!text) { saveStatus.textContent = "Rédigez votre production avant de demander une correction."; feedbackPanel.classList.remove("hidden"); return; }
    if (text.length > 7000) { saveStatus.textContent = "Votre texte dépasse la limite de 7 000 caractères."; feedbackPanel.classList.remove("hidden"); return; }
    correctButton.disabled = true;
    correctButton.textContent = "Correction en cours…";
    feedbackPanel.classList.remove("hidden");
    feedbackContent.textContent = "";
    saveStatus.textContent = "Analyse pédagogique par CanadaCase AI Coach…";
    try {
      const { data, error } = await client.functions.invoke("language-coach", {
        body: { exam: exam.value, skill: "Expression écrite", level: level.value, prompt: task.value + "\n" + prompt.value.trim(), answer: text }
      });
      if (error) throw error;
      if (!data?.feedback) throw new Error(data?.error || "La correction IA n’a pas été générée.");
      feedbackContent.textContent = data.feedback;
      saveStatus.textContent = "Correction générée. Enregistrement dans votre historique…";
      const { error: saveError } = await client.from("language_writing_reviews").insert({
        user_id: currentUser.id, exam: exam.value, task_label: task.value,
        level: level.value, prompt: prompt.value.trim(), answer: text,
        feedback: data.feedback, model: data.model || null
      });
      if (saveError) throw saveError;
      saveStatus.textContent = "Correction enregistrée dans votre historique privé.";
      await loadHistory();
    } catch (error) {
      saveStatus.textContent = "La correction ou son enregistrement a échoué : " + (error.message || "erreur inconnue") + ". Votre texte reste dans le formulaire.";
    } finally {
      correctButton.disabled = false;
      correctButton.textContent = "Corriger ma production";
    }
  });
  document.getElementById("refresh-history").addEventListener("click", loadHistory);
  document.getElementById("print-button").addEventListener("click", () => window.print());
  client.auth.getUser().then(({ data, error }) => {
    currentUser = error ? null : data?.user || null;
    showAuthState();
  }).catch(() => { currentUser = null; showAuthState(); });
  client.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    showAuthState();
  });
})();
