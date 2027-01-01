/* 車輛動力學引擎（純計算，不碰畫面）。單位全部是 SI：公尺、公斤、秒、N、弧度。
   車身座標：+X 左、+Y 上、+Z 前（右手系）。固定步長 1 ms。 */
var G = 9.81, RHO_AIR = 1.225, DT = 0.001;
var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
var lerp = function (a, b, t) { return a + (b - a) * t; };
function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function table(t, x) { // 線性內插查表 [[x,y],...]
  if (x <= t[0][0]) return t[0][1];
  for (var i = 1; i < t.length; i++) if (x < t[i][0])
    return lerp(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]));
  return t[t.length - 1][1];
}

/* 虛構車輛，新車的馬力、扭力、車重參考真實跑車的公開數據。
   tank=油箱公升數、eat=引擎耗油倍率、rub=吃胎倍率、ev=電動車（tank 以等效公升計，1 L 約 2.94 kWh 機械能）、
   perf=[0-100 秒, 極速 km/h]（實測值）、price=車價。
   k=輪端彈簧剛性 N/m，cb/cr=壓縮/回彈阻尼，arb=防傾桿，rc=側傾中心高度，
   split=前軸扭力比例，lsd=[預載 Nm, 鎖定比]，I=[俯仰,橫擺,側傾] 慣量 */
