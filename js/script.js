// g stands for gauge, and s stands for scatter plot (it’s techincally a line chart but it’s in the same family)
// basic skips to s5 because s4 would be the vapor pressure graph, whcih is not present (this is numbered by tab order)
// I originally had a graph for s1 but decided I didn’t need it, as it showed forcing, which was already communicated by the bar chart
let basic_g1, basic_g2, basic_bar, basic_s2, basic_s3, basic_s5, vapor_g1, vapor_g2, vapor_g3, vapor_bar, vapor_s2, vapor_s3, vapor_s4, vapor_s5, lag_g1, lag_g2, lag_g3, lag_bar, lag_s2, lag_s3, lag_s4, lag_s5;

function createGauge(svg, { label, min, max, color, unit }) {
  const width = 220;
  const cx = width / 2;
  const cy = 112;
  const radius = 82;

  const angle = d3.scaleLinear()
    .domain([min, max])
    .range([-Math.PI / 2, Math.PI / 2])
    .clamp(true);

  const gauge = svg.append("g")
    .attr("transform", `translate(${cx},${cy})`);

  const arc = d3.arc()
    .innerRadius(radius - 12)
    .outerRadius(radius)
    .startAngle(-Math.PI / 2)
    .endAngle(Math.PI / 2);

  // Empty gauge track
  gauge.append("path")
    .attr("d", arc())
    .attr("fill", "#ddd");

  // End labels
  svg.append("text")
    .attr("x", cx - radius)
    .attr("y", cy + 18)
    .attr("text-anchor", "middle")
    .text(min);

  svg.append("text")
    .attr("x", cx + radius)
    .attr("y", cy + 18)
    .attr("text-anchor", "middle")
    .text(max);

  // Needle, initially at the minimum
  const needle = gauge.append("line")
    .attr("stroke", color)
    .attr("stroke-width", 4)
    .attr("stroke-linecap", "round");

  // Center pivot
  gauge.append("circle")
    .attr("r", 7)
    .attr("fill", color);

  const valueText = svg.append("text")
    .attr("x", cx)
    .attr("y", 48)
    .attr("text-anchor", "middle")
    .attr("font-size", 18)
    .text("—");

  svg.append("text")
    .attr("x", cx)
    .attr("y", 20)
    .attr("text-anchor", "middle")
    .text(label);

  function update(value) {
    const a = angle(value);
    const needleLength = radius - 20;

    needle
      .attr("x1", 0)
      .attr("y1", 0)
      .attr("x2", needleLength * Math.sin(a))
      .attr("y2", -needleLength * Math.cos(a));

    valueText.text(`${d3.format(".1f")(value)} ${unit}`);
  }

  update(min); // put the needle at its starting position

  function reset() {
    update(min);
  }

  return { update, reset };
}

function createBar(svg, maxForcing, vapor = true) {
  const width = 420;
  const height = 250;
  const margin = { top: 30, right: 20, bottom: 55, left: 55 };

  const keys = vapor ? [
    { key: "co2Forcing", label: "Carbon", color: "red" },
    { key: "planckForcing", label: "Planck", color: "blue" },
    { key: "vaporForcing", label: "Vapor", color: "green" }
  ] : [
    { key: "co2Forcing", label: "Carbon", color: "red" },
    { key: "planckForcing", label: "Planck", color: "blue" },
  ];

  const x = d3.scaleBand()
    .domain(keys.map(d => d.key))
    .range([margin.left, width - margin.right])
    .padding(0.3);

  const y = d3.scaleLinear()
    .domain([-maxForcing * 1.1, maxForcing * 1.1])
    .range([height - margin.bottom, margin.top]);

  svg.append("g")
    .attr("transform", `translate(0,${margin.top})`)
    .call(d3.axisBottom(x).tickFormat(key =>
      keys.find(d => d.key === key).label
    ));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5));

  svg.append("text")
    .attr("x", margin.left)
    .attr("y", 18)
    .text("Forcing (W÷m²)");

  // Zero line
  svg.append("line")
    .attr("x1", margin.left)
    .attr("x2", width - margin.right)
    .attr("y1", y(0))
    .attr("y2", y(0))
    .attr("stroke", "#555");

  // Bars
  const bars = svg.selectAll(".forcing-bar")
    .data(keys)
    .join("rect")
    .attr("class", "forcing-bar")
    .attr("x", d => x(d.key))
    .attr("width", x.bandwidth())
    .attr("fill", d => d.color);

  // Yellow marker for total forcing
  const totalLine = svg.append("line")
    .attr("stroke", "#e0b400")
    .attr("stroke-width", 4);

  function update(row) {
    bars
      .attr("y", d => Math.min(y(0), y(row[d.key])))
      .attr("height", d => Math.abs(y(row[d.key]) - y(0)));

    totalLine
      .attr("x1", margin.left)
      .attr("x2", width - margin.right)
      .attr("y1", y(row.totalForcing))
      .attr("y2", y(row.totalForcing));
  }

  function reset() {
    bars
      .attr("y", y(0))
      .attr("height", 0);

    totalLine
      .attr("y1", y(0))
      .attr("y2", y(0));
  }

  return { update, reset };
}

