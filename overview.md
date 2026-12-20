# IT ATLAS

A lightweight, visual CMDB that lives inside Azure DevOps.

## What it does

- **Service map** – an interactive architecture view of every application: tiers, flows, servers, network zones, and what breaks if a component fails.
- **Applications** – a sortable, filterable list with criticality, owner, RTO, data classification and lifecycle risk (end of life, end of support, stale, missing DR).
- **CI inventory** – servers, network devices and hypervisors with lifecycle health.
- **Lansweeper import** – upload a Lansweeper CSV export (a ready-made SQL query is included) and review new, changed and missing CIs before applying.
- **Mapping** – drag servers onto application tiers, draw flows, switch between Production and DR, or bulk-map from CSV.
- **Settings** – configure the product name and logo.

## Data

All data is stored in your Azure DevOps collection through the Extension Data Service, so it stays on your server and is shared by everyone who can open the extension. A JSON backup can be downloaded and restored from Settings.

## Getting started

1. Open **IT ATLAS** in the project navigation.
2. Clear the sample data from the notice in the left menu.
3. Import your servers from Lansweeper, create an application, and map its tiers.