var CARS = {
  fr: {
    perf: [5.7, 279], tank: 62, eat: 1, rub: 1, price: 20000, tr: 'Balanced tank, fuel use and tyre wear. The easiest to learn',
    name: 'Gale S30', kind: 'Front engine, RWD', eng: 'front', look: 'Long-nose Japanese two-seat coupe', body: { nose: 0.08, tail: 0.22, roof: 0.22 }, mass: 1450, mu: 40, I: [2150, 2350, 520], wb: 2.575, front: 0.52, hcg: 0.46,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.25, k: [36000, 40000], cb: [2300, 2400], cr: [4000, 4200], arb: [17000, 7000], rc: [0.05, 0.09],
    CdA: 0.66, ClA: [0.06, 0.14], grip: 1.14, maxSteer: 0.62,
    torque: [[0, 120], [1000, 230], [1800, 400], [4800, 410], [6000, 370], [7000, 310], [7600, 230]], idle: 850, red: 7200, Ie: 0.17, turbo: 0.35, clutch: 720,
    gears: [3.63, 2.19, 1.54, 1.18, 0.95, 0.78], rev: 3.4, final: 3.35, split: 0, lsd: [60, 0.35], center: 0, eff: 0.9,
    brake: [2700, 1300]
  },
  ff: {
    perf: [6.3, 272], tank: 50, eat: 0.8, rub: 0.92, price: 17500, tr: 'Small tank but thrifty. Front tyres wear faster than the rears',
    name: 'Swift R20', kind: 'Front engine, FWD', eng: 'front', look: 'Five-door European hot hatch', body: { nose: -0.08, tail: 0.1, roof: 0.37 }, mass: 1360, mu: 38, I: [1950, 2150, 480], wb: 2.575, front: 0.62, hcg: 0.48,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.15, k: [37000, 34000], cb: [2400, 2000], cr: [4100, 3600], arb: [9000, 24000], rc: [0.05, 0.1],
    CdA: 0.7, ClA: [0.03, 0.1], grip: 1.12, maxSteer: 0.62,
    torque: [[0, 100], [1000, 180], [2300, 390], [4500, 400], [6200, 350], [6900, 290], [7300, 200]], idle: 850, red: 7000, Ie: 0.15, turbo: 0.5, clutch: 640,
    gears: [3.62, 2.12, 1.53, 1.13, 0.91, 0.74], rev: 3.5, final: 3.84, split: 1, lsd: [50, 0.3], center: 0, eff: 0.91,
    brake: [2600, 950]
  },
  awd: {
    perf: [3.6, 318], tank: 73, eat: 1.22, rub: 1.05, price: 150000, tr: 'High-revving, naturally aspirated. Big tank, big thirst',
    name: 'Falcon V10', kind: 'Mid engine, AWD', eng: 'mid', look: 'Low, wide supercar', body: { nose: 0.18, tail: 0.16, roof: -0.058 }, mass: 1520, mu: 42, I: [1900, 2150, 540], wb: 2.575, front: 0.43, hcg: 0.43,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.45, k: [48000, 62000], cb: [2900, 3400], cr: [4700, 5400], arb: [26000, 17000], rc: [0.04, 0.07],
    CdA: 0.72, ClA: [0.35, 0.6], grip: 1.28, maxSteer: 0.58,
    torque: [[0, 150], [1000, 330], [3000, 450], [5000, 520], [6500, 560], [8000, 510], [8800, 400]], idle: 950, red: 8500, Ie: 0.14, turbo: 0, clutch: 900,
    gears: [3.13, 2.19, 1.63, 1.29, 1.03, 0.84], rev: 3.2, final: 4.15, split: 0.35, lsd: [70, 0.35], center: 250, eff: 0.88,
    brake: [3300, 2000]
  },
  muscle: {
    perf: [6.6, 294], tank: 70, eat: 1.3, rub: 1.22, price: 25000, tr: 'Huge torque. Eats rear tyres and fuel',
    name: 'Tiger M50', kind: 'Front engine, RWD', eng: 'front', look: 'American muscle: flat nose, wide hips, scoop', body: { nose: 0.06, tail: 0.49, roof: 0.29 }, mass: 1690, mu: 44, I: [2600, 2850, 640], wb: 2.575, front: 0.55, hcg: 0.5,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.45, k: [38000, 40000], cb: [2500, 2600], cr: [4300, 4400], arb: [19000, 8000], rc: [0.05, 0.1],
    CdA: 0.78, ClA: [0.05, 0.12], grip: 1.15, maxSteer: 0.62,
    torque: [[0, 200], [1000, 430], [2500, 560], [4200, 610], [5500, 560], [6500, 460], [7000, 340]], idle: 750, red: 6600, Ie: 0.24, turbo: 0, clutch: 980,
    gears: [3.2, 2.05, 1.5, 1.18, 0.95, 0.75], rev: 3.2, final: 3.15, split: 0, lsd: [80, 0.4], center: 0, eff: 0.9,
    brake: [3000, 1450]
  },
  rally: {
    perf: [5.0, 268], tank: 55, eat: 0.95, rub: 0.86, price: 29000, tr: 'Tyres last, and grass or gravel barely slow it',
    name: 'Fox R4', kind: 'Front engine, AWD', eng: 'front', look: 'Three-door rally hatch with lamp pod and roof wing', body: { nose: -0.12, tail: 0.07, roof: 0.37 }, mass: 1290, mu: 38, I: [1850, 2050, 480], wb: 2.575, front: 0.57, hcg: 0.52, dirt: 1.28,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.2, k: [33000, 33000], cb: [2500, 2400], cr: [4200, 4100], arb: [10000, 15000], rc: [0.05, 0.1],
    CdA: 0.76, ClA: [0.1, 0.26], grip: 1.14, maxSteer: 0.66,
    torque: [[0, 120], [1000, 200], [2400, 440], [4500, 460], [6000, 390], [7000, 300], [7500, 200]], idle: 900, red: 7000, Ie: 0.14, turbo: 0.55, clutch: 760,
    gears: [3.5, 2.2, 1.6, 1.22, 0.98, 0.8], rev: 3.4, final: 3.9, split: 0.45, lsd: [90, 0.4], center: 350, eff: 0.87,
    brake: [2600, 1250]
  },
  gt: {
    perf: [4.9, 305], tank: 74, eat: 1.1, rub: 1, price: 85000, tr: 'AWD and a big tank: fast with long range',
    name: 'Wolf GT4', kind: 'Front engine, AWD', eng: 'front', look: 'All-wheel-drive Japanese GT, four round tail lights', body: { nose: 0.02, tail: 0.32, roof: 0.28 }, mass: 1610, mu: 43, I: [2300, 2500, 580], wb: 2.575, front: 0.54, hcg: 0.46,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.4, k: [50000, 52000], cb: [3000, 3000], cr: [4900, 5000], arb: [20000, 19000], rc: [0.04, 0.08],
    CdA: 0.76, ClA: [0.3, 0.55], grip: 1.24, maxSteer: 0.6,
    torque: [[0, 150], [1000, 260], [2600, 540], [5200, 600], [6400, 540], [7200, 430], [7700, 300]], idle: 900, red: 7300, Ie: 0.16, turbo: 0.5, clutch: 960,
    gears: [3.36, 2.1, 1.49, 1.16, 0.95, 0.79], rev: 3.3, final: 3.7, split: 0.35, lsd: [80, 0.4], center: 300, eff: 0.88,
    brake: [3300, 1800]
  },
  suv: {
    perf: [4.6, 289], tank: 88, eat: 1.35, rub: 1.2, price: 35000, tr: 'Largest tank, but heavy and thirsty',
    name: 'Mastiff X8', kind: 'Front engine, AWD', eng: 'front', look: 'Boxy off-roader with the spare on the back door', body: { nose: -0.1, tail: 0.2, roof: 0.73 }, mass: 2050, mu: 48, I: [3300, 3500, 900], wb: 2.575, front: 0.54, hcg: 0.6, dirt: 1.16,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.6, k: [54000, 56000], cb: [3700, 3700], cr: [5400, 5400], arb: [36000, 34000], rc: [0.08, 0.12],
    CdA: 0.98, ClA: [0.02, 0.06], grip: 1.165, maxSteer: 0.6,
    torque: [[0, 220], [1000, 380], [2000, 760], [4500, 780], [5800, 680], [6600, 520], [7000, 380]], idle: 750, red: 6700, Ie: 0.22, turbo: 0.45, clutch: 1200,
    gears: [3.4, 2.2, 1.6, 1.25, 1.0, 0.8], rev: 3.3, final: 3.55, split: 0.42, lsd: [90, 0.35], center: 350, eff: 0.87,
    brake: [4000, 2300]
  },
  proto: {
    perf: [3.9, 298], tank: 75, eat: 0.95, rub: 0.82, price: 800000, tr: 'Built for endurance: gentle on tyres, long range',
    name: 'Owl P1', kind: 'Mid engine, RWD', eng: 'mid', look: 'Endurance prototype with huge downforce', body: { nose: 0.3, tail: 0.58, roof: -0.069 }, mass: 1080, mu: 34, I: [1500, 1700, 360], wb: 2.575, front: 0.46, hcg: 0.36,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.2, k: [82000, 88000], cb: [4200, 4300], cr: [5600, 5700], arb: [22000, 14000], rc: [0.03, 0.05],
    CdA: 0.86, ClA: [1.05, 1.4], grip: 1.36, maxSteer: 0.52,
    torque: [[0, 150], [1000, 280], [3000, 430], [5000, 500], [6500, 520], [7800, 480], [8500, 380]], idle: 1100, red: 8200, Ie: 0.1, turbo: 0.2, clutch: 820,
    gears: [2.95, 2.15, 1.66, 1.35, 1.12, 0.94], rev: 3.1, final: 3.8, split: 0, lsd: [110, 0.5], center: 0, eff: 0.91,
    brake: [2900, 2000]
  },
  lite: {
    perf: [6.4, 233], tank: 45, eat: 0.72, rub: 0.72, price: 12500, tr: 'Lightest petrol car. Fuel and tyres last for ages', ref: 'Light Japanese roadster',
    name: 'Sparrow M5', kind: 'Front engine, RWD', eng: 'front', look: 'Two-seat soft-top roadster', body: { nose: -0.12, tail: 0.09, roof: 0.18 }, mass: 1080, mu: 32, I: [1480, 1640, 370], wb: 2.575, front: 0.51, hcg: 0.43,
    track: [0.898, 0.903], R0: 0.356, Iw: 0.95, k: [27000, 26000], cb: [1800, 1750], cr: [3100, 3000], arb: [10500, 4200], rc: [0.05, 0.09],
    CdA: 0.62, ClA: [0.03, 0.08], grip: 1.12, maxSteer: 0.64,
    torque: [[0, 80], [1000, 140], [2500, 185], [4000, 205], [6000, 198], [7000, 184], [7700, 140]], idle: 850, red: 7500, Ie: 0.09, turbo: 0, clutch: 360,
    gears: [3.95, 2.42, 1.72, 1.31, 1.05, 0.86], rev: 3.7, final: 3.95, split: 0, lsd: [45, 0.35], center: 0, eff: 0.92,
    brake: [1980, 960]
  },
  t86: {
    perf: [7.0, 224], tank: 50, eat: 0.75, rub: 0.85, price: 10500, tr: 'Light, thrifty and tail-happy. Great for drifting', ref: 'Eighties Japanese hatchback',
    name: 'Kite T86', kind: 'Front engine, RWD', eng: 'front', look: 'Boxy eighties hatchback coupe', body: { nose: -0.02, tail: 0.34, roof: 0.27 }, mass: 960, mu: 30, I: [1380, 1520, 340], wb: 2.575, front: 0.53, hcg: 0.46,
    track: [0.898, 0.903], R0: 0.356, Iw: 0.9, k: [25000, 24000], cb: [1700, 1600], cr: [2900, 2800], arb: [9500, 4800], rc: [0.05, 0.12],
    CdA: 0.67, ClA: [0.02, 0.05], grip: 1.09, maxSteer: 0.68,
    torque: [[0, 60], [1000, 100], [3000, 142], [5200, 160], [7000, 157], [7800, 146], [8300, 105]], idle: 950, red: 8000, Ie: 0.075, turbo: 0, clutch: 300,
    gears: [3.59, 2.22, 1.58, 1.2, 0.96], rev: 3.5, final: 4.75, split: 0, lsd: [80, 0.5], center: 0, eff: 0.91,
    brake: [1760, 860]
  },
  r9: {
    perf: [3.9, 291], tank: 64, eat: 1.02, rub: 0.9, price: 230000, tr: '9,000 rpm flat-six. Weight on the rear, superb corner exits', ref: 'Rear-engine track special',
    name: 'Cicada R9', kind: 'Rear engine, RWD', eng: 'rear', look: 'Rear-engine track car, round lights, wide hips', body: { nose: -0.09, tail: 0.23, roof: 0.25 }, mass: 1450, mu: 38, I: [1950, 2150, 500], wb: 2.575, front: 0.41, hcg: 0.42,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.25, k: [48000, 68000], cb: [2800, 3500], cr: [4600, 5600], arb: [24000, 9000], rc: [0.04, 0.06],
    CdA: 0.84, ClA: [0.7, 1.4], grip: 1.3, maxSteer: 0.6,
    torque: [[0, 150], [1000, 280], [3000, 380], [5000, 430], [6300, 465], [8000, 452], [8500, 438], [9200, 330]], idle: 950, red: 9000, Ie: 0.11, turbo: 0, clutch: 820,
    gears: [3.2, 2.24, 1.7, 1.36, 1.12, 0.94], rev: 3.2, final: 4.25, split: 0, lsd: [80, 0.42], center: 0, eff: 0.92,
    brake: [3000, 2150]
  },
  f2: {
    perf: [4.3, 334], tank: 65, eat: 0.88, rub: 1.08, price: 340000, tr: 'Thrifty hybrid. All 800 hp goes to the rear wheels', ref: 'Mid-engine V6 hybrid supercar',
    name: 'Eagle F2', kind: 'Mid engine, RWD', eng: 'mid', look: 'Curvy hybrid supercar', body: { nose: 0.1, tail: 0.04, roof: 0 }, mass: 1500, mu: 40, I: [1850, 2100, 520], wb: 2.575, front: 0.42, hcg: 0.42,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.35, k: [47000, 62000], cb: [2850, 3400], cr: [4700, 5400], arb: [24000, 11000], rc: [0.04, 0.06],
    CdA: 0.7, ClA: [0.4, 0.75], grip: 1.3, maxSteer: 0.58,
    torque: [[0, 350], [1000, 480], [3000, 700], [6000, 740], [7500, 740], [8000, 725], [8700, 520]], idle: 950, red: 8500, Ie: 0.12, turbo: 0.12, clutch: 1200,
    gears: [2.95, 2.14, 1.67, 1.36, 1.13, 0.95, 0.81], rev: 3.1, final: 4.05, split: 0, lsd: [90, 0.42], center: 0, eff: 0.91,
    brake: [3250, 2100]
  },
  v12: {
    perf: [3.3, 354], tank: 78, eat: 1.4, rub: 1.15, price: 400000, tr: '1,000 hp V12. Big tank that still empties fast', ref: 'V12 hybrid flagship',
    name: 'Shark V12', kind: 'Mid engine, AWD', eng: 'mid', look: 'Sharp wedge with a 1,000 hp V12', body: { nose: 0.34, tail: 0.22, roof: -0.046 }, mass: 1780, mu: 44, I: [2250, 2550, 620], wb: 2.575, front: 0.44, hcg: 0.43,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.5, k: [56000, 70000], cb: [3300, 3900], cr: [5400, 6200], arb: [28000, 17000], rc: [0.04, 0.07],
    CdA: 0.76, ClA: [0.42, 0.72], grip: 1.31, maxSteer: 0.58,
    torque: [[0, 480], [1000, 600], [3000, 800], [5500, 890], [7000, 900], [8500, 840], [9300, 755], [9800, 560]], idle: 1000, red: 9500, Ie: 0.17, turbo: 0, clutch: 1600,
    gears: [2.9, 2.1, 1.64, 1.33, 1.1, 0.93, 0.8], rev: 3.1, final: 4.35, split: 0.36, lsd: [90, 0.38], center: 320, eff: 0.88,
    brake: [3900, 2500]
  },
  ev: {
    perf: [3.2, 256], tank: 44, eat: 0.8, rub: 1.28, price: 65000, ev: 1, tr: 'Lifting off and braking recharge it. Instant torque', ref: 'Four-door electric performance car',
    name: 'Eel E7', kind: 'Dual motor, AWD', eng: 'front', look: 'Four-door electric fastback, glass roof', body: { nose: -0.05, tail: 0.37, roof: 0.3 }, mass: 2230, mu: 48, I: [3300, 3600, 760], wb: 2.575, front: 0.49, hcg: 0.44,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.6, k: [62000, 65000], cb: [3900, 4000], cr: [6000, 6100], arb: [27000, 24000], rc: [0.05, 0.08],
    CdA: 0.62, ClA: [0.05, 0.14], grip: 1.21, maxSteer: 0.6,
    torque: [[0, 650], [8000, 650], [10000, 535], [12000, 445], [14000, 380], [16000, 325], [16600, 200]], idle: 60, red: 16000, Ie: 0.045, turbo: 0, clutch: 1100,
    gears: [1.95, 1], rev: 1.9, final: 8.1, split: 0.42, lsd: [60, 0.3], center: 200, eff: 0.94,
    brake: [4300, 2700]
  },
  kei: {
    perf: [7.0, 217], tank: 36, eat: 0.6, rub: 0.7, price: 9000, tr: 'Under 800 kg. Darts into corners, but the front pushes wide on power', ref: 'Japanese kei hot hatch',
    name: 'Bean K6', kind: 'Front engine, FWD', eng: 'front', look: 'Tall little Japanese city car', body: { nose: -0.23, tail: 0.04, roof: 0.47 }, mass: 790, mu: 25, I: [1010, 1090, 300], wb: 2.575, front: 0.61, hcg: 0.5,
    track: [0.898, 0.903], R0: 0.356, Iw: 0.72, k: [21000, 19500], cb: [1400, 1250], cr: [2450, 2250], arb: [5000, 14500], rc: [0.05, 0.1],
    CdA: 0.66, ClA: [0.01, 0.03], grip: 1.07, maxSteer: 0.68,
    torque: [[0, 60], [1200, 90], [2600, 185], [4200, 190], [6000, 168], [7500, 128], [8200, 80]], idle: 950, red: 7800, Ie: 0.055, turbo: 0.55, clutch: 330,
    gears: [3.6, 2.15, 1.5, 1.14, 0.9], rev: 3.4, final: 4.4, split: 1, lsd: [35, 0.25], center: 0, eff: 0.92,
    brake: [1520, 520]
  },
  drift: {
    perf: [6.0, 310], tank: 60, eat: 1.15, rub: 1.35, price: 75000, tr: 'Huge steering lock and a locked rear axle. Built to go sideways', ref: 'Nineties Japanese drift coupe',
    name: 'Crane D15', kind: 'Front engine, RWD', eng: 'front', look: 'Nineties Japanese drift coupe, wide kit', body: { nose: 0.03, tail: 0.37, roof: 0.22 }, mass: 1240, mu: 36, I: [1700, 1880, 430], wb: 2.575, front: 0.53, hcg: 0.43,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.1, k: [44000, 30000], cb: [2600, 2000], cr: [4300, 3500], arb: [23000, 4500], rc: [0.04, 0.09],
    CdA: 0.86, ClA: [0.12, 0.14], grip: 1.18, maxSteer: 0.95,
    torque: [[0, 110], [1500, 220], [3200, 400], [4600, 590], [6200, 600], [7200, 530], [7800, 380]], idle: 950, red: 7600, Ie: 0.12, turbo: 0.48, clutch: 1050,
    gears: [3.3, 2.1, 1.55, 1.2, 0.96, 0.8], rev: 3.3, final: 3.75, split: 0, lsd: [230, 0.85], center: 0, eff: 0.9,
    brake: [2500, 1200]
  },
  hyper: {
    perf: [3.5, 416], tank: 100, eat: 1.7, rub: 1.3, price: 700000, tr: 'Four turbos and 1,500 hp. Nothing is faster in a straight line, but it is heavy', ref: 'Quad-turbo W16 hypercar',
    name: 'Comet W16', kind: 'Mid engine, AWD', eng: 'mid', look: 'Rounded hypercar with a moving wing', body: { nose: 0.07, tail: 0.26, roof: 0.07 }, mass: 1990, mu: 50, I: [2700, 3000, 740], wb: 2.575, front: 0.44, hcg: 0.44,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.75, k: [60000, 76000], cb: [3700, 4300], cr: [5900, 6700], arb: [30000, 20000], rc: [0.04, 0.07],
    CdA: 0.74, ClA: [0.35, 0.6], grip: 1.31, maxSteer: 0.56,
    torque: [[0, 500], [1000, 800], [2000, 1500], [5000, 1600], [6000, 1570], [6700, 1560], [7200, 1050]], idle: 800, red: 6950, Ie: 0.32, turbo: 0.55, clutch: 2500,
    gears: [2.9, 1.95, 1.42, 1.08, 0.86, 0.7, 0.57], rev: 3, final: 3.8, split: 0.42, lsd: [100, 0.4], center: 420, eff: 0.88,
    brake: [4700, 2950]
  },
  sky: {
    perf: [3.4, 262], tank: 46, eat: 0.8, rub: 1.05, price: 240000, ev: 1, fly: 1, tr: 'Press H to fly. Wheels fold flat into four lift fans', ref: 'Flying electric car concept',
    name: 'Skyray X4', kind: 'Dual motor, AWD', eng: 'front', look: 'Glass canopy, light bars, wheels that turn into fans', body: { nose: 0.06, tail: 0.4, roof: 0.24 }, mass: 1580, mu: 38, I: [2350, 2620, 560], wb: 2.575, front: 0.48, hcg: 0.41,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.3, k: [48000, 50000], cb: [2900, 3000], cr: [4600, 4700], arb: [24000, 21000], rc: [0.05, 0.08],
    CdA: 0.58, ClA: [0.1, 0.2], grip: 1.17, maxSteer: 0.6,
    torque: [[0, 440], [8000, 440], [10000, 365], [12000, 305], [14000, 260], [16000, 225], [16600, 140]], idle: 60, red: 16000, Ie: 0.045, turbo: 0, clutch: 900,
    gears: [1.95, 1], rev: 1.9, final: 8.1, split: 0.42, lsd: [60, 0.3], center: 200, eff: 0.94,
    brake: [3500, 2200]
  },
  vapor: {
    perf: [2.8, 316], tank: 60, eat: 0.95, rub: 1.1, price: 550000, ev: 1, fly: 1, cold: 1, tr: 'Fill the air tanks, then press H: cold-gas thrusters throw the car into the air', ref: 'Electric roadster with a cold-gas thruster pack',
    name: 'Condor R2', kind: 'Triple motor, AWD', eng: 'mid', look: 'Glass-roof electric roadster, nozzles hidden in the body', body: { nose: 0.06, tail: 0.3, roof: 0.1 }, mass: 2080, mu: 44, I: [2700, 3050, 700], wb: 2.575, front: 0.47, hcg: 0.39,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.5, k: [60000, 66000], cb: [3600, 3800], cr: [5600, 5900], arb: [29000, 24000], rc: [0.04, 0.07],
    CdA: 0.59, ClA: [0.3, 0.52], grip: 1.33, maxSteer: 0.58,
    torque: [[0, 820], [8000, 820], [10000, 700], [12000, 596], [14000, 511], [16000, 442], [17600, 352], [18400, 180]], idle: 60, red: 18000, Ie: 0.05, turbo: 0, clutch: 1700,
    gears: [1.8, 1], rev: 1.9, final: 7.4, split: 0.38, lsd: [90, 0.35], center: 260, eff: 0.94,
    brake: [4700, 2900]
  },
  wasp: {
    perf: [3.7, 262], tank: 40, eat: 0.7, rub: 0.78, price: 370000, tr: '620 kg and 11,500 rpm. Feels like a kart: instant, twitchy, unforgiving', ref: 'Ultralight track toy',
    name: 'Wasp 620', kind: 'Mid engine, RWD', eng: 'mid', look: 'Tiny track car with bulging arches', body: { nose: -0.04, tail: -0.1, roof: -0.028 }, mass: 620, mu: 21, I: [730, 830, 195], wb: 2.575, front: 0.43, hcg: 0.34,
    track: [0.898, 0.903], R0: 0.356, Iw: 0.7, k: [36000, 43000], cb: [1500, 1750], cr: [2450, 2850], arb: [7500, 3500], rc: [0.03, 0.05],
    CdA: 0.82, ClA: [0.45, 0.72], grip: 1.35, maxSteer: 0.56,
    torque: [[0, 50], [2000, 110], [5000, 165], [8000, 203], [10000, 205], [11000, 192], [11800, 130]], idle: 1300, red: 11500, Ie: 0.032, turbo: 0, clutch: 380,
    gears: [2.7, 2, 1.6, 1.32, 1.12, 0.97], rev: 2.8, final: 5.5, split: 0, lsd: [55, 0.45], center: 0, eff: 0.93,
    brake: [1350, 880]
  },
  truck: {
    perf: [5.9, 267], tank: 95, eat: 1.5, rub: 1.1, price: 22500, tr: 'Tall, heavy and light at the back. Leans, slides and shrugs off dirt', ref: 'Supercharged desert pickup',
    name: 'Bison T8', kind: 'Front engine, AWD', eng: 'front', look: 'Desert pickup with bed, roll bar and roof lamps', body: { nose: 0.02, tail: 0.5, roof: 0.75 }, mass: 2380, mu: 54, I: [4000, 4300, 1050], wb: 2.575, front: 0.61, hcg: 0.66, dirt: 1.34,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.95, k: [47000, 44000], cb: [3600, 3000], cr: [5200, 4600], arb: [40000, 12000], rc: [0.08, 0.16],
    CdA: 1.45, ClA: [0, 0.02], grip: 1.1, maxSteer: 0.62,
    torque: [[0, 250], [1000, 520], [2400, 840], [4000, 880], [5500, 800], [6200, 690], [6700, 480]], idle: 700, red: 6400, Ie: 0.28, turbo: 0.1, clutch: 1450,
    gears: [4.2, 2.7, 1.9, 1.42, 1.12, 0.9], rev: 3.6, final: 3.3, split: 0.3, lsd: [110, 0.4], center: 160, eff: 0.86,
    brake: [5200, 2300]
  },
  retro: {
    perf: [6.1, 249], tank: 64, eat: 1.05, rub: 0.8, price: 9500, tr: 'Thin tyres, soft springs, slow steering. Slides early, but always gently', ref: 'Sixties grand tourer',
    name: 'Heron 63', kind: 'Front engine, RWD', eng: 'front', look: 'Sixties European grand tourer with chrome', body: { nose: 0.23, tail: 0.29, roof: 0.17 }, mass: 1190, mu: 40, I: [1750, 1900, 420], wb: 2.575, front: 0.51, hcg: 0.48,
    track: [0.898, 0.903], R0: 0.356, Iw: 1.2, k: [23000, 22000], cb: [1700, 1600], cr: [2900, 2750], arb: [8500, 1500], rc: [0.06, 0.12],
    CdA: 0.72, ClA: [-0.02, -0.02], grip: 1.05, maxSteer: 0.66,
    torque: [[0, 130], [1000, 240], [2500, 330], [4000, 365], [5200, 340], [6000, 290], [6500, 200]], idle: 750, red: 6100, Ie: 0.24, turbo: 0, clutch: 640,
    gears: [2.95, 1.9, 1.33, 1], rev: 3, final: 3.2, split: 0, lsd: [35, 0.2], center: 0, eff: 0.9,
    brake: [2200, 1000]
  }
};
/* 手感表：每台車的方向盤、輪胎、變速箱、電子系統都不一樣，全部是物理引擎真的會用到的數字。
   st 方向盤轉動速度 rad/s、kb 鍵盤轉向靈敏度、gr 前/後輪抓地比例（前大=靈活、後大=穩定）、
   kp/ap 縱向/側向的峰值滑移（小=反應利、大=滑得早但好控制）、C 過了峰值後掉多快（大=說滑就滑）、
   rx 胎壁鬆弛長度 m（小=指哪打哪、大=軟綿綿）、lag 渦輪遲滯秒數、eb 引擎煞車倍率、sh 換檔秒數、
   trail 回正力臂、es/ek 穩定系統介入門檻與力道、ls 載重敏感度、ot 最佳胎溫、hb 手煞車扭矩、aa 可動空力 */
