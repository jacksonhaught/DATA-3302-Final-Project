/*
 * Curated values used by the quiz visualizations.
 *
 * Military spending: SIPRI-Milex-data-1949-2025_v1.2.xlsx,
 * "Constant (2024) US$" worksheet; values are converted from millions to
 * billions of constant 2024 U.S. dollars for display.
 *
 * GDP growth and population growth: supplied World Bank World Development
 * Indicators CSV files. Population raw-count estimates are documented in the
 * page's Sources and method section.
 */
window.DeceptionData = Object.freeze({
  // Annual German military spending used by the time-window comparison.
  germanyMilitarySpending: [
    { year: 2000, value: 48.7635 },
    { year: 2001, value: 47.9621 },
    { year: 2002, value: 48.0925 },
    { year: 2003, value: 47.4353 },
    { year: 2004, value: 45.9821 },
    { year: 2005, value: 45.2669 },
    { year: 2006, value: 44.4613 },
    { year: 2007, value: 44.5293 },
    { year: 2008, value: 45.5822 },
    { year: 2009, value: 47.3084 },
    { year: 2010, value: 47.4235 },
    { year: 2011, value: 46.4621 },
    { year: 2012, value: 47.7897 },
    { year: 2013, value: 46.0231 },
    { year: 2014, value: 46.0776 },
    { year: 2015, value: 46.8688 },
    { year: 2016, value: 48.9027 },
    { year: 2017, value: 50.3053 },
    { year: 2018, value: 51.6936 },
    { year: 2019, value: 56.7047 },
    { year: 2020, value: 60.4184 },
    { year: 2021, value: 59.8877 },
    { year: 2022, value: 62.4995 },
    { year: 2023, value: 70.2046 },
    { year: 2024, value: 86.1483 },
    { year: 2025, value: 106.7272 }
  ],

  // The two latest values used by the truncated-axis bar chart.
  spendingComparison: [
    { year: 2024, value: 86.1483 },
    { year: 2025, value: 106.7272 }
  ],

  // Beginning and ending military-spending levels used for the base-rate comparison.
  baseRateComparison: [
    { country: "Ukraine", start: 6.7171, end: 77.5559 },
    { country: "Russia", start: 68.4963, end: 158.2364 },
    { country: "Germany", start: 59.8877, end: 106.7272 },
    { country: "China", start: 262.5587, end: 335.0176 }
  ],

  // Absolute and percentage population changes used by the fourth question.
  populationComparison: [
    { country: "India", rawChange: 60.6924, rate: 4.3477 },
    { country: "United States", rawChange: 10.4010, rate: 3.0670 },
    { country: "Israel", rawChange: 0.8507, rate: 9.7441 },
    { country: "China", rawChange: -4.5653, rate: -0.3203 },
    { country: "Ukraine", rawChange: -6.0032, rate: -13.3890 }
  ],

  // Annual German GDP growth used for the inverted-axis line charts.
  germanyGdpGrowth: [
    { year: 2015, value: 1.6630 },
    { year: 2016, value: 2.2222 },
    { year: 2017, value: 2.7979 },
    { year: 2018, value: 1.1357 },
    { year: 2019, value: 0.9777 },
    { year: 2020, value: -4.1319 },
    { year: 2021, value: 3.9100 },
    { year: 2022, value: 1.8093 },
    { year: 2023, value: -0.8696 },
    { year: 2024, value: -0.4959 },
    { year: 2025, value: 0.2396 }
  ],

  // Paired German spending and GDP-growth values used for the association charts.
  germanAssociation: [
    { year: 2021, spending: 59.8877, growth: 3.9100 },
    { year: 2022, spending: 62.4995, growth: 1.8093 },
    { year: 2023, spending: 70.2046, growth: -0.8696 },
    { year: 2024, spending: 86.1483, growth: -0.4959 },
    { year: 2025, spending: 106.7272, growth: 0.2396 }
  ]
});
