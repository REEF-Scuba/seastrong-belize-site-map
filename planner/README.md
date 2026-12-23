# SEASTRONG planting planner

A simulation model for restoration plantings of mangroves, seagrass and corals in southern Belize. A design is narrowed one decision at a time: ecosystem, species, method, date and layout, with the studies beside each choice. It is then planted 4,000 times through summers and storms from the record. The page shows what the experiment could detect, how much would survive, how much living area it would hold, when it could first reproduce, and what the result depends on.

Working draft, December 2026. Not yet peer reviewed.

Plain HTML, CSS and JavaScript. No build step, no outside requests, no tracking. A design is saved in the link.

## Files

| File | What it holds |
|---|---|
| `index.html`, `planner.css`, `charts.css` | The page shell and its look |
| `app.js` | The nine steps, results, saving and links |
| `model.js` | Survival, heat, storms, layouts and the statistical tests. Used by the page, the worker and the tests |
| `grow.js` | Growth, living area, breeding, life cycle and the projection to 2047 |
| `worker.js` | Runs the simulation in the background |
| `evidence.js` | Every study, species and method, the points drawn on the graphs, and how far each value can be trusted |
| `rates.csv`, `rates.js` | The shared table of rates, as a file to download and as the page shows it |
| `story.js` | The text for ecosystems, species and layouts |
| `climate.js` | Yearly heat at the Snake Cayes (1985 to 2026) and storms within 100 km (1951 to 2026) |
| `portmap.js` | Habitat maps for step 1 |
| `art.js`, `charts.js`, `trail.js`, `run.js` | Drawings, graphs, the line between decisions, the 4,000 lights |
| `test.js`, `test-reference.json` | `node test.js` checks the model |

## One simulated run

1. Draw how well each method does. Survival without extreme heat or storms is `S(t) = exp(-exp(a) * t^k)`, with `t` in years. At `k = 1` the yearly risk stays the same. Under 1 it falls with time, above 1 it rises. `se` is the uncertainty of the median planting and `sd` is how much plantings differ. Both act on `a`.
2. Draw four summers in sequence from the heat record and four storm seasons from the storm record. The default is the last 12 summers. They form a ring, with 2015 after 2026, so that each summer is used equally often. A planting meets one or two of them before the surveys, and the rest only in the projections.
3. Draw the Cayes. Half of the spread between plantings lies between Cayes and half between runs. The two methods share 70% of it at a Caye, as they did in Lewis et al. 2025. For corals each Caye also draws how much heat its corals bear at the same satellite reading.
4. Plant every piece in a patchy 25 by 20 m site and count the survivors in August 2028 and in March 2029. August 2028 is the follow-up survey at the end of the second field season. March 2029 is an option that is not planned, and about the latest date that leaves time for analysis and publication before the project ends in February 2031. Each survey is tested on its own.
5. Run the test that fits the layout, two-sided, at the 5% level. It detects the better method when it names the one that would have more survivors at an average Caye in that run, with the method's luck in that run included.

Run `i` always meets the same weather and chance, whatever the design, so designs can be compared fairly.

Survival, the tests and the bands of survival use 4,000 runs. Living area at the surveys, the share able to breed, the whole picture and each design change use 1,500, each assumption 800.

The 5% level holds for the Cayes planted. A statement about Cayes in general would take each Caye as one replicate, and more Cayes.

## Heat

Heat is in °C-weeks (degree heating weeks). One °C-week is one week at 1 °C above the average of the warmest month, and only days at least 1 °C above it count. The values are the yearly highest 12-week sums.

The share killed in a summer is `1 / (1 + exp(adv - slope * (ln(heat / heat50) - tolerance)))`. For elkhorn and staghorn `heat50`, `slope`, the shift of Belize and the spread between reefs are a joint fit to two kinds of data. The first is the final count of 68 reefs in Florida after the summer of 2023, set against the peak heat at each reef. It comes from the open survey table of Manzello et al. 2025 (github.com/jrcunning/FLAcro23): counts from mid-December on for Miami and Biscayne, where corals went on dying after the peak, and from November on elsewhere. The curves printed in that paper use the heat on the day of each count, so they are not used here. The second is losses counted or described on about a dozen reefs in Mexico, the Dominican Republic, Colombia, Barbados, the Turks and Caicos and Belize between 2015 and 2024. Each reef has its own tolerance, and about 7% of the corals counted in Florida are taken to have died of other causes. Half of the cloned corals die at 10.5 °C-weeks (80% range 9.4 to 11.5) for elkhorn and at 10.2 (9.4 to 10.9) for staghorn, which is no clear difference. With other cut-off dates or weights both stay between 10.0 and 11.1. Losses of elkhorn at San Andrés (Colombia) are left out, because the study does not lay them to heat.

