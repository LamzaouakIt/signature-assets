# signature-assets

## Configuration des adresses (admin)

Page : `/admin.html` — protégée par identifiant / mot de passe.

Dans Netlify → *Site configuration → Environment variables*, définir :

| Variable | Rôle |
|---|---|
| `ADMIN_USER` | identifiant administrateur |
| `ADMIN_PASSWORD` | mot de passe administrateur |
| `ADMIN_SECRET` | (optionnel) clé de signature des sessions ; sinon `ADMIN_PASSWORD` est utilisé |

Redéployer après modification des variables. Les adresses sont stockées dans Netlify Blobs
(store `signature-config`). Tant que rien n'a été enregistré, la liste par défaut est utilisée.
Une session admin dure 8 h.
