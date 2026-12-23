# IT ATLAS – Azure DevOps extension

Read-only application CMDB and IT governance view for Azure DevOps Server 2022 and Azure DevOps Services.

- Publisher: `ORANDIF` · Extension id: `it-atlas` · Name: `IT ATLAS`
- Reads **Application CI** work items (scopes `vso.work` and `vso.project`, both read only). It never writes to a work item.
- Settings (project, work item type, field mapping, name, logo, accent colour) are saved with the Extension Data Service, so they are shared by everyone in the collection. Only the settings page, which sits in Project settings, can change them, and it is limited to project administrators.

## Layout

| File | Purpose |
|---|---|
| `hub/atlas.html`, `atlas.js` | Overview, Portfolio, Applications, Dependencies and CSV export (hub in the project navigation) |
| `hub/settings.html`, `settings.js` | Settings (Project settings > Extensions) |
| `hub/data.js` | Settings storage, work item loading, field matching and all rules (support status, risk, priority) |
| `hub/common.js` | Icons and small helpers shared by both pages |
| `hub/atlas.css` | Styles |

## Build

    npm install
    npm run package        # creates dist/ORANDIF.it-atlas-<version>.vsix

## Install (Azure DevOps Server, on-prem)

1. Collection settings > Manage extensions > Browse local extensions > Manage extensions > Upload new extension.
2. Upload the .vsix (the publisher `ORANDIF` must exist in the Marketplace/local gallery the first time; the upload dialog creates it on upload to the Marketplace).
3. Install into the project collection. IT ATLAS appears in the project navigation.

For on-prem without Marketplace access, publish with `tfx extension publish --service-url https://<server>/tfs --token <PAT>` after uploading as a gallery publisher with the same id.

## Security notes

- Settings are stored in collection-scoped Extension Data, which any signed-in user of the extension can write. The settings page limits editing to project administrators, but that is a screen-level check. So every stored value is validated again when it is loaded (logo must be a strict base64 image, colour a hex code, currency a short plain label) and escaped when shown.
- The page CSP allows scripts only from the extension itself.

## Page refresh

The current page and view settings (search, filters, steps, grouping) are kept in the browser tab, so F5 reopens the same page. A link opened directly with a #page address always wins.