`adv` is the advantage of young bred corals, in log odds of living. The fit gives 1.4 ± 0.8 from deaths alone and 2.6 ± 0.8 from all health classes. The model takes 1.6 ± 1. With 2.6 ± 0.8 about 78% of the bred elkhorn planted in March 2027 would be alive in August 2028 in place of 70%, and the power would be 97% in place of 91%. The advantage fades evenly from age five to none at ten.

The curves of mountainous star coral and the brooding corals are estimates.

## Growth, breeding and the life cycle

Living area is the size of a survivor at its age, times the share alive. Sizes come from measured growth: elkhorn (Lirman 2000, Mendoza Quiroz et al. 2023), staghorn (Ware et al. 2020, Henry et al. 2021) and red mangrove (Robles Sánchez et al. 2021, Elster 2000, Reyes Chargoy and Tovilla Hernández 2002 and Craig et al. 2020, with crown width from Price et al. 2024). The area is worked out from the mean diameter. The spread of sizes between corals would add between 9 and 36% for staghorn. Growth does not slow in hot years, which works the other way.

The whole picture joins the three: the number alive, new corals or seedlings, and the size of each. It moves in steps of a quarter of a year for the first ten years and of a year after that, and every summer and storm falls on its date. Both methods of a run meet the same weather. The lines are medians and the bands hold half of the runs. The crossing is the date on which the median of one method overtakes that of the other. That is not the share of runs in which one method holds more, so the page gives both.

The share able to breed rises with size, and with age for elkhorn and red mangrove. The life cycle of staghorn is measured (Mercado-Molina et al. 2015), and so is that of red mangrove in a wild forest (López-Hoffman et al. 2007). For planted red mangrove and for elkhorn it is worked out from growth and survival, with the formula of Crouse et al. 1987 for a stage of fixed length.

The projection to 2047 carries the survival curves on. For red mangrove the plantings behind the curve were followed for 4.6 years at most, so from the fifth year on young trees lose at least 5% a year and flowering ones 2%. In the wild forest saplings lost 15% and trees 4%.

## Assumptions

- storm losses, except of elkhorn fragments (Forrester et al. 2014, Vallès et al. 2026, Garrison and Ward 2008), bred elkhorn (Mendoza Quiroz et al. 2023), staghorn fragments (Calle-Triviño et al. 2020, borrowed for bred staghorn), nursery-grown red mangrove (Lewis et al. 2025, in part) and turtle grass sods (Ruiz-Diaz et al. 2024)
- that a tropical storm takes three tenths of what a hurricane takes
- the heat curves of mountainous star coral and the brooding corals
- the patchiness of the ground
- how much tougher the survivors of a hot summer are: halfway between no effect and full selection
- rooted red mangrove branches: none of 110 cuttings lived in the one study found that planted them (Elster and Perdomo 1999). The model leaves room for better-rooted plants, so a median planting keeps 13% after a year, with a wide uncertainty
- rooted white mangrove branches: between the two field groups in that study and nursery seedlings
- bred staghorn after the first 16 months: survival takes the shape of the fragment curve, growth that of nursery colonies, and the advantage in heat comes from bred elkhorn
- planted turtle grass seedlings do as well as seedlings that settle by themselves (Whitfield et al. 2004, Kaldy and Dunton 1999)
- bred elkhorn loses 1.5% a year in calm years. None of the 45 followed died before 2023, so this is a cautious value

## Evidence marks

`strong`: several field studies agree. `fair`: few, distant or mixed field data. `thin`: one small study, a borrowed value or an assumption. On the page every mark carries its reason. The table of rates shows how each value was worked out.

## Checks

- `node test.js` compares the layouts with a second, independently written program, at fixed survival and without weather (the largest gap must stay under 0.025). It prints the results of eleven designs, checks sizes at known ages against the studies, and checks that the bands, the projection and the life cycle agree with the counted runs.
- In December 2026 the full simulation was written a second time from this description, in another language and with other random numbers, and a third time as a numerical integration. For elkhorn, staghorn and red mangrove all three agree on survival and statistical power to within two percentage points. The second program also works out living area through the years: 204 numbers for the three species, from planting to 2047, agree within the tolerance set for each (7% for areas).

## Adding a study

Add it to `STUDY` in `evidence.js`, with how it was read: `full` for start to finish, `main` for methods and results, `part` for an abstract or summary, or `data`. Add its point to the method. If it changes the picture, refit the curve in `MAT` in `model.js`, run the tests, and build the table of rates again.

## Data

Heat: NOAA Coral Reef Watch, daily 5 km product. Storms: IBTrACS v04r01. Seagrass and reef habitat: Allen Coral Atlas, CC BY 4.0. Mangroves: Global Mangrove Watch, CC BY 4.0.