var FEEL0 = { st: 3.2, kb: 1, gr: [1, 1], kp: 0.105, ap: [0.145, 0.145], C: 1.5, rx: [0.25, 0.45], lag: 0.35, eb: 1, sh: 0.16, trail: 0.035, es: [0.12, 0.16], ek: 1, ls: 0.09, ot: 85, hb: 2100, aa: 0 };
var FEEL = {
  fr: { st: 3, trail: 0.04, sh: 0.17, t: 'Calm and honest. It tells you early when grip runs out' },
  ff: { st: 3.6, kb: 1.1, gr: [0.985, 1.035], ap: [0.15, 0.14], lag: 0.45, eb: 1.25, t: 'Pulls itself through corners. Lift off to tuck the nose in' },
  awd: { st: 3.8, kb: 1.1, gr: [1, 1.01], ap: [0.128, 0.13], rx: [0.18, 0.32], eb: 1.4, sh: 0.06, ot: 90, t: 'Razor quick and planted. Lives above 6,000 rpm' },
  muscle: { st: 2.4, kb: 0.85, gr: [1, 0.985], ap: [0.165, 0.175], C: 1.42, rx: [0.32, 0.62], eb: 1.5, sh: 0.21, es: [0.2, 0.26], ek: 0.7, t: 'Lazy steering, wild rear end. Squeeze the throttle, never stamp' },
  rally: { st: 3.7, kb: 1.15, gr: [1.01, 0.985], kp: 0.13, ap: [0.175, 0.18], C: 1.36, lag: 0.28, sh: 0.11, es: [0.24, 0.3], ek: 0.7, hb: 2900, t: 'Happy sliding on anything. Flick it in and stay on the power' },
  gt: { st: 3.3, gr: [0.995, 1.015], ap: [0.135, 0.135], C: 1.54, rx: [0.2, 0.36], sh: 0.08, ot: 92, t: 'Heavy but glued down. Brake late, get on the power early' },
  suv: { st: 2.2, kb: 0.8, gr: [0.985, 1.02], ap: [0.17, 0.165], C: 1.44, rx: [0.36, 0.7], ls: 0.1, sh: 0.2, t: 'Big, soft and slow to turn. Plan every corner early' },
  proto: { st: 4.5, kb: 1.15, kp: 0.085, ap: [0.108, 0.112], C: 1.6, rx: [0.13, 0.22], eb: 1.6, sh: 0.04, ot: 98, es: [0.09, 0.12], t: 'The faster you go, the more it sticks. Snaps if you overdo it' },
  lite: { st: 3.5, kb: 1.1, gr: [1.012, 0.995], ap: [0.15, 0.155], C: 1.42, eb: 1.2, trail: 0.045, sh: 0.15, t: 'Light on its feet, chatty steering. Carry speed, do not brake much' },
  t86: { st: 3.4, kb: 1.1, gr: [1.02, 0.965], kp: 0.12, ap: [0.15, 0.185], C: 1.34, sh: 0.19, es: [0.3, 0.38], ek: 0.55, hb: 2600, t: 'The tail steps out slowly and waits for you. A drifting teacher' },
  r9: { st: 3.9, kb: 1.05, gr: [0.972, 1.035], ap: [0.122, 0.13], C: 1.56, rx: [0.17, 0.3], eb: 1.7, sh: 0.07, trail: 0.048, ot: 92, t: 'Light nose, heavy tail. Trail the brakes in, then rocket out' },
  f2: { st: 4.4, kb: 1.2, gr: [1.028, 0.985], ap: [0.122, 0.132], C: 1.56, rx: [0.16, 0.3], lag: 0.12, sh: 0.05, ot: 90, t: 'Hyper-alert front end. Breathe on the wheel and it turns' },
  v12: { st: 3.1, gr: [0.99, 1.02], ap: [0.13, 0.135], C: 1.54, rx: [0.2, 0.36], eb: 1.6, sh: 0.055, ot: 92, t: 'A sledgehammer with four driven wheels. Wide, fast, dramatic' },
  ev: { st: 2.8, kb: 0.95, ap: [0.14, 0.14], rx: [0.24, 0.42], ls: 0.1, sh: 0.05, t: 'Full power instantly, no gears to think about. Lifting off brakes for you' },
  kei: { st: 4.1, kb: 1.3, gr: [0.985, 1.03], ap: [0.16, 0.15], C: 1.4, rx: [0.2, 0.36], lag: 0.55, eb: 1.3, sh: 0.18, ls: 0.06, t: 'Changes direction like a fly. Slow, so never lose momentum' },
  drift: { st: 4.6, kb: 1.35, gr: [1.05, 0.97], kp: 0.13, ap: [0.18, 0.215], C: 1.3, rx: [0.26, 0.42], lag: 0.6, sh: 0.1, trail: 0.055, es: [0.5, 0.65], ek: 0.45, hb: 4200, t: 'Wants to be sideways. The wheel spins back by itself, so let it' },
  hyper: { st: 2.9, kb: 0.9, gr: [0.985, 1.02], ap: [0.128, 0.134], C: 1.56, rx: [0.2, 0.36], lag: 0.75, eb: 1.3, sh: 0.05, ls: 0.1, ot: 92, aa: 1, t: 'A pause, then an explosion. The wing flips up as an air brake' },
  sky: { st: 3.3, kb: 1.05, ap: [0.135, 0.14], rx: [0.2, 0.36], ls: 0.1, sh: 0.05, t: 'Quiet and quick on the road. In the air it leans into corners like a drone' },
  vapor: { st: 3.1, gr: [0.99, 1.015], ap: [0.13, 0.134], C: 1.54, rx: [0.19, 0.34], ls: 0.1, sh: 0.05, ot: 92, t: 'Violent off the line, heavy in the bends. One big leap, then wait for the tanks' },
  wasp: { st: 5.6, kb: 1.35, gr: [1.012, 0.99], kp: 0.088, ap: [0.105, 0.112], C: 1.62, rx: [0.1, 0.17], eb: 1.9, sh: 0.045, trail: 0.05, ls: 0.05, ot: 80, es: [0.16, 0.2], ek: 0.6, t: 'No weight, no filter. Every twitch of your hands goes to the road' },
  truck: { st: 1.9, kb: 0.75, gr: [1.01, 0.955], kp: 0.14, ap: [0.19, 0.2], C: 1.32, rx: [0.42, 0.85], ls: 0.085, sh: 0.24, es: [0.2, 0.26], hb: 3200, t: 'Leans like a boat and the empty bed hops around. Great fun off road' },
  retro: { st: 2.3, kb: 0.85, gr: [1, 0.985], kp: 0.15, ap: [0.215, 0.225], C: 1.22, rx: [0.38, 0.72], eb: 1.4, sh: 0.32, trail: 0.06, es: [0.4, 0.5], ek: 0.4, ot: 70, t: 'Floats and slides like a dance. Four gears, long arms, big smile' }
};
/* 招牌配備：每台車都有一項別台沒有的機構，全部在 step() 裡真的算。
   a 是正在作用、b 是待命時的狀態文字（車況面板用）；沒有 a 的是隨時都在工作的零件 */
var SIG = {
  fr: { n: 'Ram-air intake', d: 'Speed pushes extra air into the engine: up to 5% more power', a: 'Feeding air', b: 'Needs speed' },
  ff: { n: 'Overboost', d: 'Floor it for 8 seconds of 10% more boost, then let it recover', a: 'Overboosting', b: 'Ready' },
  awd: { n: 'Magnetic dampers', d: 'The dampers stiffen in milliseconds when you brake or turn hard', a: 'Stiffened', b: 'Supple' },
  muscle: { n: 'Cylinder shut-off', d: 'Rests four of its eight cylinders at light throttle to save fuel', a: 'Running on four', b: 'All eight firing' },
  rally: { n: 'Anti-lag', d: 'Keeps the turbo spinning when you lift, so power is there on corner exit', a: 'Holding boost', b: 'Ready' },
  gt: { n: 'Endurance brake ducts', d: 'Brakes shed heat 60% faster and hardly ever fade' },
  suv: { n: 'Active anti-roll bars', d: 'Electric motors twist the bars to hold the tall body flat in corners', a: 'Holding flat', b: 'Relaxed' },
  proto: { n: 'Drag-reduction flap', d: 'The rear flap opens on straights and snaps shut when you brake or turn', a: 'Flap open', b: 'Flap closed' },
  lite: { n: 'Featherweight flywheel', d: 'The engine spins up and down 40% faster than normal' },
  t86: { n: 'Second cam profile', d: 'A taller cam takes over above 5,600 rpm for 7% more power', a: 'High cam', b: 'Low cam' },
  r9: { n: 'Rear-wheel steering', d: 'The rear wheels turn against the fronts in slow corners and with them at speed', a: 'Steering the rear', b: 'Rear wheels straight' },
  f2: { n: 'Hybrid boost', d: 'Braking charges a small battery. Full throttle spends it as 60 hp', a: 'Boosting', b: 'Charging under braking' },
  v12: { n: 'Split active flaps', d: 'One side presses down harder in a corner and helps swing the car in', a: 'Turning in', b: 'Level' },
  ev: { n: 'One-pedal regeneration', d: 'Lifting off slows the car and puts the energy back in the battery', a: 'Recharging', b: 'Ready' },
  kei: { n: 'Inside-wheel braking', d: 'Gently brakes the inside front wheel to pull the nose into the corner', a: 'Pulling in', b: 'Ready' },
  drift: { n: 'Hydraulic handbrake', d: 'Pulling it also opens the clutch, so the rear locks while the engine stays on song', a: 'Clutch open', b: 'Ready' },
  hyper: { n: 'Air-brake wing', d: 'Lies flat on straights and stands up when you brake', a: 'Air brake up', b: 'Ready' },
  sky: { n: 'Flight mode', d: 'H takes off and lands. Flight cells last about 25 seconds and refill on the ground', a: 'Flying', b: 'Ready' },
  vapor: { n: 'Cold-gas thrusters', d: 'A compressor fills the air tanks in about 15 seconds. Only full tanks can launch, then ten nozzles carry the car for a few seconds', a: 'Venting', b: 'Compressor running' },
  wasp: { n: 'Ground-effect floor', d: 'The closer the floor gets to the road, the harder it sucks the car down' },
  truck: { n: 'Locking differentials', d: 'All four wheels lock together on grass, gravel and snow', a: 'Locked', b: 'Open' },
  retro: { n: 'Electric overdrive', d: 'Adds a long fifth ratio when you cruise in top gear', a: 'Overdrive in', b: 'Out' }
};
CARS.lite.Ie *= 0.6; CARS.gt.bq = 1.6;
Object.keys(CARS).forEach(function (id) { var s = CARS[id]; s.sig = id; var f = s.f = Object.assign({}, FEEL0, FEEL[id]); f.B = Math.tan(Math.PI / 2 / f.C); s.shiftT = f.sh; });
/* 車庫用的手感評分（0～1），直接從物理數字換算 */
function feelBars(s) {
  var f = s.f, n = function (a, b, x) { return clamp((x - a) / (b - a), 0.04, 1); };
  return { turn: n(0.6, 4.6, 0.55 * f.st * f.kb * Math.pow(1700 / (s.I[1] / s.mass * 1160), 0.6) + 0.5 * (0.145 / f.ap[0]) - 0.8 * f.rx[1]), slide: n(-0.07, 0.11, (f.gr[0] - f.gr[1]) + (1 - s.split) * 0.03 - 0.02 + (f.es[0] - 0.12) * 0.05), forgive: n(1.66, 1.18, f.C - (f.ap[1] - 0.145) * 0.6), weight: n(500, 2500, s.mass), punch: s.ev ? 1 : n(1, 0.05, s.turbo * (0.35 + f.lag) + f.sh * 0.8) };
}
/* 輪胎配方：grip 抓地倍率、wear 磨耗倍率、water 對水滑的抵抗、cold 低溫/濕滑路面加成 */
var TYRES = {
  soft: { name: 'Soft', note: 'Most grip, wears fast', color: '#e0281f', grip: 1.05, wear: 1.75, water: 0, slick: 1 },
  med: { name: 'Medium', note: 'Balanced grip and life', color: '#ffc93c', grip: 1, wear: 1, water: 0, slick: 1 },
  hard: { name: 'Hard', note: 'Long life, less grip', color: '#f1f0eb', grip: 0.965, wear: 0.58, water: 0, slick: 0.98 },
  wet: { name: 'Wet', note: 'For rain and snow', color: '#2f8fe0', grip: 0.89, wear: 1.2, water: 0.7, slick: 1.2 }
};
/* 消耗倍率：1 = 真實速率。短程賽事照真實速率用不到維修站，倍率由 pit.js 依賽程長度換算 */
var USE = { off: { wear: 0, fuel: 0 }, real: { wear: 1, fuel: 1 } }, KWH = 2.94;
function fuelTxt(s, l) { return s.ev ? Math.round(l * KWH) + ' kWh' : Math.round(l) + ' L'; }

