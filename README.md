# IT ATLAS – Azure DevOps extension

Lightweight CMDB hub for Azure DevOps Server / Services.

- Publisher: `ORANDIF` · Extension id: `it-atlas` · Name: `IT ATLAS`
- Data is stored with the Extension Data Service (collection scope, document `it-atlas/state`).

## Build

    npm install
    npm run package        # creates dist/ORANDIF.it-atlas-<version>.vsix

## Install (Azure DevOps Server, on-prem)

1. Collection settings > Manage extensions > Browse local extensions > Manage extensions > Upload new extension.
2. Upload the .vsix (the publisher `ORANDIF` must exist in the Marketplace/local gallery the first time; the upload dialog creates it on upload to the Marketplace).
3. Install into the project collection. IT ATLAS appears in the project navigation.

For on-prem without Marketplace access, publish with `tfx extension publish --service-url https://<server>/tfs --token <PAT>` after uploading as a gallery publisher with the same id.
