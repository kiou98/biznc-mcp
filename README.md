# BizNC MCP

[![mcptry](https://mcptry.com/badge/nc.biznc/biznc)](https://mcptry.com/servers/nc.biznc/biznc)

Official public **Model Context Protocol (MCP)** server for [BizNC](https://biznc.nc/) — free, read-only, no-account access to New Caledonia's public business data (in French): 65,000+ RIDET company records, job offers, public tenders and awarded contracts, news, legal notices, official acts, business events, practical tools, and monthly economic observatory indicators.

Serveur **MCP** public officiel de [BizNC](https://biznc.nc/) — accès gratuit, sans compte et en lecture seule aux données économiques publiques de la Nouvelle-Calédonie : sociétés (RIDET), offres d'emploi, appels d'offres et marchés attribués, actualités, annonces légales, actes officiels, agenda, outils pratiques et observatoire économique.

- **Endpoint (Streamable HTTP, no auth):** `https://mcp.biznc.nc/mcp`
- **Documentation & setup guide:** https://biznc.nc/mcp.html
- **MCP Registry:** `nc.biznc/biznc`
- **Privacy policy:** https://biznc.nc/confidentialite.html
- **Terms of use:** https://biznc.nc/cgu.html
- **Contact:** contact@biznc.nc

## Quick setup

Add `https://mcp.biznc.nc/mcp` as a remote MCP server (no authentication):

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

## Tools (read-only)

| Tool | Description |
| --- | --- |
| `biznc_search` | Search across all BizNC public datasets (companies, jobs, tenders, awards, news, legal notices, official acts, events, training, guides, tools, directories). |
| `biznc_facets` | Count matching results by type, sector, province, commune, contract type, and act type. |
| `biznc_document` | Open a single result by its `key` (full company record, or summary and source link; news returns title, date, source, and link only). |
| `biznc_offres_emploi` | Open job offers in New Caledonia, newest first, with source link to apply. |
| `biznc_societe` | Company record by RIDET number (6–7 digits) or name. |
| `biznc_appels_offres` | Open public tenders and consultations, sorted by deadline. |
| `biznc_agenda` | Upcoming business events (trade fairs, workshops, meetings). |
| `biznc_outils_pratiques` | BizNC practical tools (TGC tax, salaries, leave, calendar, templates). |
| `biznc_observatoire` | Monthly economic observatory indicators (start with `vue-ensemble`). |

## Prompts

`emploi_pour_mon_profil`, `appels_offres_pour_mon_entreprise`, `prospects_pour_mes_services`, `veille_de_mon_secteur`, `tendances_economiques`, `veille_reglementaire`, `evenements_a_venir`.

## Example questions

- *« Quelles offres d'emploi de comptable sont ouvertes en Nouvelle-Calédonie ? »*
- *« Quels appels d'offres publics du BTP se terminent ce mois-ci ? »*
- *« Donne-moi la fiche de la société dont le RIDET est 0572370. »*
- *« Comment évolue l'emploi en Nouvelle-Calédonie d'après l'observatoire BizNC ? »*

## Limits & attribution

- Read-only, no authentication, no personal data stored.
- 60 requests/min per IP, 20 results per page (use `next_offset` to paginate), 12-month window on dated items.
- Every response includes `generated_at`, `published_at`, `source_url`, and `biznc_url`. Please cite **BizNC** and keep links to the original sources.
