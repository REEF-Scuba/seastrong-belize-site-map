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
| `climate.js` | Yearly heat at the Snake Cayes (1985 to 2026) and the strongest storm wind there in each year with 34 knots or more (1951 to 2026) |
| `portmap.js` | Habitat maps for step 1. The outline of the land is approximate: it marks where Sentinel-2 images never show open water, in cells of 120 m, smoothed |
| `art.js`, `charts.js`, `trail.js`, `run.js` | Drawings, graphs, the line between decisions, the 4,000 lights |
| `test.js`, `test-reference.json` | `node test.js` checks the model |

## One simulated run

1. Draw how well each method does. Survival without extreme heat or storms is `S(t) = exp(-exp(a) * t^k)`, with `t` in years. At `k = 1` the yearly risk stays the same. Under 1 it falls with time, above 1 it rises. `se` is the uncertainty of the median planting and `sd` is how much plantings differ. Both act on `a`.
2. Draw four summers in sequence from the heat record, how hard each of them hits for its satellite heat, and four storm seasons from the storm record. The summer of 2027 comes from 2016, 2019 and 2024, the three of the last 12 that followed an El Niño winter (Oceanic Niño Index of 0.9 °C or more from January to March), because a very strong El Niño is under way in December 2026. The summers after it come in sequence from the last 12, which form a ring, with 2015 after 2026, so that each is used equally often. Two other settings leave El Niño out: four summers in sequence from the last 12, or from all 42 years. The link was tested on the record of the Snake Cayes: 1.72 °C-weeks more (standard error 0.56) for each degree of the index, next to a linear trend. In forecasts of each year from 2000 on, made from the years before it alone, the index lowers the mean error from 3.3 to 2.9 °C-weeks, and after El Niño winters from 4.6 to 3.4. A planting meets one or two of them before the surveys, and the rest only in the projections.
3. Draw the Cayes. Half of the spread between plantings lies between Cayes and half between runs. The two methods share 70% of it at a Caye, as they did in Lewis et al. 2025. For corals each Caye also draws how much heat its corals bear at the same satellite reading.

   Storms: the loss depends on the strongest sustained wind at the Cayes. `logit(loss) = middle + spread * z + gust * (wind - 75) / 10`, where `z` is drawn once for each storm and shared by both methods. `storm` holds the middle 80% of places at 75 knots, and `gust` how fast the log odds rise with the wind. Both come from one fit to 44 counts and descriptions from 1961 to 2022, each set against the wind at its own place. Losses are those beyond the usual deaths of the same time. Under 34 knots a storm takes nothing. The winds were worked out from the tracks of IBTrACS v04r01: from 2001 on with the measured extent of the winds in each quarter of the storm, before that with a usual profile, which was off by about a fifth in either direction in 344 later cases. The count for staghorn in Florida uses the open data of van Woesik et al. 2021 (2,373 planted corals during Hurricanes Isaac and Irma).
4. Plant every piece in a patchy 25 by 20 m site and count the survivors in August 2028 and in March 2029. August 2028 is the follow-up survey at the end of the second field season. March 2029 is an option that is not planned, and about the latest date that leaves time for analysis and publication before the project ends in February 2031. Each survey is tested on its own.
5. Run the test that fits the layout, two-sided, at the 5% level. It detects the better method when it names the one that would have more survivors at an average Caye in that run, with the method's luck in that run included.

Run `i` always meets the same weather and chance, whatever the design, so designs can be compared fairly.

Survival, the tests and the bands of survival use 4,000 runs. Living area at the surveys, the share able to breed, the whole picture and each design change use 1,500, each assumption 800. These are the first of the 4,000 runs. The present design is known for all 4,000, so the luck of the first ones is known too. It is taken off as far as the changed design shares it (a control variate), which leaves a typical error of about one percentage point.

The 5% level holds for the Cayes planted. A statement about Cayes in general would take each Caye as one replicate, and more Cayes.

