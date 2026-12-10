(() => {
  "use strict";
  const form = document.getElementById("assessment-form");
  if (!form || !window.CANADACASE_CONFIG || !window.supabase) return;
  const client = window.supabase.createClient(
    window.CANADACASE_CONFIG.SUPABASE_URL,
    window.CANADACASE_CONFIG.SUPABASE_ANON_KEY
  );
  const steps = [...document.querySelectorAll(".step")];
  const progressBar = document.getElementById("progress-bar");
  const progressPercent = document.getElementById("progress-percent");
  const stepLabel = document.getElementById("step-label");
  const previous = document.getElementById("previous");
  const next = document.getElementById("next");
  const finish = document.getElementById("finish");
  const result = document.getElementById("result");
  let currentStep = 0;
  let latestAnswers = null;
  let latestReport = null;

  const labels = {
    age_range: {under_18:"Moins de 18 ans", "18_29":"18 à 29 ans", "30_34":"30 à 34 ans", "35_39":"35 à 39 ans", "40_44":"40 à 44 ans", "45_plus":"45 ans ou plus"},
    family_status:{single:"Célibataire",married:"Marié(e)",common_law:"Conjoint(e) de fait",divorced:"Divorcé(e) / séparé(e)",widowed:"Veuf / veuve"},
    target_program:{express_entry:"Entrée express",quebec:"Québec / Arrima",study:"Études",work:"Permis de travail",visit:"Visite temporaire",family:"Parrainage familial",undecided:"Programme à déterminer"},
    education_level:{secondary:"Secondaire",vocational:"Formation professionnelle",college:"BTS / DUT / diplôme collégial",bachelor:"Licence / Bachelor",master:"Master / Maîtrise",doctorate:"Doctorat"},
    credential_status:{completed:"EDE obtenue",in_progress:"EDE en cours",not_started:"EDE à commencer",not_applicable:"Non applicable"},
    work_experience:{none:"Aucune",under_1:"Moins d’un an","1_2":"1 à 2 ans","3_5":"3 à 5 ans", "6_plus":"6 ans ou plus"},
    work_proofs:{complete:"Justificatifs disponibles",partial:"Justificatifs partiels",missing:"Justificatifs à constituer",not_applicable:"Non applicable"},
    language_test:{tcf:"TCF Canada",tef:"TEF Canada",ielts:"IELTS",celpip:"CELPIP",none:"Aucun test"},
    language_result:{valid:"Résultats valides",booked:"Test réservé",preparing:"En préparation",expired:"Résultats expirés",unknown:"Niveau à évaluer",not_applicable:"Non applicable"},
    funds_status:{ready:"Fonds et justificatifs prêts",saving:"Épargne en cours",sponsor:"Soutien financier envisagé",not_ready:"Préparation à commencer",not_applicable:"Non applicable"},
    timeline:{"0_6":"Dans les 6 prochains mois","6_12":"Dans 6 à 12 mois","12_plus":"Dans plus d’un an",exploring:"Exploration"}
  };

  function updateStep() {
    steps.forEach((step,index)=>step.classList.toggle("active",index===currentStep));
    const pct = Math.round(((currentStep+1)/steps.length)*100);
    progressBar.style.width = pct+"%";
    progressPercent.textContent = pct+" %";
    stepLabel.textContent = ["Étape 1 sur 3 · Votre profil","Étape 2 sur 3 · Études et expérience","Étape 3 sur 3 · Langues et financement"][currentStep];
    previous.disabled = currentStep===0;
    next.classList.toggle("hidden",currentStep===steps.length-1);
    finish.classList.toggle("hidden",currentStep!==steps.length-1);
  }
  function validateStep() {
    const controls = [...steps[currentStep].querySelectorAll("input,select")];
    for (const control of controls) {
      if (!control.reportValidity()) return false;
    }
    return true;
  }
  next.addEventListener("click",()=>{if(!validateStep())return;currentStep=Math.min(currentStep+1,steps.length-1);updateStep();});
  previous.addEventListener("click",()=>{currentStep=Math.max(0,currentStep-1);updateStep();});

  function makeReport(answers) {
    const actions = [];
    if (answers.target_program==="express_entry" || answers.target_program==="quebec") {
      if (answers.credential_status==="not_started") actions.push(["Évaluer vos diplômes","Vérifiez si une évaluation des diplômes d’études (EDE) est requise pour le programme ciblé et choisissez un organisme désigné."]);
      if (answers.credential_status==="in_progress") actions.push(["Suivre votre EDE","Conservez les preuves de demande et vérifiez les délais auprès de l’organisme évaluateur."]);
      if (answers.language_result!=="valid") actions.push(["Planifier votre test linguistique","Préparez le test reconnu par le programme choisi et vérifiez les résultats minimums officiels."]);
    }
    if (answers.work_experience!=="none" && answers.work_proofs!=="complete" && answers.work_proofs!=="not_applicable") actions.push(["Constituer les preuves d’expérience","Rassemblez attestations détaillées, contrats, preuves de rémunération et autres pièces cohérentes avec vos fonctions réelles."]);
    if (answers.funds_status==="saving" || answers.funds_status==="sponsor" || answers.funds_status==="not_ready") actions.push(["Préparer les justificatifs financiers","Vérifiez les exigences officielles applicables et documentez l’origine, la disponibilité et la propriété des fonds."]);
    if (answers.timeline==="0_6") actions.push(["Établir un calendrier réaliste","Listez les documents à obtenir, les échéances et les démarches qui dépendent d’organismes externes."]);
    if (answers.family_status==="married" || answers.family_status==="common_law") actions.push(["Clarifier la composition familiale","Déterminez qui accompagnera le demandeur principal et préparez les preuves d’état civil et de relation requises."]);
    if (!actions.length) actions.push(["Vérifier les critères officiels du programme","Comparez votre situation aux critères publiés par l’autorité compétente avant d’engager des démarches."]);
    actions.push(["Créer ou compléter votre dossier CanadaCase","Centralisez vos informations, vos pièces justificatives et vos échéances dans votre espace sécurisé."]);
    const required = Object.keys(answers).length;
    const filled = Object.values(answers).filter(value=>String(value||"").trim()).length;
    return {completion:Math.round(filled/required*100),actions,program:labels.target_program[answers.target_program]||"Projet à préciser",created_at:new Date().toISOString()};
  }
  function showReport() {
    latestAnswers = Object.fromEntries(new FormData(form).entries());
    latestReport = makeReport(latestAnswers);
    document.getElementById("result-title").textContent = "Votre bilan préparatoire";
    document.getElementById("result-summary").textContent = "Projet déclaré : "+latestReport.program+". Ce bilan met en évidence les démarches à organiser, sans conclure à une admissibilité.";
    document.getElementById("completion-score").textContent = latestReport.completion+" %";
    document.getElementById("action-count").textContent = latestReport.actions.length;
    const list=document.getElementById("action-list");list.replaceChildren();
    latestReport.actions.forEach(([title,description])=>{const li=document.createElement("li");const strong=document.createElement("strong");strong.textContent=title;const p=document.createElement("p");p.textContent=description;li.append(strong,p);list.append(li);});
    form.classList.add("hidden");result.classList.remove("hidden");result.scrollIntoView({behavior:"smooth",block:"start"});
  }
  form.addEventListener("submit",event=>{event.preventDefault();if(!validateStep())return;showReport();});
  document.getElementById("print-assessment").addEventListener("click",()=>window.print());
  document.getElementById("save-assessment").addEventListener("click",async()=>{
    const status=document.getElementById("save-status");const button=document.getElementById("save-assessment");
    if(!latestAnswers||!latestReport)return;
    button.disabled=true;status.textContent="Vérification de votre session…";
    try{
      const {data:{user},error:authError}=await client.auth.getUser();
      if(authError)throw authError;
      if(!user){status.textContent="Connectez-vous ou créez un compte CanadaCase pour enregistrer ce bilan. Votre formulaire reste affiché sur cette page.";button.disabled=false;return;}
      status.textContent="Enregistrement sécurisé en cours…";
      const {error}=await client.from("profile_assessments").insert({user_id:user.id,assessment_type:"immigration_readiness",answers:latestAnswers,result:latestReport,status:"completed"});
      if(error)throw error;
      status.textContent="Votre bilan a été enregistré dans votre espace CanadaCase.";
      button.textContent="Bilan enregistré";
    }catch(error){status.textContent="Enregistrement impossible pour le moment. Réessayez plus tard. ("+(error.message||"Erreur")+")";button.disabled=false;}
  });
  updateStep();
})();