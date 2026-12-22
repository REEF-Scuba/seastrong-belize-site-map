# SEASTRONG planting planner

Plan a planting in Belize one decision at a time: ecosystem, species, method, date, layout. The studies sit beside each choice. The design is then planted 4,000 times through real summers and real storms, and the page shows what it would be likely to teach you.

Plain HTML, CSS and JavaScript. No build step, no outside requests, no tracking. A plan is saved in the link.

## Files

| File | What it holds |
|---|---|
| `index.html`, `planner.css` | The page shell and its look |
| `app.js` | The nine steps, results, saving and links |
| `model.js` | The simulation. Used by the page, the worker and the tests |
| `worker.js` | Runs the seasons in the background |
| `evidence.js` | Every study, species and method, with the points drawn on the charts |
| `story.js` | The text for ecosystems, species and layouts |
| `climate.js` | Yearly heat at the Snake Cayes (1985 to 2026) and storms within 100 km (1951 to 2026) |
| `portmap.js` | Habitat maps for step 1 |
| `art.js`, `charts.js`, `trail.js`, `run.js` | Drawings, charts, the line between decisions, the 4,000 lights |
| `test.js`, `test-reference.json` | `node test.js` checks the model |

## One simulated season

1. Draw how well each method really does. Survival without extreme weather is `S(t) = exp(-exp(a) * t^k)`, with `t` in years. `se` is how unsure we are of the typical planting and `sd` is how much plantings differ. Both act on `a`.
2. Draw four summers as a run from the heat record and four storm seasons from the storm record.
3. Draw the Cayes. Half of the spread between plantings is between Cayes and half between seasons. The two methods share 70% of it at a Caye, as they did in Lewis et al. 2025.
4. Plant every piece in a patchy 25 by 20 m site and count who is alive on 29 February 2028 and 28 February 2031. If the first check would come before about five months, it moves to one year after planting.
5. Run the test that fits the layout at the 5% level. An answer is right when it names the method that would do better at an average Caye in that season.

Season `i` always meets the same weather and luck, whatever the design, so designs can be compared fairly.

## What rests on studies, and what on us

From studies: the survival curves (the points are in `evidence.js`), the heat curves for elkhorn and staghorn (Manzello et al. 2025), the advantage of bred corals in heat (Miller et al. 2024), storm losses for elkhorn fragments (Forrester et al. 2014) and turtle grass sods (Ruiz-Diaz et al. 2024), and the fading of turtle grass (Fietz et al. 2026).

Our assumptions:

- storm losses for every other method, and that a tropical storm takes three tenths of what a hurricane takes
- heat curves for mountainous star coral and the brooding corals
- how patchy the ground is
- how far Belize’s corals differ from Florida’s in heat tolerance (a small random shift each season), and how much tougher the survivors of a hot summer are (halfway between no effect and full selection)
- rooted red mangrove branches: none of 110 cuttings lived in the one study we found that planted them (Elster and Perdomo 1999). We leave room for better-rooted plants, so a typical planting keeps 13% after a year, with wide doubt
- rooted white mangrove branches: between the two field groups in that study and nursery seedlings
- bred staghorn: the first 16 months come from Florida (Henry et al. 2021). Later years take the shape of the fragment curve, and the advantage in heat comes from other bred corals (Miller et al. 2024)
- planted turtle grass seedlings do as well as seedlings that settle by themselves (Whitfield et al. 2004, Kaldy and Dunton 1999)
- bred corals lose 1.6% a year. None of the 43 followed died, so this is a cautious upper bound

## Checks

`node test.js` compares the layouts with Figure 6 of the Belize pre-visit report, at fixed survival and without weather. The largest gap should stay under 0.02. It then prints the results for eleven designs.

## Adding a study

Add it to `STUDY` in `evidence.js`, with how it was read: `full`, `part` for an abstract or summary, or `data`. Add its point to the method. If it changes the picture, refit the curve in `MAT` in `model.js` and run the tests.

## Data

Heat: NOAA Coral Reef Watch, daily 5 km product. Storms: IBTrACS v04r01. Seagrass and reef habitat: Allen Coral Atlas, CC BY 4.0. Mangroves: Global Mangrove Watch, CC BY 4.0.