## One parent or many

For elkhorn and staghorn the model can also compare two ways of planting fragments. Mixed plots hold fragments of all parent colonies, one-parent plots those of a single colony. Both kinds draw on the same parents, so on average they survive equally well unless mixing itself changes survival.

Every run draws the parents. They differ in calm years (standard deviation of 0.3 in the log odds of living), from Caye to Caye (0.5) and in heat (1.6 in a summer that kills half). The first two come from an own analysis of the open data of van Woesik et al. 2021: 21,822 staghorn corals of 262 parents in 158 plantings in Florida, where parents differed by 0.33 in general and by another 0.55 from one planting to the next. The third is an own estimate from Pausch et al. 2018. Together they give about 1.3 after a severe summer, against 1.5 in the planting of Pausch et al. In the comparison of bred and cloned corals the parents of the fragments differ in calm years only.

Parents that stand close together may be copies of one individual. The chance is set to 0.7 for elkhorn and 0.9 for staghorn among close neighbors, 0.1 and 0.4 on the same reef, and none on separate reefs (Irwin et al. 2017, Porto-Hannes et al. 2015, Canty et al. 2021, Drury et al. 2019). Copies share all their traits.

Every run is worked out twice, with the same weather, parents and chance. The first time mixing has no effect, as in both field experiments with corals (Ladd et al. 2017, Clements et al. 2026). The second time it adds 0.75 to the log odds of living, as much as the fall in disease from 43% to 26% in one nursery (Brown et al. 2022). This benefit rises with the chance that two corals of a mixed plot are different individuals, and has its full size with eight different parents.

Three tests are made. The paired t test of the layout asks for an effect of mixing. The Cochran-Mantel-Haenszel test asks whether survival depends on the parent within the mixed plots, with each plot as a stratum. The Pitman-Morgan test asks whether one-parent plots vary more than mixed ones. Without blocks it is a ratio of variances.

## Heat

Heat is in °C-weeks (degree heating weeks). One °C-week is one week at 1 °C above the average of the warmest month, and only days at least 1 °C above it count. The values are the yearly highest 12-week sums.

The share killed in a summer is `1 / (1 + exp(adv - slope * (ln(heat / heat50) - tolerance)))`. For elkhorn and staghorn the values are a joint fit, in which the tolerance of a reef in a summer is the sum of four parts: the species, the region, the summer in that region, and the reef. The data are:

- the final counts of 68 reefs in Florida after the summer of 2023, set against the peak heat at each reef. They come from the open survey table of Manzello et al. 2025 (github.com/jrcunning/FLAcro23): counts from mid-December on for Miami and Biscayne, where corals went on dying after the peak, and from November on elsewhere. The curves printed in that paper use the heat on the day of each count, so they are not used here
- the losses of fragments on five Florida reefs from July to November 2015 (Pausch et al. 2018)
- counts of all elkhorn colonies at three cayes near Placencia, Belize, after the summers of 2023 and 2024, the fate of the elkhorn planted at Laughing Bird Caye in 2006, and the living cover of planted staghorn at Moho Caye and Laughing Bird Caye (Fragments of Hope 2024 and 2025)
- losses counted or described on about a dozen reefs in Mexico, the Dominican Republic, Colombia, Barbados, the Turks and Caicos, the British Virgin Islands and northern Belize between 2005 and 2024. Losses of elkhorn at San Andrés (Colombia) are left out, because the study does not lay them to heat

About 9% of the corals counted are taken to have died of other causes. A large count is weighed like one of 50 corals, because corals of one reef share its fate.

The summer needs a value of its own. At the same cayes, at 17 to 19 °C-weeks in both years, 0% to 18% of the elkhorn died in 2023 and 67% to 100% of the rest in 2024. No curve of one heat value can give both. Between the summers of a region the tolerance varies by 0.32 (SD on the natural log scale, 80% range 0.23 to 0.45), between the cayes of southern Belize by 0.22 (0.15 to 0.33), between reefs elsewhere by about 0.4.

