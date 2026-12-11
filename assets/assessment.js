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
    target_program:{express_entry:"Résidence permanente — Entrée express",quebec:"Résidence permanente — Québec / Arrima",study:"Études au Canada",work:"Permis de travail",visit:"Visa visiteur",family:"Parrainage familial",undecided:"Programme à déterminer"},
    education_level:{secondary:"Secondaire",vocational:"Formation professionnelle",college:"BTS / DUT / diplôme collégial",bachelor:"Licence / Bachelor",master:"Master / Maîtrise",doctorate:"Doctorat"},
    education_location:{outside_canada:"Diplôme obtenu à l’extérieur du Canada",canada:"Diplôme obtenu au Canada",not_applicable:"Non applicable / autre situation"},
    credential_status:{completed:"EDE obtenue",in_progress:"EDE en cours",not_started:"EDE à commencer",not_applicable:"Non applicable"},
    work_experience:{none:"Aucune",under_1:"Moins d’un an","1_2":"1 à 2 ans","3_5":"3 à 5 ans", "6_plus":"6 ans ou plus"},
    work_location:{outside_canada:"Expérience à l’extérieur du Canada",canada:"Expérience au Canada",both:"Expérience au Canada et à l’étranger",none:"Aucune expérience"},
    work_proofs:{complete:"Justificatifs disponibles",partial:"Justificatifs partiels",missing:"Justificatifs à constituer",not_applicable:"Non applicable"},
    language_test:{tcf:"TCF Canada",tef:"TEF Canada",ielts:"IELTS",celpip:"CELPIP",none:"Aucun test"},
    language_result:{valid:"Résultats valides",booked:"Test réservé",preparing:"En préparation",expired:"Résultats expirés",unknown:"Niveau à évaluer",not_applicable:"Non applicable"},
    funds_status:{ready:"Fonds et justificatifs prêts",saving:"Épargne en cours",sponsor:"Soutien financier envisagé",not_ready:"Préparation à commencer",not_applicable:"Non applicable"},
    timeline:{"0_6":"Dans les 6 prochains mois","6_12":"Dans 6 à 12 mois","12_plus":"Dans plus d’un an",exploring:"Exploration"}
  };

  const official = {
    express_entry: [
      ["Entrée express — programmes et fonctionnement","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/immigrer-canada/entree-express.html"],
      ["Conditions du Programme des travailleurs qualifiés (fédéral)","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/immigrer-canada/entree-express/admissibilite/travailleurs-qualifies-federal.html"],
      ["Preuve de fonds — règles et exemptions","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/immigrer-canada/entree-express/documents/fonds.html"]
    ],
    quebec: [
      ["Programme de sélection des travailleurs qualifiés (PSTQ)","https://www.quebec.ca/immigration/permanente/travailleurs-qualifies"],
      ["Exigences du PSTQ","https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences"],
      ["Déclaration d’intérêt et invitations Arrima","https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/a-propos"]
    ],
    study: [
      ["Permis d’études — conditions d’admissibilité","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/etudier-canada/permis-etudes/admissibilite.html"],
      ["Étudier au Canada — démarches officielles","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/etudier-canada.html"]
    ],
    work: [
      ["Permis de travail — travailler au Canada","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/travailler-canada/permis.html"],
      ["Explorer les programmes d’immigration","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/immigrer-canada.html"]
    ],
    visit: [
      ["Visa de visiteur — conditions d’admissibilité","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/visiter-canada/admissibilite.html"],
      ["Visiter le Canada — préparer une demande","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/visiter-canada.html"]
    ],
    family: [
      ["Parrainage familial — catégories et démarches","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/immigrer-canada/parrainer-membre-famille.html"],
      ["Portail officiel de résidence permanente","https://prson-srpel.apps.cic.gc.ca/fr/login"]
    ],
    undecided: [
      ["Explorer les programmes d’immigration","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/immigrer-canada.html"],
      ["Venir au Canada — outil officiel d’orientation","https://www.canada.ca/fr/immigration-refugies-citoyennete/services/venir-canada-outil-immigration.html"]
    ]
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
    const controls = [...steps[currentStep].querySelectorAll("input,select")].filter(el => el.required);
    for (const control of controls) if (!control.reportValidity()) return false;
    return true;
  }
  next.addEventListener("click",()=>{if(!validateStep())return;currentStep=Math.min(currentStep+1,steps.length-1);updateStep();});
  previous.addEventListener("click",()=>{currentStep=Math.max(0,currentStep-1);updateStep();});

  function addAction(actions,title,description) {
    if (!actions.some(item=>item[0]===title)) actions.push([title,description]);
  }

  function makeReport(answers) {
    const actions = [];
    const program = labels.target_program[answers.target_program] || "Projet à préciser";
    let route = "Parcours à clarifier";
    if (answers.target_program==="express_entry") {
      route = "Résidence permanente fédérale · Entrée express";
      if (answers.work_experience==="none" || answers.work_experience==="under_1") {
        addAction(actions,"Vérifier le programme fédéral correspondant à votre expérience","Les programmes d’Entrée express n’ont pas tous les mêmes conditions. Pour le Programme des travailleurs qualifiés (fédéral), vérifiez notamment l’expérience qualifiée requise; le Programme de l’expérience canadienne et celui des métiers spécialisés ont leurs propres critères.");
      } else if (answers.work_location==="canada") {
        addAction(actions,"Examiner les critères de l’expérience canadienne","Vérifiez si vos emplois au Canada répondent aux critères du Programme de l’expérience canadienne, notamment la catégorie d’emploi, la période de référence et les heures admissibles.");
      } else if (answers.work_location==="outside_canada" || answers.work_location==="both") {
        addAction(actions,"Examiner les critères du Programme des travailleurs qualifiés (fédéral)","Comparez votre expérience réelle, vos fonctions principales, la durée et votre niveau linguistique aux critères officiels. Le titre du poste seul ne suffit pas à déterminer la classification professionnelle.");
      }
      if (answers.education_location==="outside_canada" && answers.credential_status!=="completed") {
        addAction(actions,"Vérifier l’évaluation des diplômes (EDE)","Pour le Programme des travailleurs qualifiés (fédéral), une EDE d’immigration peut être requise pour les études faites à l’étranger. Vérifiez l’organisme désigné et la validité du rapport avant de commander l’évaluation.");
      }
      if (answers.language_result!=="valid") addAction(actions,"Préparer un test linguistique reconnu","Planifiez un test accepté par le programme visé et vérifiez les seuils requis dans chacune des quatre compétences. Les résultats doivent être valides au moment prévu par les règles applicables.");
      if (answers.funds_status==="saving" || answers.funds_status==="sponsor" || answers.funds_status==="not_ready") addAction(actions,"Documenter les fonds et leur disponibilité","Vérifiez si une preuve de fonds est exigée pour le programme concerné. Préparez les justificatifs bancaires et l’explication de l’origine des fonds; certaines catégories bénéficient d’exemptions.");
    } else if (answers.target_program==="quebec") {
      route = "Résidence permanente au Québec · PSTQ / Arrima";
      addAction(actions,"Vérifier le volet du PSTQ correspondant à votre profession","Le Québec utilise le Programme de sélection des travailleurs qualifiés (PSTQ), organisé en volets. La profession principale et les renseignements déclarés dans Arrima influencent l’orientation et les invitations.");
      addAction(actions,"Vérifier les exigences de français et de scolarité du volet","Les seuils varient selon le volet et la profession. Ne transposez pas automatiquement les règles d’Entrée express au Québec.");
      if (answers.work_proofs!=="complete" && answers.work_experience!=="none") addAction(actions,"Préparer les preuves de vos fonctions et de votre expérience","Rassemblez des attestations détaillées, contrats et autres pièces cohérentes avec vos tâches réellement exercées.");
    } else if (answers.target_program==="study") {
      route = "Séjour temporaire · Études au Canada";
      addAction(actions,"Obtenir une admission auprès d’un établissement désigné","Vérifiez que l’établissement figure sur la liste officielle des établissements d’enseignement désignés (EED/DLI) et que le programme correspond à votre projet.");
      addAction(actions,"Préparer le financement des études et du séjour","Établissez un budget couvrant les droits de scolarité, les frais de subsistance et le transport pour vous et les membres de famille concernés.");
      addAction(actions,"Structurer votre projet d’études","Expliquez le choix du programme, sa cohérence avec votre parcours et vos objectifs, puis vérifiez les pièces demandées dans votre situation.");
    } else if (answers.target_program==="work") {
      route = "Séjour temporaire · Travail au Canada";
      addAction(actions,"Identifier la catégorie exacte de permis de travail","Vérifiez si votre projet relève d’un permis lié à un employeur, d’une dispense d’EIMT ou d’un permis ouvert. Les exigences varient selon la catégorie.");
      addAction(actions,"Vérifier l’offre d’emploi et les justificatifs de l’employeur","Ne payez pas pour une promesse d’emploi non vérifiable. Contrôlez l’identité de l’employeur et les démarches officielles applicables.");
      addAction(actions,"Préparer les preuves de qualification","Rassemblez diplômes, attestations, contrats et preuves de compétences correspondant au poste envisagé.");
    } else if (answers.target_program==="visit") {
      route = "Séjour temporaire · Visa visiteur";
      addAction(actions,"Décrire clairement le motif et la durée du séjour","Préparez un itinéraire cohérent, les dates envisagées, le lieu d’hébergement et, si nécessaire, une lettre d’invitation.");
      addAction(actions,"Documenter les ressources et les attaches au pays de résidence","Organisez les preuves financières et les éléments qui expliquent votre situation professionnelle, familiale ou patrimoniale et votre intention de quitter le Canada à la fin du séjour.");
    } else if (answers.target_program==="family") {
      route = "Résidence permanente · Parrainage familial";
      addAction(actions,"Identifier la catégorie exacte de parrainage","Les critères diffèrent selon que le parrainage concerne un époux, un conjoint, un enfant ou un autre membre de la famille. Vérifiez aussi le statut et la situation du répondant au Canada.");
      addAction(actions,"Rassembler les preuves de relation et d’état civil","Préparez les actes, preuves de relation et autres pièces exigées pour la catégorie retenue.");
    } else {
      route = "Orientation initiale · Choisir une voie adaptée";
      addAction(actions,"Comparer les voies d’immigration ou de séjour","Commencez par distinguer résidence permanente, études, travail, visite et parrainage. Les critères et les pièces ne sont pas interchangeables.");
    }

    if (answers.work_experience!=="none" && answers.work_proofs!=="complete" && answers.work_proofs!=="not_applicable") {
      addAction(actions,"Compléter les justificatifs d’expérience professionnelle","Selon le programme, rassemblez attestations détaillées, contrats, preuves de rémunération et autres pièces permettant de vérifier les périodes, heures et tâches réellement exercées.");
    }
    if (answers.timeline==="0_6") addAction(actions,"Établir un calendrier documentaire réaliste","Listez les documents à obtenir, les dates d’expiration des tests et évaluations, ainsi que les démarches dépendant d’organismes externes.");
    if (answers.family_status==="married" || answers.family_status==="common_law") addAction(actions,"Clarifier la composition familiale","Déterminez les membres de famille à déclarer, qu’ils accompagnent ou non le demandeur, et vérifiez les documents d’état civil requis.");
    addAction(actions,"Créer ou compléter votre dossier CanadaCase","Centralisez vos informations, vos pièces justificatives et vos échéances dans votre espace sécurisé.");

    const required = [...form.querySelectorAll("[required]")];
    const filled = required.filter(el=>String(el.value||"").trim()).length;
    const completion = required.length ? Math.round(filled/required.length*100) : 0;
    const sources = official[answers.target_program] || official.undecided;
    return {
      completion, actions, program, route,
      occupation: (answers.occupation||"").trim(),
      created_at:new Date().toISOString(),
      interpretation:"Le pourcentage mesure uniquement les réponses renseignées. Il ne représente ni un score CRS, ni une probabilité d’admission, ni une décision des autorités."
    };
  }

  function showReport() {
    latestAnswers = Object.fromEntries(new FormData(form).entries());
    latestReport = makeReport(latestAnswers);
    document.getElementById("result-title").textContent = "Votre feuille de route préparatoire";
    document.getElementById("result-summary").textContent = "Projet déclaré : "+latestReport.program+(latestReport.occupation ? " · Profession indiquée : "+latestReport.occupation : "")+". Voici les démarches à examiner en priorité.";
    document.getElementById("route-label").textContent = latestReport.route;
    document.getElementById("completion-score").textContent = latestReport.completion+" %";
    document.getElementById("action-count").textContent = latestReport.actions.length;
    const list=document.getElementById("action-list");list.replaceChildren();
    latestReport.actions.forEach(([title,description])=>{
      const li=document.createElement("li");
      const strong=document.createElement("strong");strong.textContent=title;
      const p=document.createElement("p");p.textContent=description;
      li.append(strong,p);list.append(li);
    });
    const sourcesList=document.getElementById("official-sources-list");sourcesList.replaceChildren();
    (official[latestAnswers.target_program]||official.undecided).forEach(([title,url])=>{
      const li=document.createElement("li");const a=document.createElement("a");
      a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=title+" ↗";
      li.append(a);sourcesList.append(li);
    });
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