var WEATHER = { // mu 倍率、滑移峰值倍率、水膜 mm、氣溫、路溫
  dry: { mu: 1, peak: 1, water: 0, air: 24, road: 36 },
  wet: { mu: 0.74, peak: 1.05, water: 1.5, air: 16, road: 18 },
  snow: { mu: 0.32, peak: 1.8, water: 0, air: -3, road: -4 }
};

/* Magic Formula（已正規化：x=1 為峰值） */
var MF_C = 1.5, MF_B = Math.tan(Math.PI / 2 / MF_C);
function magic(x, C, B) { return Math.sin((C || MF_C) * Math.atan((B || MF_B) * x)); }

var WEAR = 4.2e-8; function abs1(x) { x = Math.sin(x * 12.9898) * 43758.5453; return x - Math.floor(x); }
function Car(spec, world, weather) {
  this.s = spec; this.world = world; this.w = WEATHER[weather || 'dry'];
  this.assist = { abs: true, tc: true, esc: true, auto: true };
  this.in = { throttle: 0, brake: 0, steer: 0, hand: 0 };
  this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.o = [0, 0, 0]; // o = 車身座標角速度
  var a = spec.wb * (1 - spec.front), b = spec.wb * spec.front;
  this.a = a; this.b = b; this.kt = 240000; this.ct = 350;
  this.wheels = [];
  for (var i = 0; i < 4; i++) {
    var f = i < 2, side = i % 2 ? -1 : 1, ax = f ? 0 : 1;
    var load = spec.mass * G * (f ? spec.front : 1 - spec.front) / 2;
    this.wheels.push({
      front: f, side: side, ax: ax, x: side * spec.track[ax], z: f ? a : -b, F0: load - spec.mu * G, stat: load,
      y: -(spec.hcg - (spec.R0 - load / this.kt)), q: 0, qd: 0, O: 0, rot: 0, wear: 0, k: 0, al: 0, Fx: 0, Fy: 0, Fz: load, Fs: load, steer: 0,
      T: this.w.air + 28, Tb: 80, abs: 1, tcut: 1, esc: 0, rho: 0, slip: 0, surf: 0, cp: [0, 0, 0], n: [0, 1, 0], fd: [0, 0, 1], ld: [1, 0, 0], g: {}, mu: 1
    });
  }
  this.sprung = spec.mass - 4 * spec.mu;
  this.fuel = Math.min(45, spec.tank || 45); this.use = USE.off; this.off = false; this.tyre = 'med'; this.kers = 0; this.kersP = 0; // 油量（公升）、消耗設定、輪胎配方、起跑蓄能（焦耳）
  this.we = spec.idle * Math.PI / 30; this.gear = 1; this.shiftT = 0; this.nextGear = 1; this.cut = 0; this.boost = 0; this.clutchT = 0;
  this.rack = 0; this.acc = [0, 0, 0]; this.impact = 0; this.time = 0; this.tcOn = this.escOn = this.absOn = false; this.shiftLock = 0;
  this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  this.dmgMode = 'full'; this.box = []; this.hits = []; this.initBox(); this.repair();
}
var P = Car.prototype;

/* 潰縮點：車殼外圍的結構點。每點的抗力 F = A + B·c（CRASH3 事故鑑定模型），c 是永久變形深度。
   撞擊力超過抗力時，點就往內退，動能被板金吃掉；所以變形大小完全由撞擊能量決定。 */
var CRUSH = { front: [11000, 105000, 0.72], rear: [10000, 95000, 0.5], side: [8000, 170000, 0.34], roof: [14000, 260000, 0.26], floor: [1e9, 0, 0] };
P.initBox = function () {
  var a = this.a, b = this.b, h = this.s.hcg0 || this.s.hcg, B = this.box, bd = this.s.body || { nose: 0, tail: 0, roof: 0 }, an = a + bd.nose, bt = b + bd.tail, add = function (k, x, y, z) { B.push({ k: k, r0: [x, y - h, z], r: [x, y - h, z], c: [0, 0, 0], d: 0, t: -9 }); };
  [-0.92, -0.47, 0, 0.47, 0.92].forEach(function (x) { var e = Math.abs(x) > 0.9 ? 0.2 : 0; add('front', x, 0.32, an + 0.82 - e); add('front', x, 0.6, an + 0.82 - e); add('rear', x, 0.34, -bt - 0.55 + e * 0.6); add('rear', x, 0.68, -bt - 0.55 + e * 0.6); });
  [1.01, -1.01].forEach(function (x) { [a + 0.36, a - 0.36, 0.42, -0.12, -b + 0.4, -b - 0.3].forEach(function (z) { add('side', x, 0.3, z); add('side', x * 0.985, 0.66, z); }); });
  [0.52, -0.52].forEach(function (x) { add('roof', x, 1.03 + bd.roof, 0.35); add('roof', x, 1.03 + bd.roof, -0.45); add('roof', x * 0.9, 0.98 + bd.roof, -1.0); add('floor', x * 1.5, 0.1, a + 0.06); add('floor', x * 1.5, 0.1, -b - 0.02); });
};
/* 維修站逐區修復：u 從 0 到 1。受損的區域一區接一區，每區敲四下，板金一下一下彈回原狀；
   每次都重新 assess()，所以車損、機件、空力會跟著板金一起恢復，不是最後才一次歸零。 */
P.mend = function (u) {
  var H = this.hurt, self = this; if (!H) {
    var m = {}; this.box.forEach(function (p) { var k = self.zone(p); if (p.d > .035 && (!m[k] || p.d > m[k].d)) m[k] = { d: p.d, p: p }; });
    H = this.hurt = { c: this.box.map(function (p) { return p.c.slice(); }), d: this.box.map(function (p) { return p.d; }), Z: ['front', 'left', 'right', 'roof', 'rear'].filter(function (k) { return m[k]; }), m: m, w: this.wheels.map(function (w) { return w.bend; }), dm: Object.assign({}, this.dmg), tot: this.damage, prog: {}, knock: 0 };
  }
  var n = H.Z.length, flat = this.wheels.map(function (w) { return w.flat; }), f = {}, hit = 0; H.now = H.Z[n - 1] || 'front';
  for (var j = n - 1; j >= 0; j--) { var t = clamp((u * (n + .35) - j) / 1.35, 0, 1), s = Math.min(3, Math.floor(t * 4)), q = clamp((t * 4 - s) / .3, 0, 1); H.prog[H.Z[j]] = t; f[H.Z[j]] = t >= 1 ? 1 : (s + q * q * (3 - 2 * q)) / 4; hit += Math.ceil(t * 4); if (t < 1) H.now = H.Z[j]; }
  this.knocked = hit > H.knock; H.knock = hit;
  this.box.forEach(function (p, i) { var k = 1 - (f[self.zone(p)] === undefined ? u : f[self.zone(p)]); p.d = H.d[i] * k; for (var a = 0; a < 3; a++) { p.c[a] = H.c[i][a] * k; p.r[a] = p.r0[a] + p.c[a]; } });
  this.assess(); this.wheels.forEach(function (w, i) { w.flat = flat[i]; if (w.bend > H.w[i]) w.bend = H.w[i]; });
};
P.zone = function (p) { return p.k === 'side' ? (p.r0[0] > 0 ? 'left' : 'right') : p.k === 'floor' ? 'front' : p.k; };
P.repair = function () {
  this.hurt = null;
  this.box.forEach(function (p) { p.r = p.r0.slice(); p.c = [0, 0, 0]; p.d = 0; });
  this.dmg = { front: 0, rear: 0, left: 0, right: 0, roof: 0, engine: 0, cooling: 0, aero: 0, gear: 0, leak: 0, total: 0 }; this.damage = 0; this.Tw = 90; this.dirty = true; this.peakG = 0;
  this.wheels.forEach(function (w) { w.toe = 0; w.camber = 0; w.flat = 0; w.bend = 0; w.line = 0; w.patch = undefined; });
};
/* 路邊急修：換掉爆胎的那幾輪，把撞歪的懸吊扳回還能開的程度 */
P.patch = function (which) { this.wheels.forEach(function (w, i) { if (!which[i] && !w.flat) return; if (w.bend > 0.5) { w.patch = w.bend; var k = 0.5 / w.bend; w.toe *= k; w.camber *= k; w.bend = 0.5; } w.flat = 0; w.wear = 0; w.T = 60; }); this.dirty = true; };
/* 由板金變形推算機件損傷 */
P.assess = function () {
  var D = this.dmg, sum = 0, W = this.wheels, max = { front: 0, rear: 0, left: 0, right: 0, roof: 0 }, core = 0, self = this; this.dirty = true;
  this.box.forEach(function (p) {
    if (p.k === 'floor') return; var c = Math.max(0, p.d - 0.03); sum += c; var k = p.k === 'side' ? (p.r0[0] > 0 ? 'left' : 'right') : p.k; max[k] = Math.max(max[k], c);
    if (p.k === 'front' && Math.abs(p.r0[0]) < 0.6) core = Math.max(core, c);
  });
  for (var k in max) D[k] = clamp(max[k] / CRUSH[k === 'left' || k === 'right' ? 'side' : k][2], 0, 1);
  D.total = this.damage = clamp(sum / 5, 0, 1); if (this.dmgMode !== 'full') return;
  D.cooling = clamp((core - 0.1) / 0.3, 0, 1); D.engine = this.s.eng !== 'front' ? clamp((max.rear - 0.16) / 0.3, 0, 1) : clamp((core - 0.28) / 0.4, 0, 1); D.gear = clamp((max.rear - 0.2) / 0.3, 0, 1); D.leak = clamp((max.rear - 0.26) / 0.24, 0, 1); /* 車尾壓到油箱（電動車是電池組） */ D.aero = clamp(sum / 3, 0, 1);
  W.forEach(function (w) {
    var m = 0, dir = 0; self.box.forEach(function (p) { if (p.k === 'floor' || p.k === 'roof') return; var dx = p.r0[0] - w.x, dz = p.r0[2] - w.z, q = Math.exp(-(dx * dx + dz * dz) / 0.3) * Math.max(0, p.d - 0.07); if (q > m) { m = q; dir = Math.abs(p.c[2]) > Math.abs(p.c[0]) ? 1 : (p.r0[2] > w.z ? -1 : 1); } });
    w.bend = clamp(m / 0.3, 0, 1); if (w.patch !== undefined) { if (w.bend < w.patch + 0.12) w.bend = Math.min(w.bend, 0.5); else w.patch = undefined; } /* 路邊校正過的懸吊，再被撞才會變差 */ w.toe = w.side * dir * w.bend * 0.11; w.camber = w.bend * 0.16; w.line = clamp((w.bend - 0.35) / 0.5, 0, 0.85); /* 煞車油管受損 */ if (w.bend > 0.62) w.flat = 1;
  });
};