In a median summer half of the cloned corals at a median Caye of southern Belize die at 17.7 °C-weeks (80% range 14.2 to 22.1) for elkhorn and at 17.0 (13.6 to 21.4) for staghorn. For Florida the same fit gives 9.7 and 9.3. Without the data from Florida it gives 20.3 and 14.5 for southern Belize. With a large count weighed like 20 or like 100 corals it gives 17.4 and 17.5 for elkhorn, 17.3 and 16.2 for staghorn.

`adv` is the advantage of young bred corals, in log odds of living. The fit gives 1.4 ± 0.8 from deaths alone and 2.5 ± 0.8 from all health classes. The model takes 1.6 ± 1. The advantage fades evenly from age five to none at ten.

The curves of mountainous star coral and the brooding corals are estimates. For star coral the two records found disagree: about 71% of the pieces planted in the Lower Florida Keys were alive after 2023 (Toth et al. 2025), and none of 55 pieces of boulder star coral, a close relative, lived through about 9 °C-weeks at Turneffe in Belize in 2019 (Carne 2020). The curve follows the first and carries a wide doubt.

## Elkhorn in calm years

Fragments of about 10 cm, large fragments of about 30 cm and bred corals share one fit: 21 groups of corals on ten reefs. Each has the log hazard of its reef, of its planting, of its size and of being bred. No reef was found that held both fragments and bred corals through calm years. The good record of the bred corals (52 of 54 alive) may therefore be partly that of their reefs, and the fit takes a share of it off. The size of the bred advantage starts from none, with a standard deviation of 1.5 on the log hazard. With 1 the median bred planting keeps 93% after two years, with 1.5 96% and with 2 97%. Large fragments keep 90% and small ones 59%.

## Growth, breeding and the life cycle

Living area is the size of a survivor at its age, times the share alive. Sizes come from measured growth: elkhorn fragments (Forrester et al. 2014, and Carne 2011 for the first year of large ones), bred elkhorn (Mendoza Quiroz et al. 2023), staghorn (Ware et al. 2020, Henry et al. 2021) and red mangrove (Robles Sánchez et al. 2021, Elster 2000, Reyes Chargoy and Tovilla Hernández 2002 and Craig et al. 2020, with crown width from Price et al. 2024). The area is worked out from the mean diameter. The spread of sizes between corals would add between 9 and 36% for staghorn. Growth does not slow in hot years, which works the other way.

The whole picture joins the three: the number alive, new corals or seedlings, and the size of each. It moves in steps of a quarter of a year, and every summer and storm falls on its date. Both methods of a run meet the same weather. The lines are medians and the bands hold half of the runs. The crossing is the date on which the median of one method overtakes that of the other. That is not the share of runs in which one method holds more, so the page gives both. The number planted can be raised for the first method, up to ten times that of the second, or a hundred times for settlers. It scales the living area and leaves survival as it is. The page also gives the number that would hold as much as 100 of the other method after five years, from the two medians.

The share able to breed rises with size, and with age for elkhorn and red mangrove. The life cycle of staghorn is measured (Mercado-Molina et al. 2015), and so are that of wild elkhorn, with a calm and a hurricane year (Vardi et al. 2012), and that of red mangrove in a wild forest (López-Hoffman et al. 2007). For planted red mangrove it is worked out from growth and survival, with the formula of Crouse et al. 1987 for a stage of fixed length.

In the projection a hurricane takes fewer of the large elkhorn colonies, as counted by Vardi et al. 2012, and broken pieces come only from colonies of more than about 35 cm: 25 new ones a year for every 100 of them. New corals from spawning start at none. Those that the slider adds are counted from their first birthday, and after that they live on along a curve fitted to seven published plantings of settlers, whose losses slow down with age: in Curaçao about a quarter of the yearlings of one planting, and 24 of the 26 yearlings of two others, lived on to an age of about two and a half years. For red mangrove the ground can be set to a poor peat island, where trees grow at a quarter of the pace.