function createTimeGraph(svg, series, xDomain = [2785, 1168944]) {
  const width = 560;
  const panelHeight = 270;
  const margin = { top: 22, right: 18, bottom: 30, left: 62 };
  const points = [];

  const panels = series.map((s, i) => {
    if (!s.domain || s.domain.length !== 2) {
      throw new Error(`Provide a [min, max] domain for ${s.key}`);
    }

    const top = i * panelHeight;
    const innerHeight = panelHeight - margin.top - margin.bottom;

    const x = d3.scaleLinear()
      .domain(xDomain)
      .range([margin.left, width - margin.right]);


    const xLabel = d3.scaleLinear()
      .domain([1958, 2024])
      .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
      .domain(s.domain)
      .nice()
      .range([top + margin.top + innerHeight, top + margin.top]);

    const group = svg.append("g");

    group.append("text")
      .attr("transform", `translate(15, ${top + panelHeight / 2}) rotate(-90)`)
      .attr("text-anchor", "middle")
      .attr("fill", s.color)
      .attr('font-size', '12px')
      .text(`${s.label} (${s.unit})`);

    group.append("text")
      .attr("x", (width + margin.left) / 2 - 15)
      .attr("y", (i+1) * panelHeight + 5)
      .attr("text-anchor", "middle")
      .text("Year");

    group.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(4));

    group.append("g")
      .attr("transform", `translate(0,${top + margin.top + innerHeight})`)
      .call(d3.axisBottom(xLabel).ticks(5).tickFormat(d3.format("d")));

    const line = d3.line()
      .defined(d => Number.isFinite(+d["time"]) && Number.isFinite(+d[s.key]))
      .x(d => x(+d["time"]))
      .y(d => y(+d[s.key]));

    const path = group.append("path")
      .datum(points)
      .attr("fill", "none")
      .attr("stroke", s.color)
      .attr("stroke-width", 2);

    return { path, line };
  });

  function update(row) {
    // Store a copy so later changes to `row` don't alter earlier graph points.
    points.push({ ...row });

    panels.forEach(panel => {
      panel.path.datum(points).attr("d", panel.line);
    });
  }

  function reset() {
    points.length = 0;
    panels.forEach(panel => {
      panel.path.datum(points).attr("d", null);
    });
  }

  return { update, reset };
}

function createGraphTabs(containerSelector, graphs) {
  const container = d3.select(containerSelector)
    .append("div")
    .attr("class", "graph-tabs");

  const tabList = container.append("div")
    .attr("class", "tab-list")
    .attr("role", "tablist");

  const panels = container.append("div");
  const selections = {};

  graphs.forEach((graph, index) => {
    const active = index === 0;

    const button = tabList.append("button")
      .attr("class", "tab-button")
      .attr("type", "button")
      .attr("role", "tab")
      .attr("aria-selected", active)
      .text(graph.label);

    const panel = panels.append("div")
      .attr("class", "tab-panel")
      .attr("role", "tabpanel")
      .property("hidden", !active);

    const svg = (graphs.length === 4 && index === 2)
    ?
        panel.append("svg")
            .attr("width", 800)
            .attr("height", 825)
    :
        panel.append("svg")
            .attr("width", 800)
            .attr("height", 555)

    selections[graph.id] = svg.append("g");
    button.on("click", () => {
      tabList.selectAll(".tab-button")
        .attr("aria-selected", false);

      panels.selectAll(".tab-panel")
        .property("hidden", true);

      button.attr("aria-selected", true);
      panel.property("hidden", false);
    });
  });

  return selections;
}

class BasicModel {
    constructor(data) {
        this.cumulative = 4320;
        this.temp_anomaly = 0;
        this.year = 1958;
        this.month = 3;
        this.data = data;
        this.HEAT_CAPACITY = 4184 * 1000 * 75;
        this.PLANCK_FEEDBACK = -4 * 5.670374419 * Math.pow(10,-8) * Math.pow(255, 3);
        this.VAPOR_INITIAL = 6.1094 * Math.exp(17.625 * 14 / 257.04);
    }

