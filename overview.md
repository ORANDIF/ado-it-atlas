# IT ATLAS

A read-only application CMDB and IT governance view for Azure DevOps.

IT ATLAS reads your **Application CI** work items and shows, in one place, what needs a decision: which applications are out of support, on extended support or about to lose vendor support, which risk acceptances are missing or expiring, and what depends on what.

## What you get

- **Overview**: a governance score, support status cards, the applications that need attention first, the blast radius of each application, a risk matrix by business criticality and a forecast of when vendor support ends.
- **Portfolio**: the red, amber, green and grey position of every application, grouped by IT Domain or owner, with the applications in each group one click away.
- **Applications**: a searchable, filterable list that you can export to CSV. Use Columns to add any work item field as a column; the choice is saved in your browser for the project and goes into the CSV too. Open one to see every field of its work item, grouped as on the form, plus what it depends on and what uses it.
- **Dependencies**: a map of what an application depends on and what uses it, up to five steps in each direction (three by default), with a type-to-find picker, zoom and fit. Lines never cross boxes.
- **Settings** (Project settings, for project administrators only): the app name, logo and accent colour, the project and work item type to read, and which work item field feeds which part of the app. Fields are matched by name automatically.

## Read only

- Only the `vso.work` scope is requested.
- IT ATLAS never creates, changes or deletes a work item.
- People see the same work items they can already see in Azure DevOps.

## Dependencies

Use the built-in **Predecessor** link. If Customer Portal needs API Gateway, open Customer Portal, add a Predecessor link to API Gateway. IT ATLAS then shows *Depends on: API Gateway* on Customer Portal and *Used by: Customer Portal* on API Gateway.

## Upgrading from 1.0.x

Version 1.1 is a rewrite. It reads Application CI work items instead of keeping its own records. The older Lansweeper import, CI inventory, mapping and relationship write-back are gone. Data saved by 1.0.x is not deleted, but IT ATLAS no longer reads it, and the name, logo and colour start from the defaults, so set them again in Project settings.

## Permissions

IT ATLAS asks for `vso.work` (read work items) and `vso.project` (read the project list for the settings page). Neither allows changes.

## Application page

The application page follows the work item form. Groups and fields are read from the work item type, in the order the form shows them, so a new field or group appears without an extension update. Administrators can switch to the standard IT ATLAS groups in Project settings. Nothing is editable.

## Dependencies map

A colour key sits under the map. Administrators choose up to two extra details for each box in Settings (Dependencies map). An application that is part of a loop is shown again as a dashed box, so every column is a true number of steps.

The map shows each column's count, a one-line total under the title, and one trunk line per box. Links between two boxes in the same column are faint dashed lines. A tick box under the map switches them on or off. They are on for small maps and off for large ones, and always appear when you hover either box.

## Connection modes

To show how a dependency is routed, type the mode in the comment of the Predecessor link on the application that depends on the other, for example ESB or ESB, Direct. Modes are set in Settings (Connection modes). The tag appears on the Dependencies map and in the Depends on and Used by lists. If a mode has an application name, that application's page lists every connection through it and what breaks if it fails. A link with no comment is treated as direct. On the map the tag sits inside the box of the connected application. Text that matches no mode is flagged only in the lists, never on the map.

In Settings, the application of a connection mode can be a work item ID (exact) or the application title. The matched application shows a Connection mode tag at the top of its page.
