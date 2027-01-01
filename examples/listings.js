// Fixed times keep the example reproducible. These employers and roles are fictional.
export const asOf = '2027-07-12T12:00:00Z';
const seen = '2027-07-12T10:00:00Z';
function role(id, employer, title, location, schedule, extra = {}) {
  return { employer, title, location, schedule, requisition: id,
    url: 'https://example.org/jobs/' + id, observedAt: seen, status: 'open', ...extra };
}
export const listings = [
  role('D01', 'Linen Kite', 'Studio assistant', 'Dublin', 'Part-time', {
    observedAt: '2027-07-09T12:40:00Z', url: 'https://example.org/jobs/D01?utm_source=bulletin'
  }),
  role('D01', 'Linen Kite', 'Studio assistant', 'Dublin', 'Part-time', { deadline: '2027-07-12' }),
  role('C02', 'Meadowline Maps', 'Data analyst', 'Cork', 'Full-time'),
  role('G03', 'Clover Index', 'Library assistant', 'Galway', 'Full-time or part-time'),
  role('D04', 'Clover Index', 'Library assistant', 'Dublin', 'Part-time'),
  role('L05', 'Hilltop Loom', 'Operations analyst', 'Limerick', 'Permanent'),
  role('D06', 'Meadowline Maps', 'Support engineer', 'Dublin', 'Full time'),
  role('W07', 'Kite & Kiln', 'Shop assistant', 'Waterford', 'Part-time', { deadline: '2027-07-11' }),
  role('K08', 'Hilltop Loom', 'Textile technician', 'Kilkenny', 'Full time', { status: 'closed' }),
  role('S09', 'Clover Index', 'Records officer', 'Sligo', 'Full time', { status: 'unknown' }),
  role('C10', 'Linen Kite', 'Project assistant', 'Cork', 'Part-time', { deadline: '2027-02-30' })
];
