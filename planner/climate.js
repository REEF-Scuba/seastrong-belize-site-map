/* Weather the simulation draws from. Real records, no invented years.
   HEAT: highest degree heating weeks (°C-weeks) reached each year at the Snake Cayes, 1985 to 2026.
     NOAA Coral Reef Watch 5 km satellite data, median of the 5 km squares around 16.2 N, 88.55 W.
   HEAT_BZ: the same index for Belize as a whole (NOAA's regional station; it follows the hottest tenth of reef squares).
   ONI: how much warmer than usual the central Pacific was from January to March of each year (°C, Oceanic Niño Index of NOAA, file oni.ascii.txt read on 24 December 2026).
     Over 1985 to 2026 the heat at the Snake Cayes rose by 1.72 °C-weeks (standard error .56) for each degree of this index, with a linear trend of 2.86 per decade in the same fit. The state of the
     Pacific in the summer itself adds nothing (.13, se .73), and neither does the winter one year earlier (.67, se .55). For Belize as a whole the slope is 1.91 (se .63).
   NINO: the summers that stand for 2027. A very strong El Niño is under way, and NOAA expects it to stay strong through January to March 2027 (statement of 10 December 2026). These are the summers of the last 12
     that followed a winter with an index of .9 or more. Their mean, 12.7 °C-weeks, equals what the fit gives for 2027 at an index of 1.8.
   STORMS: the strongest storm wind at the Snake Cayes (16.22 N, 88.57 W) in every year in which it reached 34 knots, 1951 to 2026. [year, name, sustained wind at the Cayes in knots, day of year]
     Worked out from the tracks of IBTrACS v04r01 (review/storms/wind4.py). From 2001 the measured extent of the winds in each quarter of the storm is used, for Mitch, Keith and Iris that of the
     advisories, and before 1998 the usual profile of a hurricane (Willoughby et al. 2006). Against 344 later cases with a measured extent the profile is off by about a fifth in either direction.
     In 1961 Anna brought about the same wind in July. At Punta Gorda Hattie was put at 65 to 70 knots at the time (Stoddart 1963). */
(function (root) {
  root.CLIMATE = {
    y0: 1985,
    heat: [0, 0, 0, .2, 0, 0, .5, 0, .3, .5, .6, 0, 1, 7.6, 0, 0, 0, .6, 2.8, .8, 2.3, 0, .5, 3.4, 2.5, 4.1, 2.7, .7, 2, 2.4, 7.2, 7.6, 11.4, 2.3, 12.8, 12.4, 9.6, .6, 17, 17.8, 12.1, 5.5],
    heatBelize: [0, 0, 0, .5, .7, 2, 1, 0, .4, .3, 1.8, .3, 1.2, 10.3, .3, .2, 0, 2.8, 6.1, 7.7, 6.6, 2.4, 1, 6.2, 6.7, 7.3, 8, 1.8, 2.9, 3.4, 9.5, 10.6, 14.8, 3.3, 16.4, 16.2, 12.1, 3.6, 20.9, 20.9, 17.6, 15.1],
    oni: [-.86, -.38, 1.13, .37, -1.38, .19, .26, 1.5, .31, 0, .65, -.7, -.26, 1.91, -1.25, -1.26, -.54, .07, .59, .27, .55, -.8, .19, -1.61, -.84, 1.21, -1.06, -.56, -.28, -.21, .65, 2.21, .08, -.67, .94, .66, -.85, -.68, -.33, 1.53, -.22, -.21],
    nino: [2016, 2019, 2024],
    peakDay: 283, /* the median date of the yearly peak in hot years is 10 October */
    warmest: 31.6, /* °C, highest daily sea surface temperature at the Snake Cayes, 2011 to 2026 */
    s0: 1951, s1: 2026,
    storms: [[1954, 'Gilda', 45, 270], [1960, 'Abby', 59, 197], [1961, 'Hattie', 64, 304], [1969, 'Francelia', 82, 246], [1971, 'Laura', 57, 325], [1974, 'Fifi', 78, 262],
      [1978, 'Greta', 55, 262], [1998, 'Mitch', 35, 304], [2000, 'Keith', 34, 275], [2001, 'Iris', 111, 282], [2008, 'Arthur', 35, 153], [2020, 'Nana', 38, 247]]
  };
})(typeof self !== 'undefined' ? self : globalThis);
