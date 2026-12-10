# Suivi des invitations CanadaCase

## Parcours actuel

- Un candidat connecté copie son lien personnel depuis le menu de compte.
- Le lien transporte son identifiant de compte dans le paramètre `ref`.
- Lors d'une inscription par e-mail, l'application transmet ce code dans les métadonnées d'inscription.
- Un trigger privé observe la création du compte et enregistre le parrain et le nouveau compte dans `public.referral_signups`.
- Le candidat peut consulter le nombre d'inscriptions attribuées et les dates des dernières inscriptions depuis « Suivre mes invitations ».

## Protection des données

- La table ne stocke aucune adresse e-mail ni nom des personnes invitées.
- RLS est activée.
- Un utilisateur authentifié ne peut lire que les lignes où il est le parrain.
- Le navigateur ne dispose d'aucun droit d'insertion, de modification ou de suppression.
- Le trigger ignore les codes absents, invalides ou auto-référents et ne doit pas bloquer la création d'un compte.
- Le parcours Google OAuth ne transmet pas encore le code de parrainage.

## Limites métier

Ce module mesure uniquement les inscriptions attribuées. Il ne crée aucun système de points, paiement, commission ou récompense. Toute règle d'avantage devra être définie et validée avant d'être annoncée aux utilisateurs.