    days_in_month(){
        switch(this.month) {
            case 1:
            case 3:
            case 5:
            case 7:
            case 8:
            case 10:
            case 12:
            return 31;
            case 4:
            case 6:
            case 9:
            case 11:
            return 30;
            case 2:
            return (this.year % 4 === 0 || this.year === 100) ? 29 : 28;
            default:
            return 0;
        }
    }

    async run_simulation(visualizations) {
        visualizations.forEach(visualization => visualization.reset());
        // Start on March 1, 1958, and end on October 31, 2024.
        let midMonth = this.cumulative + 15 * 48;
        for (let step = 2785; step <= 1168944; step++) {
            if (step % this.cumulative === 1) {
                if (this.month === 12) {
                    this.year = this.year + 1;
                    this.month = 1;
                }
                else {
                    this.month = this.month + 1;
                }
                midMonth = this.cumulative + 15 * 48;
                this.cumulative = this.cumulative + this.days_in_month() * 48;
            }
            // Runge-Kutta method
            let change_A = this.forcing(this.temp_anomaly);
            let temp_A = this.temp_anomaly + 0.5 * 1800 * change_A;
            let change_B = this.forcing(temp_A);
            let temp_B = this.temp_anomaly + 0.5 * 1800 * change_B;
            let change_C = this.forcing(temp_B);
            let temp_C = this.temp_anomaly + 1800 * change_C;
            let change_D = this.forcing(temp_C);
            this.temp_anomaly = this.temp_anomaly + 1800 * 1/6 * (change_A + 2 * change_B + 2 * change_C + change_D);
            let mod_a = visualizations.length < 8 ? 1 : 0;
            let mod_b = visualizations.length < 8 ? 2 : 0;

            // Carbon dioxide concentration
            let stats = {
                time: step,
                co2Forcing: this.getCarbonForcing(),
                planckForcing: this.getPlanckForcing(this.temp_anomaly),
                vaporForcing: this.getVaporForcing(this.temp_anomaly),
                totalForcing: this.getCarbonForcing() + this.feedback(this.temp_anomaly),
                co2: this.getCarbon(),
                temperature: this.temp_anomaly,
                vaporPressure: this.getVapor(this.temp_anomaly)
            };
            if (step === midMonth) {
                await new Promise(requestAnimationFrame);
                visualizations[0].update(this.getCarbon());
                visualizations[1].update(this.temp_anomaly);
                if (visualizations.length >= 8) {
                    visualizations[2].update(this.getVapor(this.temp_anomaly));
                    visualizations[3].update(stats);
                }
                else {
                    visualizations[2].update(stats);
                }
                visualizations[4 - mod_a].update(stats);
                visualizations[5 - mod_a].update(stats);
                if (visualizations.length >= 8) {
                    visualizations[6].update(stats);
                }
                visualizations[7 - mod_b].update(stats);
            }
        }

    }

    forcing(temp) {
        let forcing = this.getCarbonForcing() + this.feedback(temp);
        return forcing / this.HEAT_CAPACITY;
    }

    feedback(temp) {
        return this.getPlanckForcing(temp);
    }

    getCarbon() {
        return this.data.find(d => d.year === this.year && d.month === this.month).carbon;
    }

    getCarbonForcing() {
        return 5.35 * Math.log(this.getCarbon() / 315.71);
    }

    getPlanckForcing(temp) {
        return this.PLANCK_FEEDBACK * temp;
    }

    getVapor(temp) {
        return 6.1094 * Math.exp(17.625 * (temp + 14) / (temp + 257.04));
    }

    getVaporForcing(temp) {
        // Water vapor is often directly treated as a feedback
        return 1.8 * temp;
    }

}

class VaporModel extends BasicModel {
    feedback(temp) {
        return this.getPlanckForcing(temp) + this.getVaporForcing(temp);
    }
}

class LagModel extends VaporModel {
    getCarbon() {
        if (this.year >= 2000) {
            return this.data.find(d => d.year === 1999 && d.month === this.month).carbon;
        }
        else {
            return this.data.find(d => d.year === this.year && d.month === this.month).carbon;
        }
    }
}