P.place = function (x, z, yaw) {
  var g = {}; this.world.query(x, z, g);
  var f = [Math.sin(yaw), 0, Math.cos(yaw)], n = [g.nx, g.ny, g.nz];
  var d = f[0] * n[0] + f[2] * n[2]; f = norm([f[0] - n[0] * d, -n[1] * d, f[2] - n[2] * d]);
  var l = cross(n, f);
  this.q = matToQuat([l[0], n[0], f[0], l[1], n[1], f[1], l[2], n[2], f[2]]);
  var h = this.s.hcg; this.p = [x + n[0] * h, g.h + n[1] * h, z + n[2] * h];
  this.v = [0, 0, 0]; this.o = [0, 0, 0]; this.rack = 0; this.impact = 0; this.gear = this.nextGear = 1; this.shiftT = 0;
  this.we = this.s.idle * Math.PI / 30;
  this.wheels.forEach(function (w) { w.q = w.qd = w.O = w.k = w.al = 0; }); if (this.s.fly && this.grounded) this.grounded();
  this.updateR();
};
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function matToQuat(m) {
  var t = m[0] + m[4] + m[8], s;
  if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; }
  if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
}
P.updateR = function () {
  var q = this.q, x = q[0], y = q[1], z = q[2], w = q[3];
  this.R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
};
P.toWorld = function (a) { var R = this.R; return [R[0] * a[0] + R[1] * a[1] + R[2] * a[2], R[3] * a[0] + R[4] * a[1] + R[5] * a[2], R[6] * a[0] + R[7] * a[1] + R[8] * a[2]]; };
P.toBody = function (a) { var R = this.R; return [R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]]; };
/* 換上新胎；warm = 保溫毯溫度 */
P.fit = function (t, warm) { this.tyre = t; var a = this.w.air; this.wheels.forEach(function (w) { w.wear = 0; w.bud = 0.1; w.flat = w.bend > 0.62 ? 1 : 0; w.T = warm || a + 28; }); };
function wornGrip(w) { return 1 - 0.13 * w - 0.22 * smooth(0.72, 1, w); }
/* 目前輪胎相對於全新中性胎的抓地倍率（給電腦車手與行車線估算速度） */
P.tyreK = function () { var y = TYRES[this.tyre], m = Math.max(this.wheels[0].wear, this.wheels[1].wear, this.wheels[2].wear, this.wheels[3].wear), wl = this.w; return y.grip * wornGrip(m) * (wl.mu < 1 ? y.slick : 1) * (wl.water && y.water ? 1.08 : 1); };
P.speed = function () { return this.R[2] * this.v[0] + this.R[5] * this.v[1] + this.R[8] * this.v[2]; };
P.rpm = function () { return this.we * 30 / Math.PI; };
P.totalMass = function () { return this.s.cold ? this.s.mass - (1 - (this.sg ? this.sg.e : 0)) * GAS.M : this.s.ev ? this.s.mass : this.s.mass + (this.fuel - 45) * 0.745; };

P.shift = function (dir) {
  if (this.shiftT > 0) return;
  var g = clamp(this.gear + dir, -1, this.s.gears.length);
  if (g === this.gear || (g === -1 && this.speed() > 2) || (this.gear === -1 && g > 0 && this.speed() < -2)) return;
  if (dir < 0 && g > 0 && this.gearSpeed(g) > this.s.red * 1.04) return; // 會超轉就拒絕降檔
  this.nextGear = g; this.shiftT = (this.s.shiftT || this.s.f.sh) * (1 + 3 * this.dmg.gear); this.gear = 0; this.shiftLock = 0.55;
};
P.ratio = function (g) { return g === 0 ? 0 : (g < 0 ? -this.s.rev : this.s.gears[g - 1]) * this.s.final * (this.od && g === this.s.gears.length ? 0.82 : 1); };
P.wheelShare = function (w) { return (w.front ? this.s.split : 1 - this.s.split) / 2; };
P.shaft = function () { var t = 0; for (var i = 0; i < 4; i++) t += this.wheelShare(this.wheels[i]) * this.wheels[i].O; return t; };
P.gearSpeed = function (g) { return Math.abs(this.shaft() * this.ratio(g)) * 30 / Math.PI; };

P.autoShift = function (thr) {
  if (this.shiftT > 0 || this.gear < 1 || this.shiftLock > 0) return;
  var rpm = this.gearSpeed(this.gear), s = this.s;
  var slipping = this.wheels.some(function (w) { return this.wheelShare(w) > 0 && w.k > 0.2; }, this);
  var up = lerp(s.red * 0.42, s.red * 0.965, clamp(thr * 1.15, 0, 1));
  if (this.in.brake > 0.05) up = s.red * 0.965;
  if (rpm > up && this.gear < s.gears.length && !slipping) this.shift(1);
  else if (this.gear > 1) {
    var down = lerp(s.red * 0.2, s.red * 0.56, clamp(Math.max(thr, this.in.brake * 0.9), 0, 1));
    if (rpm < down && this.gearSpeed(this.gear - 1) < s.red * 0.86) this.shift(-1);
  }
};

