// Demo seating plans, ordered from the back of the auditorium to the screen.
// Each number is the seat count in one row of the section.
const plans = {
  "PVR Nexus Mall":     [[8],     [14, 14, 14],     [10], [12, 12, 12, 12, 12]],
  "INOX Esplanade":     [[8, 8],  [12, 12, 12],     [12], [14, 14, 14, 14]],
  "Cinepolis DN Regalia": [[10],  [14, 14, 14, 14], [12], [14, 14, 14]],
  "Miraj Cinemas":      [[8],     [12, 12, 12],     [12], [14, 14, 14, 12, 10]],
  "Cinepolis CDA":      [[8, 8],  [10, 10, 10],     [14], [12, 12, 12, 12, 12]],
  "PVR Mani Square":    [[10, 10],[14, 14, 14],     [10], [12, 12, 12, 12]],
  "INOX South City":    [[8],     [12, 12, 12, 12], [12], [14, 14, 12, 12]],
  "PVR Orion":          [[8, 8],  [14, 14, 14, 14], [12], [12, 12, 12]],
  "INOX Forum":         [[10],    [12, 12, 12],     [14], [12, 12, 12, 12, 12]],
  "Cinepolis Vega City": [[8, 8], [12, 12, 12, 12], [10], [12, 12, 12, 10]],
};

const tiers = [
  ["Recliner", 350],
  ["Prime", 250],
  ["Extra Legroom", 300],
  ["Classic", 180],
];

function rowLabel(index) {
  let label = "";
  while (index > 0) {
    index--;
    label = String.fromCharCode(65 + index % 26) + label;
    index = Math.floor(index / 26);
  }
  return label;
}

export function getTheatreLayout(name, capacity = 120, ticketPrice = 220) {
  const plan = plans[name?.trim()];
  if (Array.isArray(plan) && plan.flat().reduce((sum, n) => sum + n, 0) === capacity) {
    let row = plan.flat().length;
    return {
      sections: plan.map((widths, i) => ({
        name: tiers[i][0],
        price: tiers[i][1],
        rows: widths.map(seats => ({ row: rowLabel(row--), seats })),
      })),
    };
  }

  // New theatres and screens with a different capacity use the show's own price.
  const count = Math.ceil(capacity / 12);
  const rows = Array.from({ length: count }, (_, i) => ({
    row: rowLabel(count - i),
    seats: Math.floor(capacity / count) + Number(i < capacity % count),
  }));
  return { sections: [{ name: "Standard", price: ticketPrice, rows }] };
}