The projection to 2047 carries the survival curves on. For red mangrove the plantings behind the curve were followed for 4.6 years at most, so from the fifth year on young trees lose at least 5% a year and flowering ones 2%. In the wild forest saplings lost 15% and trees 4%.

## Assumptions

- the storm losses of coral settlers, turtle grass seedlings and loose seagrass shoots, for which no count was found. Bred staghorn and star coral borrow from fragments and wild colonies, and all mangroves share one curve
- that swell from hurricanes far away does not reach the Snake Cayes, because the barrier reef lies between them and the open sea. On open reefs in Barbados, the Dominican Republic and Glover's Atoll it did great damage
- the heat curves of mountainous star coral and the brooding corals
- the patchiness of the ground
- how much tougher the survivors of a hot summer are: halfway between no effect and full selection
- rooted red mangrove branches: none of 110 cuttings lived in the one study found that planted them (Elster and Perdomo 1999). The model leaves room for better-rooted plants, so a median planting keeps 13% after a year, with a wide uncertainty
- rooted white mangrove branches: between the two field groups in that study and nursery seedlings
- bred staghorn after the first 16 months: survival takes the shape of the fragment curve, growth that of nursery colonies, and the advantage in heat comes from bred elkhorn
- planted turtle grass seedlings do as well as seedlings that settle by themselves (Whitfield et al. 2004, Kaldy and Dunton 1999)
- the benefit of mixing parents, and that touching fragments of different parents do not harm one another. In the field they do (Blanco-Pimentel et al. 2024), so the fragments need some space
- that the difference between a summer like 2023 and one like 2024 is chance. If a hot summer weakens corals for the next one, two in a row would be worse than shown

## Methods without a measured value

Where no study was found that planted a species in some way and followed it, the page uses a placeholder, and calls it that in every label. It starts at the survival of the best tested method of the species, so that it favors neither side. A value entered by hand is called an own estimate.

## Evidence marks

`strong`: several field studies agree. `fair`: few, distant or mixed field data. `thin`: one small study, a borrowed value or an assumption. On the page every mark carries its reason. The table of rates shows how each value was worked out.

## Checks

- `node test.js` compares the layouts with a second, independently written program, at fixed survival and without weather (the largest gap must stay under 0.025). It prints the results of twelve designs, checks that the test of one parent and many reports few differences that do not exist, checks sizes at known ages against the studies, and checks that the bands, the projection and the life cycle agree with the counted runs.
- In December 2026 the full simulation was written a second time from this description, in another language and with other random numbers, and a third time as a numerical integration. For elkhorn, staghorn and red mangrove all three agreed on survival and statistical power to within two percentage points. The second program also works out living area through the years, from planting to 2047. After the last change to the heat curves the second program was run again for seven pairs of methods. Of 426 numbers 423 lie within the tolerance set for each (1.6 percentage points for survival, 1.2 for power, 7% for areas), and the other three miss it by less than a tenth. The comparison of one parent and many was written twice as well. In 14 designs 223 of 224 numbers lie within the same tolerances, and the last one misses it by a twentieth.

## Adding a study

Add it to `STUDY` in `evidence.js`, with how it was read: `full` for start to finish, `main` for methods and results, `part` for an abstract or summary, or `data`. Add its point to the method. If it changes the picture, refit the curve in `MAT` in `model.js`, run the tests, and build the table of rates again.

## Data

Heat: NOAA Coral Reef Watch, daily 5 km product. Storms: IBTrACS v04r01. Seagrass and reef habitat: Allen Coral Atlas, CC BY 4.0. Mangroves: Global Mangrove Watch, CC BY 4.0.
