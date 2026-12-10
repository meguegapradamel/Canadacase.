# CanadaCase — Diagnostic préparatoire immigration

## Objectif
Offrir un questionnaire d'orientation progressif inspiré des bonnes pratiques UX observées sur les plateformes d'accompagnement. Le diagnostic identifie les informations manquantes et propose des actions documentaires. Il ne calcule pas de score CRS et ne rend aucune décision d'admissibilité.

## Parcours livré dans cette première phase
- Profil général et programme envisagé.
- Études et état de l'évaluation des diplômes.
- Expérience professionnelle et justificatifs.
- Tests linguistiques, préparation financière et calendrier.
- Feuille de route affichée à la fin du questionnaire.
- Enregistrement privé dans Supabase après connexion.

## Données et sécurité
La table `public.profile_assessments` conserve les réponses déclarées et le rapport généré. RLS est activé. Chaque utilisateur authentifié ne peut lire, créer, modifier ou supprimer que ses propres lignes via `auth.uid() = user_id`. Aucun accès anonyme n'est accordé. Les champs à forte sensibilité (numéro de passeport, coordonnées bancaires, données médicales) ne sont pas demandés.

## Limites
- Le pourcentage affiché mesure uniquement le taux de champs renseignés.
- Les recommandations sont des rappels préparatoires, pas des conseils juridiques personnalisés.
- Les critères, seuils, fonds exigés et règles de sélection changent : le candidat doit consulter les sources officielles avant toute décision.
- La page ne remplace pas le dossier immigration déjà disponible dans CanadaCase.

## Suite prévue
1. Historique des bilans dans le tableau de bord candidat.
2. Export PDF propre du bilan.
3. Reprise automatique des données utiles dans un nouveau dossier, après confirmation du candidat.
4. Programme de parrainage avec prévention des abus et suivi des conversions.
5. Connexion Google uniquement après configuration et test OAuth dans Supabase Auth.