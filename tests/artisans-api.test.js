// /api/artisans: what the public directory feed may and may not expose
const H = require('./helpers.js'); const { ok } = H;
const api = require('../api/artisans.js');
const out = api.sanitize([
  { 'Listing ID': 'L1', 'Full Name': 'Ibrahim Suleiman', 'Phone Number': '0803 123 4567', 'Listing Skill IDs': 'domestic-and-commercial-plumber|industrial-pipe-fitter', 'Base Location in Abuja': 'Kubwa', 'Fee From': '5,000', 'Fee To': '20000', 'Verified': 'Yes', 'Timestamp': '2026-10-01T10:00:00Z', 'Profile Photo URL': 'javascript:alert(1)', 'Email Address': 'ibro@example.com' },
  { 'Listing ID': 'L2', 'Full Name': 'Premium Only', 'Phone Number': '08031234567', 'Listing Skill IDs': 'elevator-and-lift-technician' },
  { 'Listing ID': 'L3', 'Full Name': 'Bad Phone', 'Phone Number': 'abc', 'Listing Skill IDs': 'locksmith' },
  { 'Listing ID': 'L4', 'Full Name': 'Ngozi', 'Phone Number': '+234 810 000 1111', 'Listing Skill IDs': 'general-auto-mechanic', 'Fee From': 30000, 'Fee To': 10000, 'Fee Basis': 'hour', 'Email Address': 'bad<script>@x' },
  { 'Listing ID': 'L5', 'Full Name': 'Saks Technologies', 'Business Name': 'Saks Technologies', 'Phone Number': '08061254076', 'Listing Skill IDs': 'inverter-and-ups-technician|transformer-and-switchgear-technician', 'Area Detail': 'Zone 5' },
  { 'Listing ID': 'L6', 'Full Name': 'Ex Truck', 'Phone Number': '08031112222', 'Listing Skill IDs': 'truck-and-heavy-duty-vehicle-mechanic' },
]);
const by = (id) => out.find((a) => a.id === id);
ok(out.length === 3, 'premium-only, bad-phone and (moved-to-premium) truck listings are dropped');
ok(by('L1').skills.join() === 'domestic-and-commercial-plumber', 'premium skill stripped from a mixed listing');
ok(by('L1').name === 'Ibrahim S.' && by('L1').phone === '2348031234567', 'person shortened to "First L."; phone normalised');
ok(by('L1').photo === '' && by('L1').verified === true, 'javascript: photo URL blocked; verified flag kept');
ok(by('L4').feeFrom === 10000 && by('L4').feeTo === 30000 && by('L4').feeBasis === 'hour', 'fees ordered');
ok(by('L4').email === '' && by('L1').email === 'ibro@example.com', 'email validated');
ok(by('L5').business === true && by('L5').name === 'Saks Technologies' && by('L5').areaDetail === 'Zone 5' && by('L5').skills.join() === 'inverter-and-ups-technician', 'business keeps full name; premium transformer skill stripped');
H.done();
