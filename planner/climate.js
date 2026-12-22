/* Weather the simulation draws from. Real records, no invented years.
   HEAT: highest degree heating weeks (°C-weeks) reached each year at the Snake Cayes, 1985 to 2026.
     NOAA Coral Reef Watch 5 km satellite data, median of the 5 km squares around 16.2 N, 88.55 W.
   HEAT_BZ: the same index for Belize as a whole (NOAA's regional station; it follows the hottest tenth of reef squares).
   STORMS: tropical storms and hurricanes whose center passed within 100 km of 16.22 N, 88.57 W while their winds
     were 34 knots or more. IBTrACS v04r01, 1951 to 2026. [year, name, highest wind in knots within 100 km, day of year] */
(function (root) {
  root.CLIMATE = {
    y0: 1985,
    heat: [0, 0, 0, .2, 0, 0, .5, 0, .3, .5, .6, 0, 1, 7.6, 0, 0, 0, .6, 2.8, .8, 2.3, 0, .5, 3.4, 2.5, 4.1, 2.7, .7, 2, 2.4, 7.2, 7.6, 11.4, 2.3, 12.8, 12.4, 9.6, .6, 17, 17.8, 12.1, 5.5],
    heatBelize: [0, 0, 0, .5, .7, 2, 1, 0, .4, .3, 1.8, .3, 1.2, 10.3, .3, .2, 0, 2.8, 6.1, 7.7, 6.6, 2.4, 1, 6.2, 6.7, 7.3, 8, 1.8, 2.9, 3.4, 9.5, 10.6, 14.8, 3.3, 16.4, 16.2, 12.1, 3.6, 20.9, 20.9, 17.6, 15.1],
    peakDay: 283, /* the median date of the yearly peak in hot years is 10 October */
    warmest: 31.6, /* °C, highest daily sea surface temperature at the Snake Cayes, 2011 to 2026 */
    s0: 1951, s1: 2026,
    storms: [[1954, 'Gilda', 55, 270], [1960, 'Abby', 70, 197], [1961, 'Hattie', 126, 304], [1969, 'Francelia', 85, 246], [1971, 'Laura', 56, 325],
      [1974, 'Fifi', 84, 262], [1978, 'Greta', 96, 262], [1993, 'Gert', 35, 260], [1996, 'Kyle', 38, 286], [2001, 'Iris', 125, 282],
      [2010, 'Matthew', 35, 268], [2011, 'Harvey', 55, 232], [2020, 'Nana', 65, 247], [2024, 'Sara', 35, 322]]
  };
})(typeof self !== 'undefined' ? self : globalThis);