/* 保險：萬一某一步算出不是數字的值，就回到最後一個正常位置，不讓整場比賽壞掉 */
P.sane = function () {
  var a = this.p, b = this.v, c = this.o, q = this.q, s = a[0] + a[1] + a[2] + b[0] + b[1] + b[2] + c[0] + c[1] + c[2] + q[0] + q[1] + q[2] + q[3] + this.we + this.boost;
  if (isFinite(s)) { if (!((this.sn = (this.sn | 0) + 1) % 400) || !this.ok) this.ok = [a[0], a[1], a[2], q[0], q[1], q[2], q[3]]; return true; }
  if (typeof console !== 'undefined') console.warn('Car state reset', this.s.name, JSON.stringify([a, b, c, q, this.we, this.boost, this.in])); var k = this.ok || [0, 1, 0, 0, 0, 0, 1], w = this.w.air + 28;
  this.p = k.slice(0, 3); this.q = k.slice(3); this.v = [0, 0, 0]; this.o = [0, 0, 0]; this.rack = this.boost = this.kersP = this.draft = 0; this.acc = [0, 0, 0]; this.gear = this.nextGear = 1; this.shiftT = 0; this.we = this.s.idle * Math.PI / 30; if (!isFinite(this.Tw)) this.Tw = 88; if (!isFinite(this.fuel)) this.fuel = this.s.tank / 2;
  for (var i in this.in) if (!isFinite(this.in[i])) this.in[i] = 0; this.wheels.forEach(function (t) { t.q = t.qd = t.O = t.k = t.al = t.rot = 0; if (!isFinite(t.T)) t.T = w; if (!isFinite(t.Tb)) t.Tb = 80; if (!isFinite(t.wear)) t.wear = 0; if (!isFinite(t.bud)) t.bud = 0.1; }); if (this.grounded) this.grounded(); this.updateR(); return false;
};
P.step = function () {
  var s = this.s, f0 = s.f || (s.f = Object.assign({ B: MF_B }, FEEL0)), dt = DT, I = this.in, W = this.wheels, i, w, self = this;
  this.time += dt; this.updateR();
  var R = this.R, U = [R[1], R[4], R[7]], F = [R[2], R[5], R[8]], Lf = [R[0], R[3], R[6]];
  var mass = this.totalMass(), ms = mass - 4 * s.mu, spd = this.speed(), vabs = Math.hypot(this.v[0], this.v[1], this.v[2]);

  // ── 轉向：齒條速度限制 + 阿克曼幾何
  var target = clamp(I.steer, -1, 1) * s.maxSteer;
  this.rack += clamp(target - this.rack, -f0.st * dt, f0.st * dt);
  var td = Math.tan(this.rack), DM = this.dmg, full;
  // 招牌配備的狀態：on 是正在作用、e 是蓄能（0～1）
  var sg = s.sig, SG = this.sg || (this.sg = { on: false, e: s.cold ? 0 : 1 }), latG = Math.abs(this.acc[0]) / G, arbK = 1, dampK = 1, loose = false, rs = 0;
  if (sg === 'suv') { arbK = 1 + 0.9 * smooth(0.25, 0.7, latG); SG.on = arbK > 1.3; }
  else if (sg === 'awd') { dampK = 1 + 0.5 * smooth(0.55, 1.2, Math.hypot(this.acc[0], this.acc[2]) / G); SG.on = dampK > 1.15; }
  else if (sg === 'r9') { rs = this.rack * lerp(-0.14, 0.07, smooth(12, 28, spd)); SG.on = Math.abs(rs) > 0.004; }
  else if (sg === 'truck') { for (i = 0; i < 4; i++) if (W[i].Fz > 0 && W[i].surf >= 2 || this.w.mu < 0.5) loose = true; SG.on = loose; }
  else if (sg === 'retro') { if (this.gear === s.gears.length && this.shiftT <= 0 && spd > 32) { if (I.throttle < 0.55 && I.brake < 0.05) this.od = true; else if (I.throttle > 0.85 || I.brake > 0.05) this.od = false; } else if (this.gear) this.od = false; SG.on = !!this.od; }

  // ── 電子輔助
  var thr = I.throttle, brk = I.brake, drivenSlip = 0;
  for (i = 0; i < 4; i++) if (this.wheelShare(W[i]) > 0) { var tv = W[i].surf >= 2 ? 10 : this.w.mu < 0.5 ? 6 : 0; drivenSlip = Math.max(drivenSlip, W[i].k * (tv ? Math.min(1, Math.max(vabs, Math.abs(W[i].O * W[i].Re) || 0) / tv) : 1)); } // 草地、碎石、雪地低速時看「輪子比車快多少」而不是比例，不然輪子一轉就被砍光動力，車子爬不出來
  this.tcOn = false;
  if (this.assist.tc && thr > 0) {
    var lim = 0.81 * f0.kp * this.w.peak, want0 = clamp(1 - (drivenSlip - lim) / (0.67 * f0.kp * this.w.peak), 0.05, 1); this.tc = this.tc === undefined ? 1 : this.tc;
    this.tc += (want0 - this.tc) * dt / (want0 < this.tc ? 0.02 : 0.08);
    thr *= this.tc; this.tcOn = this.tc < 0.93;
  }
  var yaw = this.o[1], esc = 0, sf = this.ext && this.ext.soft ? 1.7 : this.easy ? 1.5 : 1; /* easy：新手開第一台小車，防打轉已經顧著車尾，不用一轉彎就收油門。 道具賽的玩家：穩定系統晚一點、輕一點介入，換車道不掉速 */ this.escOn = false;
  if (this.air) { thr = 0; brk = 0; this.tcOn = false; }
  if (this.assist.esc && spd > 7 && !this.air && !(this.ext && this.ext.slide)) { // 以線性腳踏車模型的橫擺率當參考，並受抓地力上限限制
    var ref = spd * Math.tan(this.rack) / (s.wb + 0.0028 * spd * spd), cap = 0.95 * s.grip * this.w.mu * G / spd;
    ref = clamp(ref, -cap, cap); esc = yaw - ref;
    if (this.calm) { /* 只有玩家開著「防打轉」時：方向盤一換邊，車身要零點幾秒才跟得上。正在從舊方向轉到新方向的途中不算打滑，超出這個範圍才介入；以前左右修方向會一直被收油門，全油門也卡在時速 46 */
      this.rf = this.rf === undefined ? ref : this.rf + (ref - this.rf) * Math.min(1, dt / (0.1 + 0.004 * spd)); var hi = Math.max(ref, this.rf), lo = Math.min(ref, this.rf); esc = yaw > hi ? yaw - hi : yaw < lo ? yaw - lo : 0;
    }
    var beta = Math.atan2(dot(this.v, Lf), spd);
    if (Math.abs(esc) > (this.stab ? Math.min(f0.es[0], 0.2) : f0.es[0]) * sf || Math.abs(beta) > (this.stab ? Math.min(f0.es[1], 0.24) : f0.es[1]) * sf) { if (sf > 1) esc *= .4; this.escOn = true; thr *= clamp(1 - Math.abs(esc) * 2 * (this.stab ? Math.max(f0.ek, 0.9) : f0.ek), 0.15, 1); } else esc = 0;
  }
  this.absOn = false;

  var Fb = [0, 0, 0], Tb = [0, 0, 0]; // 車身座標合力、合力矩
  function force(fb, r) { Fb[0] += fb[0]; Fb[1] += fb[1]; Fb[2] += fb[2]; var t = cross(r, fb); Tb[0] += t[0]; Tb[1] += t[1]; Tb[2] += t[2]; }

  // ── 四輪：垂直動態與輪胎力
  for (i = 0; i < 4; i++) {
    w = W[i];
    w.steer = (w.front ? Math.atan(s.wb * td / (s.wb - w.x * td)) : rs) + w.toe;
    var hub = [w.x, w.y + w.q, w.z], hw = this.toWorld(hub), P0 = [this.p[0] + hw[0], this.p[1] + hw[1], this.p[2] + hw[2]];
    var g = w.g; this.world.query(P0[0], P0[2], g, i);
    var n = w.n; n[0] = g.nx; n[1] = g.ny; n[2] = g.nz;
    var pen = s.R0 - (P0[1] - g.h) * g.ny; if (pen > .8 && this.world.gaps && this.world.gaps.length) pen = 0; /* 掉進斷軌、跑到路面底下：路面不再撐住車 */ var rl = s.R0 - Math.max(pen, 0), kt = w.flat ? 95000 : this.kt;
    var cp = [P0[0] - n[0] * rl, P0[1] - n[1] * rl, P0[2] - n[2] * rl]; w.cp = cp;
    var rc = this.toBody([cp[0] - this.p[0], cp[1] - this.p[1], cp[2] - this.p[2]]);
    var vc = this.toWorld(cross(this.o, rc));
    vc[0] += this.v[0] + U[0] * w.qd; vc[1] += this.v[1] + U[1] * w.qd; vc[2] += this.v[2] + U[2] * w.qd;
    var Fz = pen > 0 ? Math.max(0, kt * pen - this.ct * dot(vc, n)) : 0; w.Fz = Fz; w.pen = pen;
    // 輪胎接地座標
    var sn = Math.sin(w.steer), cs = Math.cos(w.steer), wf = [F[0] * cs + Lf[0] * sn, F[1] * cs + Lf[1] * sn, F[2] * cs + Lf[2] * sn];
    var d = dot(wf, n), fd = norm([wf[0] - n[0] * d, wf[1] - n[1] * d, wf[2] - n[2] * d]), ld = cross(n, fd); w.fd = fd; w.ld = ld;
    var Vx = dot(vc, fd), Vy = dot(vc, ld), Re = s.R0 - Math.max(pen, 0) / 3, Vsx = Vx - w.O * Re; w.Re = Re; w.surf = g.surf;
    var Fx = 0, Fy = 0;
    if (Fz > 0) {
      var wet = this.w, V = Math.hypot(Math.max(Math.abs(Vx), Math.abs(w.O * Re)), Vy);
      // 抓地係數：路面 × 天氣 × 載重敏感度 × 胎溫 × 水滑
      var tg = clamp(1 - 0.00004 * (w.T - f0.ot) * (w.T - f0.ot), 0.8, 1), road = g.surf < 2;
      if (wet.mu < 0.5) tg = 1;
      var ty = TYRES[this.tyre], mu = s.grip * f0.gr[w.ax] * ty.grip * wornGrip(w.wear) * (wet.mu < 1 ? ty.slick : 1) * (road ? 1 : s.dirt || 1) * g.mu * (road ? wet.mu : clamp(wet.mu * 1.15, 0.46, 1)) * tg * clamp(1 - f0.ls * (Fz / 3800 - 1), 0.72, 1.12);
      if (wet.water > 0 && road) mu *= 1 - 0.62 * (1 - ty.water) * smooth(24, 50, Math.abs(Vx)); // NASA 水滑公式臨界約 94 km/h（26 m/s）
      if (mu < 0.7 && vabs < 12) { var hs = Math.hypot(n[0], n[2]); if (hs > 0.1) mu += (0.7 - mu) * smooth(0.1, 0.22, hs) * (1 - smooth(6, 12, vabs)); } // 陡坡（傾斜彎、草坡）撒了防滑砂：停下來的車爬得回去，時速 43 以上不受影響
      if (w.flat) mu *= 0.58; if (this.ext) mu *= this.ext.k; w.mu = mu;
      // 鬆弛長度：胎體像彈簧，滑移要滾過一段距離才建立
      var ex = Math.exp(-V * dt / f0.rx[0]), ey = Math.exp(-V * dt / f0.rx[1]);
      if (V > 1e-6) { var sx = -Vsx / V, sy = -Vy / V; w.k = sx + (w.k - sx) * ex; w.al = sy + (w.al - sy) * ey; }
      var peak = wet.peak * (g.surf >= 2 ? 1.8 : 1), kp = f0.kp * peak, ap = f0.ap[w.ax] * peak;
      var kx = w.k / kp, ky = w.al / ap, rho = Math.hypot(kx, ky), rm = 1 + V * 2.5;
      if (rho > rm) { w.k *= rm / rho; w.al *= rm / rho; kx *= rm / rho; ky *= rm / rho; rho = rm; }
      w.rho = rho;
      var D = mu * Fz;
      if (rho > 1e-9) { // 合成滑移；完全滑動時摩擦力方向回到真正的滑動方向
        var m = Math.hypot(w.k, w.al), b = smooth(1, 4, rho), dx = lerp(kx / rho, w.k / m, b), dy = lerp(ky / rho, w.al / m, b), dl = Math.hypot(dx, dy) || 1, mag = D * magic(rho, f0.C, f0.B);
        Fx = mag * dx / dl; Fy = mag * dy / dl;
      }
      var camber = dot(Lf, n) + w.side * (w.camber + (s.cbr || 0)); Fy += -camber * Fz * 0.35; // 外傾推力
      var lowc = 5000 * (1 - Math.min(V / 2.5, 1)); Fx -= lowc * Vsx; Fy -= lowc * Vy;
      var ft = Math.hypot(Fx, Fy); if (ft > D) { Fx *= D / ft; Fy *= D / ft; }
      // 胎溫：滑動摩擦功 + 滾動遲滯生熱，對空氣與路面散熱
      var big = s.mass / 1400, slipP = Math.abs(Fx * Vsx) + Math.abs(Fy * Vy); w.slip = Math.hypot(Vsx, Vy);
      if (this.use.wear) { var dr = Math.min(slipP, 60000) * WEAR / big * (s.rub || 1) * ty.wear * (wet.mu < 0.5 ? 0.12 : wet.water ? (ty.water ? 0.6 : 0.8) : ty.water ? 2.2 : 1) * (1 + 1.5 * smooth(105, 140, w.T)) * dt, dw = dr * this.use.wear; if (this.use.cap) { /* 縮時多算的胎耗有上限（pit.js 的 use）：短暫的滑動照算，長時間下來一組胎至少撐得過一圈 */ w.bud = Math.min(0.1, (w.bud === undefined ? 0.1 : w.bud) + this.use.cap * Math.sqrt(ty.wear) * vabs * dt); dw = Math.min(dw, dr + w.bud); w.bud -= dw - dr; } w.wear += dw; if (w.wear >= 1) { w.wear = 1; if (!w.flat && abs1(this.time + i * 0.37) < 4e-5) w.flat = 1; } }
      w.T += (slipP * 0.5 + 0.004 * Fz * Math.abs(Vx) - (8 + 0.8 * vabs) * (w.T - wet.air) - 12 * (w.T - wet.road) - (wet.water ? 25 * (w.T - wet.air) : 0)) / (5600 * big) * dt;
      w.trail = f0.trail * clamp(1 - rho, -0.15, 1);
    } else { w.k = w.al = w.rho = w.slip = 0; w.trail = 0; w.T += -(8 + 0.8 * vabs) * (w.T - this.w.air) / 5600 * dt; }
    w.Fx = Fx; w.Fy = Fy; w.rc = rc; w.crr = g.crr * (g.surf >= 2 ? lerp(0.4, 1, smooth(3, 13, vabs)) * (g.surf === 3 && this.w.mu < 0.5 ? 0.45 : 1) : 1) /* 高速衝進去阻力照舊，慢慢開出來時只是輾過表面，沒有那麼重 */ + (w.flat ? 0.09 : 0) + w.bend * 0.03;
  }

  // ── 引擎
  var rpm = this.rpm(), idle = s.idle, fr = (s.ev ? 3 + 0.0006 * rpm : 16 + 0.0085 * rpm) * f0.eb * (s.ev && rpm < 700 ? rpm / 700 : 1), rgP = 0;
  if (this.shiftT > 0) {
    this.shiftT -= dt; thr = 0;
    var want = this.nextGear > 0 ? this.gearSpeed(this.nextGear) : 0; if (want > rpm + 60) thr = 0.75; // 降檔補油
    if (this.shiftT <= 0) this.gear = this.nextGear;
  }
  this.shiftLock -= dt;
  if (this.assist.auto) this.autoShift(I.throttle);
  if (rpm > s.red || (this.launch && rpm > s.red * 0.68)) this.cut = 0.05; /* 蓄力時離合器分離，斷油維持在起步轉速 */ this.cut -= dt;
  var fire = this.fuel > 0 && !this.off;
  thr = Math.max(thr, clamp((idle + 60 - rpm) / 350, 0, 0.5)); if (this.cut > 0 || !fire) thr = 0;
  this.boost += (clamp(thr * smooth(1200, 3000, rpm), 0, 1) - this.boost) * dt / f0.lag;
  if (sg === 'rally') { SG.on = I.throttle < 0.3 && rpm > 3600 && spd > 8 && fire; if (SG.on) this.boost = Math.max(this.boost, 0.6); }
  full = table(s.torque, rpm) * (1 - s.turbo + s.turbo * this.boost) * (1 - 0.6 * DM.engine) * (1 - 0.6 * smooth(118, 140, this.Tw));
  var eatK = 1;
  if (sg === 'fr') { var ra = smooth(20, 72, spd); full *= 1 + 0.05 * ra; SG.on = ra > 0.15; }
  else if (sg === 'ff') { if (I.throttle > 0.9 && this.boost > 0.6 && spd > 6 && (SG.on || SG.e > 0.3)) { SG.on = true; SG.e = Math.max(0, SG.e - dt / 8); if (!SG.e) SG.on = false; } else { SG.on = false; SG.e = Math.min(1, SG.e + dt / 14); } if (SG.on) full *= 1.1; }
  else if (sg === 't86') { var cm = smooth(5400, 5900, rpm); full *= 1 + 0.07 * cm; SG.on = cm > 0.5; }
  else if (sg === 'muscle') { SG.on = I.throttle < 0.35 && spd > 8; if (SG.on) eatK = 0.65; }
  var Te = thr * (full + fr) - fr;
  if (sg === 'f2') { // 小電池：煞車約 5 秒充滿，全油門時馬達補 45 kW，約 7 秒用完
    if (I.brake > 0.1 && spd > 10) SG.e = Math.min(1, SG.e + dt / 5 * Math.min(1, I.brake * 1.5)); SG.on = fire && I.throttle > 0.9 && spd > 18 && this.gear > 0 && this.cut <= 0 && !this.tcOn && SG.e > (SG.on ? 0 : 0.12);
    if (SG.on) { Te += 45000 / Math.max(this.we, 200); SG.e = Math.max(0, SG.e - dt / 7); }
  }
  /* 電動車放開油門就回充：馬達反過來當發電機。輪上煞車力最多約 0.28 G、功率最多 140 kW，
     快滿電、低速或輪胎開始打滑時會自動減弱（所以不會像以前那樣把輪子鎖死） */
  if (s.ev && this.gear && this.shiftT <= 0 && !this.off && !this.air) {
    var lift = clamp(1 - I.throttle / 0.12, 0, 1), kn = 0; if (lift) { for (i = 0; i < 4; i++) kn = Math.max(kn, Math.abs(W[i].k));
      var rgT = Math.min(0.28 * mass * G * s.R0 / Math.abs(this.ratio(this.gear)), 140000 / Math.max(this.we, 50)) * lift * smooth(1.5, 6, Math.abs(spd)) * clamp(1 - (kn - 0.03) / 0.05, 0, 1) * Math.min(1, this.w.mu * 1.3) * (1 - 0.8 * smooth(0.985, 1, this.fuel / s.tank)); Te -= rgT; rgP = rgT * this.we; }
  } if (rpm < idle * 0.6 && fire) Te = Math.max(Te, 45);
  // 起跑蓄能：電容把存下的能量經馬達送到曲軸，功率上限 110 kW，用完為止
  this.kersP = 0; if (this.kers > 0 && this.gear > 0 && I.throttle > 0.5 && rpm > 1200 && !this.tcOn) { var kp = Math.min(110000, this.kers / dt); this.kers -= kp * dt; Te += kp / Math.max(this.we, 150); this.kersP = kp; }
  this.we = Math.max(0, this.we + Te / s.Ie * dt); this.thr = thr; this.Te = Te;
  // 冷卻：水箱破了散熱變差，水溫過高時引擎會自動降載
  var heat = (s.ev ? 0.15 : 0.4) * thr * (full + fr) * this.we + 4000, UA = (190 + 42 * Math.abs(spd)) * (1 - 0.93 * DM.cooling);
  this.Tw = Math.max(this.Tw + (heat - UA * (this.Tw - this.w.air)) / 65000 * dt, 88);
  if (DM.leak > 0 && this.use.fuel) this.fuel = Math.max(0, this.fuel - DM.leak * 0.09 * dt); // 漏油，每秒最多 0.09 公升
  if (thr > 0 && this.use.fuel) this.fuel = Math.max(0, this.fuel - this.use.fuel * (s.eat || 1) * eatK * thr * (full + fr) * this.we / (0.33 * 43e6) * dt / 0.745);

  // ── 傳動：離合器 / 差速器用衝量求解，扣住就一起轉，超過容量就打滑
  var O0 = [W[0].O, W[1].O, W[2].O, W[3].O], Gr = this.ratio(this.gear), inv = 1 / s.Ie, sh, imp;
  for (i = 0; i < 4; i++) { w = W[i]; w.O -= w.Fx * w.Re / s.Iw * dt; sh = this.wheelShare(w); inv += Gr * Gr * sh * sh / s.Iw; }
  this.clutchT = 0;
  if (Gr) {
    var wg = Gr * this.shaft(), grab = this.launch || sg === 'drift' && I.hand > 0.3 ? 0 : wg > (idle + 250) * Math.PI / 30 ? 1 : smooth(idle + 60, idle + 1500 + 1100 * I.throttle, rpm);
    imp = clamp((this.we - wg) / inv, -s.clutch * grab * dt, s.clutch * grab * dt);
    this.we = Math.max(0, this.we - imp / s.Ie); this.clutchT = imp / dt; this.lock = grab;
    var eff = imp * Gr * this.speed() >= 0 ? s.eff : 1;
    for (i = 0; i < 4; i++) W[i].O += imp * Gr * this.wheelShare(W[i]) * eff / s.Iw;
  }
  for (i = 0; i < 4; i += 2) if (this.wheelShare(W[i]) > 0) { // 限滑差速器
    var capT = (loose ? 1800 : 0) + s.lsd[0] + s.lsd[1] * Math.abs(this.clutchT * Gr * this.wheelShare(W[i]) * 2);
    imp = clamp((W[i + 1].O - W[i].O) * s.Iw / 2, -capT * dt, capT * dt); W[i].O += imp / s.Iw; W[i + 1].O -= imp / s.Iw;
  }
  if (s.center) { // 中央多片離合
    imp = clamp((W[2].O + W[3].O - W[0].O - W[1].O) / 2 * s.Iw, -(s.center + (loose ? 2200 : 0)) * dt, (s.center + (loose ? 2200 : 0)) * dt);
    for (i = 0; i < 4; i++) W[i].O += (i < 2 ? 1 : -1) * imp / 2 / s.Iw;
  }

  if (sg === 'drift') SG.on = I.hand > 0.3; if (sg === 'kei') SG.on = I.brake < 0.05 && spd > 7 && spd < 45 && Math.abs(this.rack) > 0.035 && latG > 0.25;

  // ── 煞車：摩擦力矩只能減速、不能反推；含熱衰退、ABS、ESC
  for (i = 0; i < 4; i++) {
    w = W[i]; var fwd = Math.abs(spd) > 2.2, rel = w.k * (spd >= 0 ? 1 : -1);
    if (this.assist.abs && fwd && brk > 0.02) {
      var es = -rel / (0.905 * f0.kp * this.w.peak) - 1; w.abs = clamp(w.abs - (es > 0 ? 40 * Math.min(es, 1) : 9 * Math.max(es, -1)) * dt, 0.03, 1); // 把滑移率鎖在峰值附近
      if (w.abs < 0.9) this.absOn = true;
    } else w.abs = 1;
    w.fade = 1 - 0.45 * smooth(520, 850, w.Tb);
    var tq = brk * s.brake[w.ax] * w.abs * w.fade * (1 - w.line);
    if (!w.front && I.hand) tq = Math.max(tq, I.hand * f0.hb);
    if (esc) { // 過度轉向煞外前輪；轉向不足煞內後輪
      var outer = w.side === (yaw > 0 ? -1 : 1), over = Math.abs(yaw) > Math.abs(yaw - esc) + 0.08;
      if (over ? (w.front && outer) : (!w.front && !outer)) if (rel > -0.13 * this.w.peak) tq += Math.min(Math.abs(esc) * 2600, 1300) * (this.stab ? Math.max(f0.ek, 0.9) : f0.ek) * Math.min(1, s.mass / 1200);
    }
    if (sg === 'kei' && SG.on && w.front && w.side === (this.rack > 0 ? 1 : -1)) tq += 220 * smooth(0.03, 0.14, Math.abs(this.rack));
    w.tq = tq; var bO = w.O, resist = tq + w.crr * w.Fz * w.Re + 1.5;
    w.O += clamp(-w.O, -resist * dt / s.Iw, resist * dt / s.Iw);
    var pw = tq * Math.abs(bO + w.O) / 2; if (Math.abs(w.O) < 1e-6 && Math.abs(bO) < 1) pw = 0;
    w.Tb += (pw - (9 + 1.6 * vabs) * (s.bq || 1) * (w.Tb - this.w.air) - 2.2e-9 * (Math.pow(w.Tb + 273, 4) - 7e9)) / ((w.front ? 5200 : 4000) * Math.sqrt(s.bq || 1)) * dt;
    if (this.air) w.O += (spd / s.R0 - w.O) * Math.min(1, dt * 4); /* 落地前先把輪子轉到對應車速 */ w.rot += (this.fold > 0.05 ? lerp(w.O, 95, this.fold) : w.O) * dt;
  }

  // 電動車動能回收：放油門的馬達功率加上煞車功率的一部分（合計上限 250 kW），扣掉損耗充回電池
  if (s.ev) { var rg = rgP; if (brk > 0.02 && spd > 4) { var rb = 0; for (i = 0; i < 4; i++) rb += W[i].tq * Math.abs(W[i].O); rg += Math.min(rb, 200000); } this.regen = Math.min(rg, 250000); SG.on = this.regen > 4000; if (this.use.fuel && this.regen) this.fuel = Math.min(s.tank, this.fuel + this.use.fuel * s.eat * this.regen * 0.62 / (0.33 * 43e6) * dt / 0.745); }

  // ── 把輪胎力、懸吊力傳到車身
  for (i = 0; i < 4; i++) {
    w = W[i]; var o = W[i ^ 1], f = w.fd, l = w.ld, nn = w.n;
    var tb = this.toBody([f[0] * w.Fx + l[0] * w.Fy + nn[0] * w.Fz, f[1] * w.Fx + l[1] * w.Fy + nn[1] * w.Fz, f[2] * w.Fx + l[2] * w.Fy + nn[2] * w.Fz]);
    var spring = Math.max(0, w.F0 + s.k[w.ax] * w.q), stop = 0;
    if (w.q > 0.07) stop = (w.q - 0.07) * 260000; if (w.q < -0.085) stop = (w.q + 0.085) * 160000;
    var damp = (w.qd > 0 ? s.cb[w.ax] : s.cr[w.ax]) * w.qd * dampK * (1 - 0.6 * w.bend); damp = clamp(damp, -5500, 5500); // 高速洩壓
    var Fs = spring + stop + damp + s.arb[w.ax] * arbK * (w.q - o.q); w.Fs = Fs;
    var J = -tb[0] * w.side * s.rc[w.ax] / s.track[w.ax]; // 側傾中心：連桿傳遞的頂升力
    w.up = tb[1] - Fs - J; // 非簧載質量的淨力
    force([tb[0], J, tb[2]], w.rc);
    force([0, Fs, 0], [w.x, w.y, w.z]);
    // 輪胎縱向力其實作用在輪軸，車身承受的是驅動/煞車反作用力矩
    var Tq = (w.O - O0[i]) / dt * s.Iw + w.Fx * w.Re, cor = w.Fx * w.Re - Tq;
    Tb[0] += cor * Math.cos(w.steer); Tb[2] -= cor * Math.sin(w.steer);
    Tb[1] -= w.Fy * w.trail; // 回正力矩
  }
  this.align = W[0].Fy * (W[0].trail + 0.018) + W[1].Fy * (W[1].trail + 0.018);

  // ── 空氣力學：阻力、側風面、前後下壓力
  var vb = this.toBody(this.v), qd = 0.5 * RHO_AIR * vabs, qz = 0.5 * RHO_AIR * vb[2] * vb[2];
  // 尾流：跟在前車後方時空氣較稀薄，阻力變小，但前輪下壓力也跟著變少
  var dr = this.draft || 0, cda = s.CdA * (1 + DM.aero * 0.55) * (1 - 0.38 * dr), lift = 1 - 0.75 * DM.aero, la = lift;
  // 可動尾翼：全油門直線收平減阻，煞車時立起來當空氣煞車
  if (f0.aa) { var aw0 = I.brake > 0.1 && spd > 25 ? 1 : spd > 45 && I.throttle > 0.8 && Math.abs(this.rack) < 0.03 ? -1 : 0; this.wingA = (this.wingA || 0) + clamp(aw0 - (this.wingA || 0), -4 * dt, 4 * dt); cda *= 1 + (this.wingA > 0 ? 0.6 : 0.16) * this.wingA; la *= 1 + (this.wingA > 0 ? 0.9 : 0.45) * this.wingA; SG.on = this.wingA > 0.3; }
  if (sg === 'proto') { var fl0 = spd > 38 && I.throttle > 0.85 && I.brake < 0.02 && Math.abs(this.rack) < 0.025 ? -1 : 0; this.wingA = (this.wingA || 0) + clamp(fl0 - (this.wingA || 0), -5 * dt, 8 * dt); cda *= 1 + 0.14 * this.wingA; la *= 1 + 0.35 * this.wingA; SG.on = this.wingA < -0.3; }
  if (sg === 'v12') { var sf = clamp(this.rack / 0.09, -1, 1) * smooth(18, 35, spd); Tb[1] += sf * qz * 0.3; cda *= 1 + 0.03 * Math.abs(sf); this.wingA = sf; SG.on = Math.abs(sf) > 0.25; }
  var ge = sg === 'wasp' ? 1 + 0.18 * smooth(-0.01, 0.025, (W[0].q + W[1].q + W[2].q + W[3].q) / 4) : 1; la *= ge;
  force([-qd * vb[0] * 1.9, 0, -qd * vb[2] * cda], [0, 0.05, -0.12]);
  force([0, -qz * s.ClA[0] * lift * ge * (1 - 0.3 * dr), 0], [0, 0, this.a]); force([0, -qz * s.ClA[1] * la, 0], [0, 0, -this.b]);
  if (s.fly) this.flight(force, Tb, F, Lf, U, spd, mass);
  Tb[0] += -2 * s.mu * (this.a - this.b) * G * U[1]; // 簧上質心與全車質心的偏移

  // 防打轉（輔助，設定裡可以關）：車尾滑超過約 7 度就把車頭扶回行進方向，滑多少扶多少；小角度的甩尾不管
  /* 防打轉（一）：車身轉動跟著方向盤走，多轉的部分先輕輕拉回來。沒有這一段，後驅車低速全油門時一修方向就會左右甩不停，卡在時速 50 公里。
     參考值是腳踏車模型的穩態橫擺率，不超過抓地力；輪子離地、拉手煞車、甩尾中、踩到冰的時候不管，想甩尾還是甩得出來。道具賽的玩家（ext.soft）一直有 */
  var EX0 = this.ext;
  if ((this.guard || EX0 && EX0.soft && !EX0.slide && EX0.k >= 1) && !this.air && spd > 4 && I.hand < 0.5) {
    var gr = spd * Math.tan(this.rack) / (s.wb + 0.0028 * spd * spd), gc = 0.9 * s.grip * this.w.mu * G / spd, gn = 0; gr = clamp(gr, -gc, gc); for (i = 0; i < 4; i++) if (W[i].Fz > 60) gn += 0.25;
    this.gr = (this.gr || 0) + (gr - (this.gr || 0)) * Math.min(1, dt / 0.1); Tb[1] += s.I[1] * clamp((this.gr - yaw) * 5, -4, 4) * smooth(4, 8, spd) * gn;
  } else this.gr = yaw;
  /* （二）車身已經橫了超過 7 度：用力拉回來 */
  if (this.guard && !this.air && spd > 6) { var gb = Math.atan2(dot(this.v, Lf), spd), gx = Math.abs(gb) - .12; if (gx > 0) Tb[1] += s.I[1] * clamp(Math.sign(gb) * gx * 34 - (yaw * gb < 0 ? yaw * 5 * Math.min(1, gx * 8) : 0), -9, 9); }
  // 道具賽的額外推力與力矩（公尺/秒²、弧度/秒²），見 items.js
  var EX = this.ext; if (EX) { Fb[2] += EX.f * mass; Fb[0] += EX.l * mass; Tb[0] += EX.p * s.I[0]; Tb[1] += EX.y * s.I[1]; Tb[2] += EX.r * s.I[2]; }

  // ── 剛體運動方程（含車輪陀螺效應）
  var In = s.I, om = this.o, Hw = 0; for (i = 0; i < 4; i++) Hw += s.Iw * W[i].O;
  var gy = cross(om, [In[0] * om[0] + Hw, In[1] * om[1], In[2] * om[2]]);
  var al = [(Tb[0] - gy[0]) / In[0], (Tb[1] - gy[1]) / In[1], (Tb[2] - gy[2]) / In[2]];
  var ab = [Fb[0] / mass, Fb[1] / ms, Fb[2] / mass], aw = this.toWorld(ab);
  var k = 1 - Math.exp(-dt * 12); // G 力表平滑
  this.acc[0] += (ab[0] - this.acc[0]) * k; this.acc[1] += (ab[1] - this.acc[1]) * k; this.acc[2] += (ab[2] - this.acc[2]) * k;
  for (i = 0; i < 4; i++) { // 車輪相對車身的上下運動
    w = W[i]; var r = [w.x, w.y + w.q, w.z], ap2 = ab[1] + cross(al, r)[1] + cross(om, cross(om, r))[1];
    w.qd += (w.up / s.mu - ap2) * dt; w.q += w.qd * dt;
  }
  this.v[0] += aw[0] * dt; this.v[1] += (aw[1] - G) * dt; this.v[2] += aw[2] * dt;
  om[0] += al[0] * dt; om[1] += al[1] * dt; om[2] += al[2] * dt;
  this.collide();
  for (i = 0; i < 3; i++) this.p[i] += this.v[i] * dt;
  var q = this.q, hx = om[0] * dt / 2, hy = om[1] * dt / 2, hz = om[2] * dt / 2, x = q[0], y = q[1], z = q[2], qw = q[3];
  q[0] += qw * hx + y * hz - z * hy; q[1] += qw * hy + z * hx - x * hz; q[2] += qw * hz + x * hy - y * hx; q[3] += -x * hx - y * hy - z * hz;
  var ql = Math.hypot(q[0], q[1], q[2], q[3]); q[0] /= ql; q[1] /= ql; q[2] /= ql; q[3] /= ql;
};

