# Déploiement — GitHub & GitHub Pages

## 1. Créer le dépôt et pousser le code

```bash
git init -b main
git add .
git commit -m "feat: F1 LEGENDS card collection"
git remote add origin https://github.com/<utilisateur>/<repo>.git
git push -u origin main
```

## 2. Activer GitHub Pages

1. Dépôt → **Settings → Pages**.
2. **Build and deployment → Source** : `GitHub Actions`.
3. Le workflow `.github/workflows/deploy.yml` se déclenche à chaque push sur `main` (ou manuellement via
   **Actions → Deploy to GitHub Pages → Run workflow**).
4. L'URL publiée est `https://<utilisateur>.github.io/<repo>/`.

## 3. Configuration Vite

```ts
// vite.config.ts
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
```

`base: './'` rend toutes les références d'assets relatives : le même build fonctionne sur un site de projet
(`/repo/`), un site utilisateur (`/`) ou un sous-dossier. Le routage utilise **HashRouter**, donc aucune
règle de réécriture 404 n'est nécessaire sur Pages.

Le **Paddock** ne demande aucun secret ni variable de déploiement : il utilise le cloud public de signalisation
PeerJS et bascule en salon local avec bots si ce service n'est pas joignable. Pour un usage à grande échelle, un
serveur PeerJS dédié peut être configuré plus tard, mais GitHub Pages reste suffisant pour le mode actuel.

Pour un domaine personnalisé servi à la racine, vous pouvez conserver `base: './'` ou forcer `base: '/'`.

## 4. Build local de contrôle

```bash
bun install
bun run typecheck
bun run build
bun run preview     # vérifie dist/ sur http://127.0.0.1:4173
```

## 5. Domaine personnalisé (optionnel)

1. Settings → Pages → **Custom domain**, saisir le domaine.
2. Chez le registrar, créer un `CNAME` vers `<utilisateur>.github.io` (ou les enregistrements A Pages pour un
   domaine apex).
3. Ajouter un fichier `public/CNAME` contenant le domaine si vous voulez que le build le conserve.

## 6. Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Page blanche, erreurs 404 sur `/assets/...` | base absolue sur un site de projet | garder `base: './'` |
| Rechargement d'une route → 404 | routage history sur Pages | le projet utilise déjà HashRouter (`/#/collection`) |
| Workflow rouge à `bun install` | lockfile absent/désynchronisé | committer `bun.lock`, relancer |
| Ancienne version affichée | cache CDN navigateur | vider le cache ou incrémenter la version |
| Données absentes après déploiement | stockage local lié à l'origine | normal : la collection est propre à chaque navigateur/origine |

## 7. Sauvegarde des joueurs

Le stockage étant local, un déploiement ne transporte aucune collection. Les joueurs peuvent exporter leur
sauvegarde JSON depuis **Paramètres → Exporter** et la réimporter sur un autre appareil ou une autre origine.
