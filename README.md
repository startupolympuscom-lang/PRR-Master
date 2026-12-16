# Prestige Rent Road — site & espace agence

Site public de réservation (LCD, LLD, avec chauffeur) avec contrat FR/AR signé en ligne, et back-office complet : réservations, états des lieux photo 360°, dommages, factures, échéanciers LLD, clients, parc et rentabilité.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:3000
```

Production : `npm run build && npm start`.

Sans `DATABASE_URL`, l'application utilise une base Postgres embarquée (PGlite) stockée dans `.data/`. Les tables sont créées et le parc de démonstration est inséré au premier lancement.

## Configuration (`.env.local`)

| Variable | Rôle |
| --- | --- |
| `DATABASE_URL` | Chaîne de connexion Postgres (Neon). Si elle est définie, le driver `@neondatabase/serverless` est utilisé. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Identifiants de l'espace agence (`/admin`). Par défaut : `admin@prestigerentroad.ma` / `prestige2026`. **À changer en production.** |
| `AUTH_SECRET` | Clé de signature de la session admin (chaîne aléatoire longue). |

## Où trouver quoi

- **Site public** : `/` (accueil), `/flotte`, `/reserver` (formule → dates → véhicule → conducteur → contrat + signature).
- **Contrat** : `/contrat/PRR-AAAA-NNNN`, imprimable en A4 (recto contrat, verso conditions générales).
- **Espace agence** : `/admin`
  - *Réservations* : statut, paiements (payé / à payer à la livraison), contrat, états des lieux départ et retour (8 angles photo, visionneuse 360°, dommages R/B/C), retour avec ou sans dommages.
  - *Factures* : génération depuis une réservation ou manuelle, payée/impayée, impression PDF. Les *paramètres* contiennent les coordonnées légales (ICE, RC, IF, patente, RIB, TVA…).
  - *Clients* : base clients ; les clients LLD reçoivent automatiquement une facture par mois de contrat, et on peut saisir des paiements antérieurs.
  - *Parc* : tous les véhicules. Le statut propriété ou partenaire n'est jamais affiché côté client. Pour les véhicules en propre : prix, échéances payées et restantes, assurance, tarifs, et calcul du point mort.
  - *Paramètres* : coordonnées de l'agence et logos clients.

## Logos clients

Déposez les fichiers (PNG/SVG, fond transparent de préférence) dans `public/clients/`, ou importez-les depuis *Admin → Paramètres*. Ils apparaissent dans la section « Ils nous font confiance » de l'accueil.