/* 車體碰撞：衝量法 + 塑性潰縮。板金扛得住就反彈，扛不住就凹進去並吸收動能 */
P.velAt = function (rb) { var v = this.toWorld(cross(this.o, rb)); v[0] += this.v[0]; v[1] += this.v[1]; v[2] += this.v[2]; return v; };
P.invMass = function (rb, d) { var c = cross(rb, this.toBody(d)), I = this.s.I; return 1 / this.totalMass() + c[0] * c[0] / I[0] + c[1] * c[1] / I[1] + c[2] * c[2] / I[2]; };
P.push = function (rb, d, j) { var m = this.totalMass(), I = this.s.I, c = cross(rb, this.toBody(d)); for (var a = 0; a < 3; a++) { this.v[a] += d[a] * j / m; this.o[a] += c[a] * j / I[a]; } };
P.dent = function (p, n, dc) { // 沿世界方向 n 把點推進 dc 公尺
  var K = CRUSH[p.k], b = this.toBody(n), d = Math.min(dc, K[2] - p.d); if (d <= 0) return; for (var a = 0; a < 3; a++) { p.c[a] += b[a] * d; p.r[a] += b[a] * d; }
  p.d = Math.hypot(p.c[0], p.c[1], p.c[2]); this.stale = true;
  // 板金相連：鄰近的點會被一起扯進去
  for (var i = 0; i < this.box.length; i++) { var q = this.box[i]; if (q === p || q.k === 'floor') continue; var dx = q.r0[0] - p.r0[0], dy = q.r0[1] - p.r0[1], dz = q.r0[2] - p.r0[2], w = Math.exp(-(dx * dx + dy * dy + dz * dz) / 0.16) * 0.55; if (w < 0.03 || q.d >= p.d * 0.8) continue; for (a = 0; a < 3; a++) { q.c[a] += b[a] * d * w; q.r[a] += b[a] * d * w; } q.d = Math.hypot(q.c[0], q.c[1], q.c[2]); }
};
P.note = function (p, x, n, vn, vt) { if (this.time - p.t > 0.12 && vn < -0.7) { if (-vn >= this.impact) this.hitP = p; this.impact = Math.max(this.impact, -vn); this.hits.push({ x: x, n: n, v: -vn, vt: vt, p: p }); } else if (vt > 4 && this.hits.length < 3 && Math.random() < 0.05) this.hits.push({ x: x, n: n, v: 0, vt: vt, p: p }); if (this.hits.length > 24) this.hits.shift(); p.t = this.time; };
P.collide = function () {
  var g = this.cg || (this.cg = {}), wall = {}, i, p, up = this.R[4], near = false, W = this.world, r, x, y, z;
  if (W.locate) { W.locate(this.p[0], this.p[2], g); near = W.near ? W.near(g) : Math.abs(g.d) + 2.6 > W.wallD; }
  if (W.sky && this.air) for (i = 0; i < W.sky.length; i++) { var B = W.sky[i], bx = this.p[0] - B.x, by = this.p[1] - B.y, bz = this.p[2] - B.z; if (bx * bx + by * by + bz * bz > 26 + B.r * B.r) continue; for (var q = 0; q < this.box.length; q++) { p = this.box[q]; r = this.toWorld(p.r); x = this.p[0] + r[0] - B.x; y = this.p[1] + r[1] - B.y; z = this.p[2] + r[2] - B.z; var bl = Math.hypot(x, y, z); if (bl < B.r && bl > .01) { this.skyHit(p, [x + B.x, y + B.y, z + B.z], [x / bl, y / bl, z / bl], B.r - bl, .55); if (!(B.hit > 0)) this.airHit = 1; B.hit = 1; } } }
  for (i = 0; i < this.box.length; i++) {
    p = this.box[i]; var ground = p.k === 'floor' || up < 0.93; if (!near && !ground) continue;
    r = this.toWorld(p.r); x = this.p[0] + r[0]; y = this.p[1] + r[1]; z = this.p[2] + r[2]; var pt = [x, y, z];
    if (ground) { W.query(x, z, g, 4 + i); if (g.h > y && !(g.h - y > .8 && W.gaps && W.gaps.length)) this.hit(p, pt, [g.nx, g.ny, g.nz], g.h - y, 0.1, 0.5 * this.w.mu + 0.1); } else W.locate(x, z, g);
    if (near && W.wall(g, wall, y)) this.air ? this.skyHit(p, pt, [wall.x, 0, wall.z], wall.pen, .5) : this.hit(p, pt, [wall.x, 0, wall.z], wall.pen, 0.15, 0.32);
  }
  if (this.stale && (this.assessT = (this.assessT || 0) + 1) > 20) { this.assessT = 0; this.stale = false; this.assess(); }
};
/* 空中的能量圍欄和浮標：會彈開、會打轉、會凹，但一秒最多只算一次損傷，也不會一撞就翻過去 */
P.skyHit = function (p, x, n, pen, e) {
  var q = this.time - (this.skyT || -9), m = this.dmgMode, r0 = p.r; if (q > 1.2) this.skyT = this.time; else if (q > .02) this.dmgMode = 'off'; p.r = [r0[0] * .16, r0[1] * .1, r0[2] * .22]; /* 能量圍欄是一整面軟的推力，不是一個點，所以力臂短、不會把車掀翻 */ this.hit(p, x, n, pen, e, .06); p.r = r0; this.dmgMode = m;
};
/* 與固定物或另一個物體 other 碰撞。other 需有 velAt/invMass/push */
P.hit = function (p, x, n, pen, e, mu, other, orb, op) {
  var vp = this.velAt(p.r), ov = other ? other.velAt(orb) : [0, 0, 0], neg = [-n[0], -n[1], -n[2]]; vp[0] -= ov[0]; vp[1] -= ov[1]; vp[2] -= ov[2];
  var vn = dot(vp, n), bias = Math.min(Math.max(pen - 0.005, 0) * 6, 1.2); if (vn >= bias) return;
  var t = [vp[0] - n[0] * vn, vp[1] - n[1] * vn, vp[2] - n[2] * vn], tl = Math.hypot(t[0], t[1], t[2]), im = this.invMass(p.r, n) + (other ? other.invMass(orb, n) : 0);
  this.note(p, x, n, vn, tl);
  var K = CRUSH[p.k], cap = this.dmgMode === 'off' || p.d >= K[2] - 1e-3 ? Infinity : (K[0] + K[1] * p.d) * (this.s.cage || 1) * DT, j = -vn / im;
  if (op && this.dmgMode !== 'off' && op.d < CRUSH[op.k][2] - 1e-3) cap = Math.min(cap, (CRUSH[op.k][0] + CRUSH[op.k][1] * op.d) * DT);
  if (j > cap) { j = cap; var dc = (-vn - j * im) * DT; if (op) { this.dent(p, n, dc / 2); other.dent(op, neg, dc / 2); } else this.dent(p, n, dc); }
  else j = Math.max(0, (vn < -0.6 ? -(1 + e) * vn : bias - vn) / im);
  this.push(p.r, n, j); if (other) other.push(orb, neg, j);
  if (tl > 1e-4) { t = [t[0] / tl, t[1] / tl, t[2] / tl]; var jt = Math.min(mu * j, tl / (this.invMass(p.r, t) + (other ? other.invMass(orb, t) : 0))); this.push(p.r, t, -jt); if (other) other.push(orb, t, jt); }
};
/* 兩車互撞 */
function carVsCar(A, B) {
  var dx = A.p[0] - B.p[0], dy = A.p[1] - B.p[1], dz = A.p[2] - B.p[2]; var rr = (A.len || 2.4) + (B.len || 2.4); if (dx * dx + dy * dy + dz * dz > rr * rr) return;
  for (var s = 0; s < 2; s++) { var a = s ? B : A, b = s ? A : B, S = b.spec || b.s, h = S.hcg;
    for (var i = 0; i < a.box.length; i++) {
      var p = a.box[i], fl = p.k === 'floor'; if (fl && a.p[1] < b.p[1] + 0.35) continue; var r = a.toWorld(p.r), x = [a.p[0] + r[0], a.p[1] + r[1], a.p[2] + r[2]], l = b.toBody([x[0] - b.p[0], x[1] - b.p[1], x[2] - b.p[2]]);
      if (fl) { // 從空中落在別台車上：車底壓住對方的車頂或引擎蓋，往上頂住再滑下來，不會沉進車身裡
        var bz = S.body, tp = (b.tall || (l[2] > -1.45 && l[2] < 0.55 ? 1.03 + (bz.roof || 0) : 0.8)) - h; if (l[1] > tp || l[1] < 0.4 - h || Math.abs(l[0]) > (b.wide || 1.01) || l[2] > b.a + 0.85 + bz.nose || l[2] < -b.b - 0.55 - bz.tail) continue;
        var nu = b.toWorld([0, 1, 0]); if (nu[1] > 0.6) a.hit(p, x, nu, Math.min(tp - l[1], 0.25), 0.05, 0.25, b, l); continue;
      }
      if (l[1] < 0.05 - h || l[1] > (b.tall || 1.02) - h) continue; var bb = S.body, zf = b.a + 0.85 + bb.nose, zr = -b.b - 0.55 - bb.tail, best = null, bd = 1e9;
      // 以對方已經凹陷的外形判斷是否接觸
      for (var k = 0; k < b.box.length; k++) { var q = b.box[k]; if (q.k === 'floor' || q.k === 'roof') continue; var ex = q.r[0] - l[0], ez = q.r[2] - l[2], d = ex * ex + ez * ez + 0.2 * (q.r[1] - l[1]) * (q.r[1] - l[1]); if (d < bd) { bd = d; best = q; } }
      var c = best.c, sx = (b.wide || 1.01) - Math.abs(l[0]) - (best.k === 'side' ? Math.abs(c[0]) : 0), sf = zf - l[2] - (best.k === 'front' ? Math.abs(c[2]) : 0), sr = l[2] - zr - (best.k === 'rear' ? Math.abs(c[2]) : 0); if (sx < 0 || sf < 0 || sr < 0) continue;
      var n = sx < sf && sx < sr ? [l[0] > 0 ? 1 : -1, 0, 0] : sf < sr ? [0, 0, 1] : [0, 0, -1], pen = Math.min(sx, sf, sr); n = b.toWorld(n); n = norm([n[0], 0, n[2]]);
      a.hit(p, x, n, Math.min(pen, 0.2), 0.12, 0.3, b, l, best);
    } }
}