function init(){
    d3.csv("data/monthly_in_situ_co2_mlo.csv", d => {
        return {
            carbon: +d.fill,
            year: +d.Yr,
            month: +d.Mn
        }
    })
    .then(data => {
        const MAX_FORCING = 3.5
        const CO2_FORCING_OBJ = {
            key: "co2Forcing",
            label: "Carbon Dioxide Forcing",
            unit: "W÷m²",
            color: "red",
            domain: [0, 1.6]
        }
        const H2O_FORCING_OBJ = {
            key: "vaporForcing",
            label: "Water Vapor Forcing",
            unit: "W÷m²",
            color: "green",
            domain: [0, 2.1]
        }
        const PLK_FORCING_OBJ = {
            key: "planckForcing",
            label: "Planck Response",
            unit: "W÷m²",
            color: "blue",
            domain: [-3.5, 0]
        }
        const ALL_FORCING_OBJ = {
            key: "totalForcing",
            label: "Total Forcing",
            unit: "W÷m²",
            color: "black",
            domain: [0, 0.3]
        }
        const CO2_OBJ = {
            key: "co2",
            label: "Carbon Dioxide Concentration",
            unit: "ppm",
            color: "black",
            domain: [d3.min(data.filter(d => d.carbon >= 0), d => d.carbon), d3.max(data, d => d.carbon)]
        }
        const TMP_OBJ = {
            key: "temperature",
            label: "Temperature Anomaly",
            unit: "°C",
            color: "red",
            domain: [0, 1]
        }
        const H2O_OBJ = {
            key: "vaporPressure",
            label: "Water Vapor Pressure",
            unit: "hPa",
            color: "black",
            domain: [16, 17]
        }

        const basicGraphs = createGraphTabs(".modelBasic .Time", [
            { id: "s2", label: "Carbon Dioxide" },
            { id: "s3", label: "Planck Response" },
            { id: "s5", label: "Overall Response" }
        ]);

        const vaporGraphs = createGraphTabs(".modelVapor .Time", [
            { id: "s2", label: "Carbon Dioxide" },
            { id: "s3", label: "Planck Response" },
            { id: "s4", label: "Water Vapor Response" },
            { id: "s5", label: "Overall Response" }
        ]);

        const lagGraphs = createGraphTabs(".modelLag .Time", [
            { id: "s2", label: "Carbon Dioxide" },
            { id: "s3", label: "Planck Response" },
            { id: "s4", label: "Water Vapor Response" },
            { id: "s5", label: "Overall Response" }
        ]);

        allData = data
        basic_g1 = createGauge(svg_basic_g1, {
            label: "CO₂ Concentration",
            // Minimum value above the -99.99 placeholder for entries with no data
            min: d3.min(data.filter(d => d.carbon >= 0), d => d.carbon),
            max: d3.max(data, d => d.carbon),
            color: "red",
            unit: "ppm"
        })
        basic_g2 = createGauge(svg_basic_g2, {
            label: "Temperature Anomaly",
            min: 0,
            max: 1,
            color: "blue",
            unit: "°C"
        })
        basic_bar = createBar(svg_basic_bar, MAX_FORCING, false)
        basic_s2 = createTimeGraph(basicGraphs.s2, [CO2_OBJ, CO2_FORCING_OBJ])
        basic_s3 = createTimeGraph(basicGraphs.s3, [TMP_OBJ, PLK_FORCING_OBJ])
        basic_s5 = createTimeGraph(basicGraphs.s5, [TMP_OBJ, ALL_FORCING_OBJ])
        vapor_g1 = createGauge(svg_vapor_g1, {
            label: "CO₂ Concentration",
            // Minimum value above the -99.99 placeholder for entries with no data
            min: d3.min(data.filter(d => d.carbon >= 0), d => d.carbon),
            max: d3.max(data, d => d.carbon),
            color: "red",
            unit: "ppm"
        })
        vapor_g2 = createGauge(svg_vapor_g2, {
            label: "Temperature Anomaly",
            min: 0,
            max: 1,
            color: "blue",
            unit: "°C"
        })
        vapor_g3 = createGauge(svg_vapor_g3, {
            label: "Water Vapor Pressure",
            min: 16,
            max: 17,
            color: "green",
            unit: "hPa"
        })
        vapor_bar = createBar(svg_vapor_bar, MAX_FORCING)
        vapor_s2 = createTimeGraph(vaporGraphs.s2, [CO2_OBJ, CO2_FORCING_OBJ])
        vapor_s3 = createTimeGraph(vaporGraphs.s3, [TMP_OBJ, PLK_FORCING_OBJ])
        vapor_s4 = createTimeGraph(vaporGraphs.s4, [TMP_OBJ, H2O_OBJ, H2O_FORCING_OBJ])
        vapor_s5 = createTimeGraph(vaporGraphs.s5, [TMP_OBJ, ALL_FORCING_OBJ])
        lag_g1 = createGauge(svg_lag_g1, {
            label: "CO₂ ",
            // Minimum value above the -99.99 placeholder for entries with no data
            min: d3.min(data.filter(d => d.carbon >= 0), d => d.carbon),
            max: d3.max(data, d => d.carbon),
            color: "red",
            unit: "ppm"
        })
        lag_g2 = createGauge(svg_lag_g2, {
            label: "Temperature Anomaly",
            min: 0,
            max: 1,
            color: "blue",
            unit: "°C"
        })
        lag_g3 = createGauge(svg_lag_g3, {
            label: "Water Vapor Pressure",
            min: 16,
            max: 17,
            color: "green",
            unit: "hPa"
        })
        lag_bar = createBar(svg_lag_bar, MAX_FORCING)
        lag_s2 = createTimeGraph(lagGraphs.s2, [CO2_OBJ, CO2_FORCING_OBJ])
        lag_s3 = createTimeGraph(lagGraphs.s3, [TMP_OBJ, PLK_FORCING_OBJ])
        lag_s4 = createTimeGraph(lagGraphs.s4, [TMP_OBJ, H2O_OBJ, H2O_FORCING_OBJ])
        lag_s5 = createTimeGraph(lagGraphs.s5, [TMP_OBJ, ALL_FORCING_OBJ])


    })
    .catch(error => console.error('Error loading data:', error));

    d3.csv("data/real_temp.csv", d => {
        return {
            temp: +d.No_Smoothing,
            year: +d.Year,
        }
     })
    .then(data => {
        const IRL_OBJ = {
            key: "temperature",
            label: "Temperature Anomaly",
            unit: "°C",
            color: "black",
            domain: [0, 1.5]
        }
        let graph = createTimeGraph(svg_irl, [IRL_OBJ], [1958, 2024])
        for (let year = 1958; year <= 2024; year++) {
            graph.update({time: year, temperature: data.find(d => d.year === year).temp});
        }
    })
    .catch(error => console.error('Error loading data:', error));

}

