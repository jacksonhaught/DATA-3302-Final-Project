/* global d3 */
(function () {
  "use strict";

  // Define shared chart colors.
  const d3lib = window.d3;
  const COLORS = {
    deceptive: "#b53d4d",
    ethical: "#126c81",
    ethicalDark: "#08495c",
    neutral: "#7d8e94",
    axis: "#819097",
    connector: "#aebac0"
  };

  // Set the shared SVG coordinate system.
  const WIDTH = 760;
  const HEIGHT = 440;
  const Y_AXIS_TITLE_X = 24;
  const X_AXIS_TITLE_Y = HEIGHT - 16;

  // Format chart values consistently.
  const money = (value) => `$${d3lib.format(",.1f")(value)}B`;
  const signed = (value, suffix = "") => `${value > 0 ? "+" : ""}${d3lib.format(",.1f")(value)}${suffix}`;

  // Create a cleared SVG frame with a translated plotting area.
  function frame(target, marginOverrides = {}) {
    const margin = {
      top: 30,
      right: 62,
      bottom: 68,
      left: 104,
      ...marginOverrides
    };
    const innerWidth = WIDTH - margin.left - margin.right;
    const innerHeight = HEIGHT - margin.top - margin.bottom;
    const svg = d3lib
      .select(target)
      .selectAll("svg")
      .data([null])
      .join("svg")
      .attr("viewBox", `0 0 ${WIDTH} ${HEIGHT}`)
      .attr("aria-hidden", "true");

    svg.selectAll("*").remove();
    const plot = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    return { svg, plot, margin, innerWidth, innerHeight };
  }

  // Draw horizontal and vertical gridlines behind a plot.
  function addHorizontalGrid(plot, y, innerWidth, ticks = 5) {
    plot
      .append("g")
      .attr("class", "grid")
      .call(d3lib.axisLeft(y).ticks(ticks).tickSize(-innerWidth).tickFormat(""));
  }

  function addVerticalGrid(plot, x, innerHeight, ticks = 5) {
    plot
      .append("g")
      .attr("class", "grid")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3lib.axisBottom(x).ticks(ticks).tickSize(-innerHeight).tickFormat(""));
  }

  // Add axis titles using the common chart typography.
  function addAxisLabel(svg, text, x, y, transform = null) {
    const label = svg
      .append("text")
      .attr("class", "axis-label")
      .attr("text-anchor", "middle")
      .attr("x", x)
      .attr("y", y)
      .text(text);

    if (transform) {
      label.attr("transform", transform);
    }
  }

  function addYAxisLabel(svg, text, margin, innerHeight) {
    const y = margin.top + innerHeight / 2;
    addAxisLabel(svg, text, Y_AXIS_TITLE_X, y, `rotate(-90 ${Y_AXIS_TITLE_X} ${y})`);
  }

  // Label the final observation in a line chart.
  function addEndLabel(plot, x, y, point, text, color) {
    plot
      .append("text")
      .attr("class", "chart-value")
      .attr("x", x(point.year) + 8)
      .attr("y", y(point.value) - 9)
      .attr("fill", color)
      .text(text);
  }

  // Render a configurable time-series line chart.
  function renderLineChart(target, data, options) {
    const { svg, plot, margin, innerWidth, innerHeight } = frame(target, {
      top: 30,
      right: 86,
      bottom: 68,
      left: 104
    });
    const x = d3lib.scaleLinear().domain(options.xDomain).range([0, innerWidth]);
    const y = d3lib
      .scaleLinear()
      .domain(options.yDomain)
      .range(options.inverted ? [0, innerHeight] : [innerHeight, 0]);

    // Draw axes and reference gridlines.
    addHorizontalGrid(plot, y, innerWidth, options.yTicks || 5);

    plot
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(
        d3lib
          .axisBottom(x)
          .ticks(options.xTicks || 5)
          .tickFormat(d3lib.format("d"))
      );

    plot
      .append("g")
      .attr("class", "axis")
      .call(d3lib.axisLeft(y).ticks(options.yTicks || 5).tickFormat(options.yFormat));

    if (options.zeroLine && options.yDomain[0] <= 0 && options.yDomain[1] >= 0) {
      plot
        .append("line")
        .attr("x1", 0)
        .attr("x2", innerWidth)
        .attr("y1", y(0))
        .attr("y2", y(0))
        .attr("stroke", COLORS.axis)
        .attr("stroke-width", 1.2);
    }

    // Draw the series and its data points.
    const line = d3lib
      .line()
      .x((d) => x(d.year))
      .y((d) => y(d.value));

    plot
      .append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", options.color)
      .attr("stroke-linecap", "round")
      .attr("stroke-linejoin", "round")
      .attr("stroke-width", 3)
      .attr("d", line);

    plot
      .append("g")
      .selectAll("circle")
      .data(data)
      .join("circle")
      .attr("cx", (d) => x(d.year))
      .attr("cy", (d) => y(d.value))
      .attr("r", (d, index) => (index === data.length - 1 ? 4.6 : 2.8))
      .attr("fill", options.color)
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.2);

    if (options.endLabel) {
      addEndLabel(plot, x, y, data[data.length - 1], options.endLabel(data[data.length - 1]), options.color);
    }

    // Label both chart axes.
    addYAxisLabel(svg, options.yLabel, margin, innerHeight);
    addAxisLabel(svg, "Year", margin.left + innerWidth / 2, X_AXIS_TITLE_Y);
  }

  // Render a two-value bar chart with either a full or truncated scale.
  function renderVerticalBars(target, data, options) {
    const { svg, plot, margin, innerWidth, innerHeight } = frame(target, {
      top: 34,
      right: 66,
      bottom: 68,
      left: 104
    });
    const x = d3lib
      .scaleBand()
      .domain(data.map((d) => d.year))
      .range([0, innerWidth])
      .padding(0.36);
    const y = d3lib.scaleLinear().domain(options.yDomain).range([innerHeight, 0]);
    const baseline = options.baseline;

    // Draw axes and reference gridlines.
    addHorizontalGrid(plot, y, innerWidth, 4);

    plot
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3lib.axisBottom(x));
    plot
      .append("g")
      .attr("class", "axis")
      .call(d3lib.axisLeft(y).ticks(4).tickFormat((d) => `$${d3lib.format(",.0f")(d)}B`));

    // Mark the value from which the bars begin.
    plot
      .append("line")
      .attr("x1", 0)
      .attr("x2", innerWidth)
      .attr("y1", y(baseline))
      .attr("y2", y(baseline))
      .attr("stroke", options.color)
      .attr("stroke-width", 1.5);

    // Draw bars and their exact value labels.
    plot
      .append("g")
      .selectAll("rect")
      .data(data)
      .join("rect")
      .attr("x", (d) => x(d.year))
      .attr("width", x.bandwidth())
      .attr("y", (d) => Math.min(y(d.value), y(baseline)))
      .attr("height", (d) => Math.abs(y(d.value) - y(baseline)))
      .attr("fill", options.color)
      .attr("rx", 2);

    plot
      .append("g")
      .selectAll("text")
      .data(data)
      .join("text")
      .attr("class", "chart-value")
      .attr("x", (d) => x(d.year) + x.bandwidth() / 2)
      .attr("y", (d) => y(d.value) - 8)
      .attr("text-anchor", "middle")
      .text((d) => money(d.value));

    // Label both chart axes.
    addYAxisLabel(svg, "Military spending (constant 2024 U.S. dollars)", margin, innerHeight);
    addAxisLabel(svg, "Year", margin.left + innerWidth / 2, X_AXIS_TITLE_Y);
  }

  // Render horizontal bars from a shared zero reference line.
  function renderHorizontalBars(target, data, options) {
    const { svg, plot, margin, innerWidth, innerHeight } = frame(target, {
      top: 28,
      right: 70,
      bottom: 68,
      left: options.leftMargin || 112
    });
    const x = d3lib.scaleLinear().domain(options.xDomain).range([0, innerWidth]);
    const y = d3lib
      .scaleBand()
      .domain(data.map((d) => d.country))
      .range([0, innerHeight])
      .padding(0.24);
    const zeroX = x(0);

    // Draw axes and vertical reference gridlines.
    addVerticalGrid(plot, x, innerHeight, options.ticks || 5);

    plot
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3lib.axisBottom(x).ticks(options.ticks || 5).tickFormat(options.tickFormat));
    plot
      .append("g")
      .attr("class", "axis")
      .call(d3lib.axisLeft(y).tickSize(0));

    plot
      .append("line")
      .attr("x1", zeroX)
      .attr("x2", zeroX)
      .attr("y1", 0)
      .attr("y2", innerHeight)
      .attr("stroke", COLORS.axis)
      .attr("stroke-width", 1.25);

    // Draw positive and negative bars from zero.
    plot
      .append("g")
      .selectAll("rect")
      .data(data)
      .join("rect")
      .attr("x", (d) => Math.min(zeroX, x(d[options.valueKey])))
      .attr("y", (d) => y(d.country))
      .attr("width", (d) => Math.abs(x(d[options.valueKey]) - zeroX))
      .attr("height", y.bandwidth())
      .attr("fill", (d) => (d[options.valueKey] < 0 ? COLORS.axis : options.color))
      .attr("rx", 2);

    // Keep each annotation inside or just beyond its corresponding bar.
    plot
      .append("g")
      .selectAll("text")
      .data(data)
      .join("text")
      .attr("class", "chart-value")
      .attr("x", (d) => x(d[options.valueKey]) + 7)
      .attr("y", (d) => y(d.country) + y.bandwidth() / 2 + 4)
      .attr("text-anchor", "start")
      .text((d) => options.valueFormat(d[options.valueKey]));

    // Label the horizontal measure.
    addAxisLabel(svg, options.axisLabel, margin.left + innerWidth / 2, X_AXIS_TITLE_Y);
  }

  // Render both starting values and ending values for each country.
  function renderDumbbell(target, data) {
    const { svg, plot, margin, innerWidth, innerHeight } = frame(target, {
      top: 48,
      right: 68,
      bottom: 68,
      left: 95
    });
    const x = d3lib.scaleLinear().domain([0, 360]).range([0, innerWidth]);
    const y = d3lib
      .scaleBand()
      .domain(data.map((d) => d.country))
      .range([0, innerHeight])
      .padding(0.42);

    // Draw axes and vertical reference gridlines.
    addVerticalGrid(plot, x, innerHeight, 4);

    plot
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3lib.axisBottom(x).ticks(4).tickFormat((d) => `$${d3lib.format(",.0f")(d)}B`));
    plot
      .append("g")
      .attr("class", "axis")
      .call(d3lib.axisLeft(y).tickSize(0));

    // Connect each country's two values before adding endpoint markers.
    const rows = plot.append("g").selectAll("g").data(data).join("g");
    rows
      .append("line")
      .attr("x1", (d) => x(d.start))
      .attr("x2", (d) => x(d.end))
      .attr("y1", (d) => y(d.country) + y.bandwidth() / 2)
      .attr("y2", (d) => y(d.country) + y.bandwidth() / 2)
      .attr("stroke", COLORS.connector)
      .attr("stroke-width", 4)
      .attr("stroke-linecap", "round");

    rows
      .append("circle")
      .attr("cx", (d) => x(d.start))
      .attr("cy", (d) => y(d.country) + y.bandwidth() / 2)
      .attr("r", 5)
      .attr("fill", COLORS.neutral);

    rows
      .append("circle")
      .attr("cx", (d) => x(d.end))
      .attr("cy", (d) => y(d.country) + y.bandwidth() / 2)
      .attr("r", 5)
      .attr("fill", COLORS.ethical);

    // Label each endpoint with its exact spending value.
    rows
      .append("text")
      .attr("class", "tooltip-like-label")
      .attr("x", (d) => x(d.start) + 7)
      .attr("y", (d) => y(d.country) + y.bandwidth() / 2 - 8)
      .text((d) => money(d.start));

    rows
      .append("text")
      .attr("class", "tooltip-like-label")
      .attr("x", (d) => x(d.end) + 7)
      .attr("y", (d) => y(d.country) + y.bandwidth() / 2 + 4)
      .attr("fill", COLORS.ethicalDark)
      .text((d) => money(d.end));

    // Explain the two endpoint colors.
    const legend = plot.append("g").attr("transform", "translate(0,-24)");
    legend.append("circle").attr("cx", 5).attr("cy", 0).attr("r", 5).attr("fill", COLORS.neutral);
    legend.append("text").attr("class", "chart-annotation").attr("x", 14).attr("y", 4).text("2021 base");
    legend.append("circle").attr("cx", 111).attr("cy", 0).attr("r", 5).attr("fill", COLORS.ethical);
    legend.append("text").attr("class", "chart-annotation").attr("x", 120).attr("y", 4).text("2025 level");

    addAxisLabel(svg, "Military spending (constant 2024 U.S. dollars)", margin.left + innerWidth / 2, X_AXIS_TITLE_Y);
  }

  // Calculate a least-squares line and Pearson correlation for the scatterplot.
  function calculateRegression(data) {
    const meanX = d3lib.mean(data, (d) => d.spending);
    const meanY = d3lib.mean(data, (d) => d.growth);
    const numerator = d3lib.sum(data, (d) => (d.spending - meanX) * (d.growth - meanY));
    const xVariance = d3lib.sum(data, (d) => (d.spending - meanX) ** 2);
    const yVariance = d3lib.sum(data, (d) => (d.growth - meanY) ** 2);
    const slope = numerator / xVariance;
    const intercept = meanY - slope * meanX;
    const correlation = numerator / Math.sqrt(xVariance * yVariance);
    return { slope, intercept, correlation };
  }

  // Render a spending-versus-growth scatterplot with a fitted trend line.
  function renderAssociation(target, data, deceptive) {
    const { svg, plot, margin, innerWidth, innerHeight } = frame(target, {
      top: 49,
      right: 52,
      bottom: 68,
      left: 104
    });
    const x = d3lib.scaleLinear().domain([52, 116]).range([0, innerWidth]);
    const y = d3lib.scaleLinear().domain([-2, 5]).range([innerHeight, 0]);
    const regression = calculateRegression(data);
    const color = deceptive ? COLORS.deceptive : COLORS.ethical;
    const endPoints = [52, 116].map((spending) => ({
      spending,
      growth: regression.intercept + regression.slope * spending
    }));

    // Draw axes, gridlines, and the zero-growth reference.
    addHorizontalGrid(plot, y, innerWidth, 4);
    addVerticalGrid(plot, x, innerHeight, 4);

    plot
      .append("g")
      .attr("class", "axis")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3lib.axisBottom(x).ticks(4).tickFormat((d) => `$${d3lib.format(",.0f")(d)}B`));
    plot
      .append("g")
      .attr("class", "axis")
      .call(d3lib.axisLeft(y).ticks(4).tickFormat((d) => `${d}%`));

    plot
      .append("line")
      .attr("x1", 0)
      .attr("x2", innerWidth)
      .attr("y1", y(0))
      .attr("y2", y(0))
      .attr("stroke", COLORS.axis)
      .attr("stroke-width", 1.2);

    // Draw the fitted line and observed annual points.
    plot
      .append("path")
      .datum(endPoints)
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", deceptive ? 3.4 : 2)
      .attr("stroke-dasharray", deceptive ? null : "5 5")
      .attr("d", d3lib.line().x((d) => x(d.spending)).y((d) => y(d.growth)));

    const points = plot.append("g").selectAll("g").data(data).join("g");
    points
      .append("circle")
      .attr("cx", (d) => x(d.spending))
      .attr("cy", (d) => y(d.growth))
      .attr("r", 5.5)
      .attr("fill", color)
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.5);
    points
      .append("text")
      .attr("class", "tooltip-like-label")
      .attr("x", (d) => x(d.spending) + 7)
      .attr("y", (d) => y(d.growth) - 7)
      .text((d) => d.year);

    // State the chart's claim or correlation summary.
    plot
      .append("text")
      .attr("class", "chart-annotation chart-annotation-strong")
      .attr("x", 0)
      .attr("y", -17)
      .attr("fill", color)
      .text(
        deceptive
          ? "Military spending causes lower GDP growth"
          : `Military spending and GDP growth  ·  r = ${d3lib.format(".2f")(regression.correlation)}  ·  n = ${data.length}`
      );

    addYAxisLabel(svg, "GDP growth (annual %)", margin, innerHeight);
    addAxisLabel(svg, "Military spending (constant 2024 U.S. dollars)", margin.left + innerWidth / 2, X_AXIS_TITLE_Y);
  }

  // Render the time-window quiz pair.
  function renderTimeWindow(target, data, deceptive) {
    const displayData = deceptive ? data.filter((d) => d.year >= 2021) : data;
    renderLineChart(target, displayData, {
      xDomain: deceptive ? [2021, 2025] : [2000, 2025],
      yDomain: [0, 115],
      xTicks: deceptive ? 5 : 6,
      yTicks: 5,
      yFormat: (d) => `$${d3lib.format(",.0f")(d)}B`,
      yLabel: "Military spending (constant 2024 U.S. dollars)",
      color: deceptive ? COLORS.deceptive : COLORS.ethical,
      endLabel: (d) => money(d.value)
    });
  }

  // Render the full-scale or truncated-axis bar-chart pair.
  function renderTruncatedBars(target, data, deceptive) {
    renderVerticalBars(target, data, {
      yDomain: deceptive ? [80, 110] : [0, 110],
      baseline: deceptive ? 80 : 0,
      color: deceptive ? COLORS.deceptive : COLORS.ethical
    });
  }

  // Render percentage-only spending changes for the base-rate question.
  function renderBaseRateBars(target, data) {
    const percentData = data
      .map((d) => ({ ...d, percentChange: ((d.end - d.start) / d.start) * 100 }))
      .sort((a, b) => d3lib.descending(a.percentChange, b.percentChange));
    renderHorizontalBars(target, percentData, {
      xDomain: [0, 1150],
      valueKey: "percentChange",
      color: COLORS.deceptive,
      tickFormat: (d) => `${d3lib.format(",.0f")(d)}%`,
      valueFormat: (d) => `${d3lib.format(",.0f")(d)}%`,
      axisLabel: "Spending increase, 2021–2025"
    });
  }

  // Render one population-change chart using either absolute or percentage values.
  function renderPopulationChange(target, data, options) {
    const ordered = [...data].sort((a, b) => d3lib.descending(a[options.valueKey], b[options.valueKey]));
    renderHorizontalBars(target, ordered, options);
  }

  // Render absolute population changes for the raw-counts question.
  function renderPopulationRawCounts(target, data) {
    renderPopulationChange(target, data, {
      xDomain: [-10, 70],
      valueKey: "rawChange",
      color: COLORS.deceptive,
      tickFormat: (d) => `${d}M`,
      valueFormat: (d) => signed(d, "M"),
      axisLabel: "Estimated net population change, 2020–2025 (millions)"
    });
  }

  // Render percentage population changes for the rate-based comparison.
  function renderPopulationRates(target, data) {
    renderPopulationChange(target, data, {
      xDomain: [-15, 12],
      valueKey: "rate",
      color: COLORS.ethical,
      tickFormat: (d) => `${d}%`,
      valueFormat: (d) => signed(d, "%"),
      axisLabel: "Cumulative population change, 2020–2025 (%)"
    });
  }

  // Render the conventional or inverted GDP-growth scale pair.
  function renderGdpGrowth(target, data, inverted) {
    renderLineChart(target, data, {
      xDomain: [2015, 2025],
      yDomain: [-5, 5],
      xTicks: 6,
      yTicks: 5,
      yFormat: (d) => `${d}%`,
      yLabel: "GDP growth (annual %)",
      color: inverted ? COLORS.deceptive : COLORS.ethical,
      endLabel: (d) => `${d3lib.format(".1f")(d.value)}%`,
      zeroLine: true,
      inverted
    });
  }

  // Expose only the renderers used by the quiz controller.
  window.DeceptionCharts = Object.freeze({
    renderTimeWindow,
    renderTruncatedBars,
    renderBaseRateBars,
    renderDumbbell,
    renderPopulationRawCounts,
    renderPopulationRates,
    renderGdpGrowth,
    renderAssociation
  });
})();
