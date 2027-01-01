# BizNC MCP

[![mcptry](https://mcptry.com/badge/nc.biznc/biznc)](https://mcptry.com/servers/nc.biznc/biznc)
[![M8ven Score](https://m8ven.ai/badge/mcp/kiou98-biznc-mcp-4fefqw?v=f6487d22945b6d3c60c9f1a0e3462409)](https://m8ven.ai/mcp/kiou98-biznc-mcp-4fefqw?s=readme)

Official public **Model Context Protocol (MCP)** server for [BizNC](https://biznc.nc/) — free access to New Caledonia's public business data (in French), with no account needed: 65,000+ RIDET company records, job offers, public tenders and awarded contracts, news, legal notices, official acts, business events, practical tools, and monthly economic observatory indicators. With a [BizNC Pro](https://pro.biznc.nc/) account, optional `biznc_pro_*` tools also let your assistant read and update your own workspace.

Serveur **MCP** public officiel de [BizNC](https://biznc.nc/) — accès gratuit et sans compte aux données économiques publiques de la Nouvelle-Calédonie : sociétés (RIDET), offres d'emploi, appels d'offres et marchés attribués, actualités, annonces légales, actes officiels, agenda, outils pratiques et observatoire économique. Avec un compte [BizNC Pro](https://pro.biznc.nc/), les outils facultatifs `biznc_pro_*` permettent aussi à l'assistant de lire et de compléter votre espace de travail.

- **Endpoint (Streamable HTTP):** `https://mcp.biznc.nc/mcp`
- **Documentation & setup guide:** https://biznc.nc/mcp.html
- **MCP Registry:** `nc.biznc/biznc`
- **Privacy policy:** https://biznc.nc/confidentialite.html
- **Terms of use:** https://biznc.nc/cgu.html
- **Contact:** contact@biznc.nc

## Quick setup

Add `https://mcp.biznc.nc/mcp` as a remote MCP server. Public tools need no authentication; your client asks you to sign in only when a `biznc_pro_*` tool is used:

- **Claude / Claude Desktop / Le Chat (Mistral) / ChatGPT (Business, Enterprise, Edu):** add a custom connector with URL `https://mcp.biznc.nc/mcp` (see [biznc.nc/mcp.html](https://biznc.nc/mcp.html)).
- **Claude Code:**
  ```bash
  claude mcp add --transport http biznc https://mcp.biznc.nc/mcp
  ```
- **JSON configuration (Cursor, VS Code, etc.):**
  ```json
  {
    "mcpServers": {
      "biznc": {
        "url": "https://mcp.biznc.nc/mcp"
      }
    }
  }
  ```

## Public tools (read-only, no account)

| Tool | Description |
| --- | --- |
| `biznc_search` | Search across all BizNC public datasets (companies, jobs, tenders, awards, news, legal notices, official acts, events, training, guides, tools, directories). |
| `biznc_facets` | Count matching results by type, sector, province, commune, contract type, and act type. |
| `biznc_document` | Open a single result by its `key` (full company record, tender with its lots and the same buyer's past contracts, or summary and source link; news returns title, date, source, and link only). |
| `biznc_offres_emploi` | Open job offers in New Caledonia, newest first, with source link to apply. |
| `biznc_societe` | Company record by RIDET number (6–7 digits) or name. |
| `biznc_appels_offres` | Open public tenders and consultations, lots included, sorted by deadline. Filters: `buyer`, `deadline_from`, `deadline_to`. |
| `biznc_opportunites` | Business opportunities for a trade (`metier`) or a company (`ridet`): matching open tenders, contracts about to end, companies in liquidation, competitor news, new rules and aids. Each result says why it is listed and whether it is established or inferred. |
| `biznc_agenda` | Upcoming business events (trade fairs, workshops, meetings). |
| `biznc_outils_pratiques` | BizNC practical tools (TGC tax, salaries, leave, calendar, templates). |
| `biznc_observatoire` | Monthly economic observatory indicators (start with `vue-ensemble`). |

## BizNC Pro tools (sign-in required)

These 10 tools act on the signed-in user's own BizNC Pro workspace (free Solo plan available). Sign-in uses OAuth 2.1 with PKCE on `pro.biznc.nc`; you choose read-only or read and write access, access lasts 90 days, and you can revoke it at any time from the account menu (« Assistants connectés »). Assistants are instructed to write only on your request or with your agreement.

| Tool | Access | Description |
| --- | --- | --- |
| `biznc_pro_espace` | Read | Workspace overview: teams, projects, teammates, recent cards and modules. |
| `biznc_pro_lister` | Read | Search or list saved modules, tender files, companies, people, projects, links and chats. |
| `biznc_pro_ouvrir` | Read | Open one card or module with its fields, rows, comments and messages. |
| `biznc_pro_annuaire` | Read | Look up a New Caledonia company from the workspace. |
| `biznc_pro_garder` | Write | Save chosen BizNC results in the right place (prospects, applications, agenda, regulatory watch, tender file). |
| `biznc_pro_creer_equipe` | Write | Create a team to share cards and modules. |
| `biznc_pro_enregistrer_carte` | Write | Create or update a card or module; only the fields sent are changed. |
| `biznc_pro_ajouter_ligne` | Write | Add a row to a module, kanban or list, send a team chat message, or post a comment. |
| `biznc_pro_modifier_ligne` | Write | Update a row of a module, kanban or list; only the fields sent are changed. |
| `biznc_pro_initialiser` | Write | Set up a whole workspace in one call (team, projects, contacts, modules). |

## Prompts

`emploi_pour_mon_profil`, `appels_offres_pour_mon_entreprise`, `veille_opportunites`, `prospects_pour_mes_services`, `veille_de_mon_secteur`, `tendances_economiques`, `veille_reglementaire`, `evenements_a_venir`.

## Example questions

- *« Quelles offres d'emploi de comptable sont ouvertes en Nouvelle-Calédonie ? »*
- *« Quels appels d'offres publics du BTP se terminent ce mois-ci ? »*
- *« Donne-moi la fiche de la société dont le RIDET est 0572370. »*
- *« Comment évolue l'emploi en Nouvelle-Calédonie d'après l'observatoire BizNC ? »*

## Limits & attribution

- Public tools: read-only, no authentication. BizNC Pro tools: sign-in required, and write access only if you grant it.
- Calls are logged for usage limits and statistics (tool name, search words and filters, errors, assistant type, hashed IP address) and erased after 400 days; see the [privacy policy](https://biznc.nc/confidentialite.html).
- Public tools: 60 requests/min per IP, 20 results per page (use `next_offset` to paginate), 12-month window on dated items (past contracts shown inside a tender record can be older).
- Daily watch: pass `new_since` (a date, or the `next_since` value of the previous response, copied as is) to get only what entered BizNC since then; `short: true` returns a compact version.
- Every response includes `generated_at`, `published_at`, `source_url`, and `biznc_url`. Please cite **BizNC** and keep links to the original sources.

## About this repository

The hosted server runs version 1.5.0. The source code in this repository is version 1.2.2, which covers the public read-only tools; the BizNC Pro tools are not part of it.