async function run_basic() {
    const button = document.querySelector(".runBasic");
    button.disabled = true;
    try {
        let basic_model = new BasicModel(allData);
        let visualizations = [basic_g1, basic_g2, basic_bar, basic_s2, basic_s3, basic_s5];
        await basic_model.run_simulation(visualizations);
    } finally {
      button.disabled = false;
      button.innerText = "Rerun Simulation"
    }
}

async function run_vapor() {
    const button = document.querySelector(".runVapor");
    button.disabled = true;
    try {
        let vapor_model = new VaporModel(allData);
        let visualizations = [vapor_g1, vapor_g2, vapor_g3, vapor_bar, vapor_s2, vapor_s3, vapor_s4, vapor_s5];
        await vapor_model.run_simulation(visualizations);

    } finally {
      button.disabled = false;
      button.innerText = "Rerun Simulation"
    }
}

async function run_lag() {
    const button = document.querySelector(".runLag");
    button.disabled = true;
    try {
        let lag_model = new LagModel(allData);
        let visualizations = [lag_g1, lag_g2, lag_g3, lag_bar, lag_s2, lag_s3, lag_s4, lag_s5];
        await lag_model.run_simulation(visualizations);

    } finally {
      button.disabled = false;
      button.innerText = "Rerun Simulation"
    }
}


window.addEventListener('load', init);



const svg_basic_g1 = d3.select('.modelBasic .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')


const svg_basic_g2 = d3.select('.modelBasic .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')


const svg_basic_bar = d3.select('.modelBasic .Bar')
    .append('svg')
    .attr('width', 920)
    .attr('height', 230)
    .append('g')



const svg_vapor_g1 = d3.select('.modelVapor .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')


const svg_vapor_g2 = d3.select('.modelVapor .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')



const svg_vapor_g3 = d3.select('.modelVapor .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')



const svg_vapor_bar = d3.select('.modelVapor .Bar')
    .append('svg')
    .attr('width', 520)
    .attr('height', 230)
    .append('g')

const svg_lag_g1 = d3.select('.modelLag .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')



const svg_lag_g2 = d3.select('.modelLag .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')



const svg_lag_g3 = d3.select('.modelLag .Gauge')
    .append('svg')
    .attr('width', 320)
    .attr('height', 175)
    .append('g')


const svg_lag_bar = d3.select('.modelLag .Bar')
    .append('svg')
    .attr('width', 520)
    .attr('height', 230)
    .append('g')

const svg_irl = d3.select('.realLife')
    .append('svg')
    .attr("width", 800)
    .attr("height", 285)
    .append('g')