/* 可撞開的小物件：有質量、會翻滾，與車體以衝量交換動量 */
function Prop(kind, pos, world) { this.kind = kind; this.world = world; this.home = pos.slice(); this.m = kind === 'cone' ? 3 : 38; this.r = kind === 'cone' ? 0.19 : 0.34; this.h = kind === 'cone' ? 0.27 : 0.44; this.reset(); }
Prop.prototype.reset = function () { this.p = [this.home[0], this.home[1] + this.h, this.home[2]]; this.v = [0, 0, 0]; this.o = [0, 0, 0]; this.rot = [0, 0, 0]; this.live = false; };
Prop.prototype.touch = function (car) {
  var d = [this.p[0] - car.p[0], this.p[1] - car.p[1], this.p[2] - car.p[2]]; if (d[0] * d[0] + d[2] * d[2] > 11 || Math.abs(d[1]) > 1.6) return 0;
  var l = car.toBody(d), zf = car.a + 0.82 + car.s.body.nose, zr = -car.b - 0.55 - car.s.body.tail, r = this.r, sx = 1.0 + r - Math.abs(l[0]), sf = zf + r - l[2], sr = l[2] - zr + r, y = l[1] + car.s.hcg; if (sx < 0 || sf < 0 || sr < 0 || y > 1.15 || y < -0.2) return 0;
  var n = sx < sf && sx < sr ? [l[0] > 0 ? 1 : -1, 0, 0] : sf < sr ? [0, 0.12, 1] : [0, 0.12, -1]; n = norm(car.toWorld(n)); var rb = [clamp(l[0], -1, 1), clamp(l[1], -0.3, 0.2), clamp(l[2], zr, zf)], pen = Math.min(sx, sf, sr), vc = car.velAt(rb), vn = (this.v[0] - vc[0]) * n[0] + (this.v[1] - vc[1]) * n[1] + (this.v[2] - vc[2]) * n[2];
  for (var a = 0; a < 3; a++) this.p[a] += n[a] * Math.min(pen, 0.02); if (vn >= 0) return 0; var j = -1.3 * vn / (1 / this.m + car.invMass(rb, n)); for (a = 0; a < 3; a++) this.v[a] += n[a] * j / this.m; car.push(rb, [-n[0], -n[1], -n[2]], j);
  this.o = [this.v[2] * 1.2, (this.home[0] * 7 % 1 - 0.5) * 6, -this.v[0] * 1.2]; this.live = true; return -vn;
};
Prop.prototype.step = function (dt) {
  if (!this.live) return; var g = this.g || (this.g = {}), v = this.v, a, w = {}; v[1] -= G * dt; for (a = 0; a < 3; a++) { this.p[a] += v[a] * dt; this.rot[a] += this.o[a] * dt; } var h = this.world.height(this.p[0], this.p[2], g) + this.r * 0.9;
  if (this.world.wall(g, w)) { var vn = v[0] * w.x + v[2] * w.z; this.p[0] += w.x * w.pen; this.p[2] += w.z * w.pen; if (vn < 0) { v[0] -= 1.4 * vn * w.x; v[2] -= 1.4 * vn * w.z; } }
  if (this.p[1] < h) { this.p[1] = h; if (v[1] < 0) v[1] *= -0.35; var f = Math.max(0, 1 - 2.6 * dt - (0.55 * G * dt) / Math.max(Math.hypot(v[0], v[2]), 0.01)); v[0] *= f; v[2] *= f; this.o[0] *= 1 - 3 * dt; this.o[1] *= 1 - 3 * dt; this.o[2] *= 1 - 3 * dt; if (Math.hypot(v[0], v[1], v[2]) < 0.15) this.live = false; }
};

/* 尾流強度 0～1：隨距離指數衰減，偏離前車正後方就迅速消失 */
function slipstream(cars) {
  cars.forEach(function (c) {
    var best = 0; if (c.speed() > 15) cars.forEach(function (o) { if (o === c || o.speed() < 12) return; var l = c.toBody([o.p[0] - c.p[0], o.p[1] - c.p[1], o.p[2] - c.p[2]]); if (l[2] < 3.5 || l[2] > 45) return; best = Math.max(best, Math.exp(-(l[2] - 4.5) / 16) * clamp(1.6 - Math.abs(l[0]) / 1.3, 0, 1)); });
    c.draft = Math.min(best, 1);
  });
}
/* 性能平衡（BoP）：混合車款比賽時，把對手的馬力重量比與抓地調到和玩家同級，操控特性保留 */
function balance(spec, ref) {
  function pk(s) { return Math.max.apply(0, s.torque.map(function (t) { return t[0] * t[1]; })) / s.mass; } var k = pk(ref) / pk(spec), o = Object.assign({}, spec);
  o.torque = spec.torque.map(function (t) { return [t[0], t[1] * k]; }); o.clutch = spec.clutch * Math.max(k, 1); o.grip = ref.grip; o.CdA = ref.CdA; o.ClA = ref.ClA; o.brake = spec.brake.map(function (b) { return b * Math.max(1, ref.grip / spec.grip); }); return o;
}
