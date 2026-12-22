# SEASTRONG planting planner

Compare designs for planting corals, seagrass and mangroves: expected survival and growth from published studies, and the chance that a design detects a difference between two methods.

- `model.js` survival, heat, growth and the simulation. `node test.js` checks it against the reference results in `test-reference.json`.
- `evidence.js` what each study found, how it was read, and the points drawn on the chart. Add a study here, then update its curve in `model.js`.
- `app.js`, `planner.css` the page. No outside requests, no tracking.
