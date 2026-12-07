// Admin technician records: tiers, merging Sheet + database, filters, CSV
const H = require('./helpers.js'); const { ok } = H;
const T = require('../lib/technicians.js');
const sheet = [
  { Timestamp: '2026-10-01T09:00:00.000Z', Status: 'New', 'Full Name': 'Ada Obi', 'Phone Number': '0803 111 2222', 'Email Address': 'ada@x.com', 'Premium Skills': 'Elevator & Lift Technician', 'Listing Skills': '', 'Areas of Expertise': 'Elevator & Lift Technician', 'Base Location in Abuja': 'Wuse' },
  { Timestamp: '2026-10-02T09:00:00.000Z', Status: 'Approved', 'Full Name': 'Bayo K', 'Phone Number': '08052223333', 'Premium Skills': 'Industrial Electrician', 'Listing Skills': 'Domestic & Commercial Plumber | General Auto Mechanic', 'Areas of Expertise': 'x', 'Fee From': '5,000', 'Fee To': '20000', 'Public Listing Consent': 'Yes' },
  { Timestamp: '2026-09-01T09:00:00.000Z', Status: 'New', 'Full Name': 'Old Timer', 'Phone Number': '08064445555', 'Areas of Expertise': 'Generator Repair' }, // legacy free text
  { Timestamp: '2026-10-03T09:00:00.000Z', Status: 'New', 'Full Name': 'Truck Man', 'Phone Number': '08077778888', 'Premium Skills': 'Truck & Heavy-Duty Vehicle Mechanic' },
];
const listings = [{ phone: '08052223333', status: 'Approved', verified: 'Yes', id: 'L9' }];
const db = [
  { created_at: new Date('2026-10-01T09:00:30.000Z'), status: 'new', payload: { 'Full Name': 'Ada Obi', 'Phone Number': '0803 111 2222', 'Premium Skills': 'Elevator & Lift Technician' } }, // same application, saved to both
  { created_at: new Date('2026-10-04T08:00:00.000Z'), status: 'new', payload: { 'Full Name': 'Chi Eze', 'Phone Number': '08099990000', 'Listing Skills': 'Locksmith', 'Public Listing Consent': 'Yes' } }, // database only
];
const all = T.build(sheet, listings, db);
const by = (n) => all.find((t) => t.name === n);
ok(all.length === 5, 'duplicate Sheet/database application merged (5 records)');
ok(by('Ada Obi').tier === 'Premium' && by('Ada Obi').source === 'sheet', 'premium-only -> Premium (Sheet row wins)');
ok(by('Bayo K').tier === 'Premium + General + Automotive' && by('Bayo K').listingStatus === 'Approved' && by('Bayo K').verified === 'Yes', 'mixed skills -> combined tier; directory status joined by phone');
ok(by('Old Timer').tier === 'General', 'legacy free-text application -> General');
ok(by('Truck Man').tier === 'Premium', 'truck mechanic is Premium');
ok(by('Chi Eze').source === 'database' && by('Chi Eze').tier === 'General', 'database-only application included');
const c = T.counts(all);
ok(c.total === 5 && c.premium === 3 && c.general === 3 && c.automotive === 1 && c.both === 1, 'counts: total/premium/general/automotive/both');
ok(T.filter(all, { tier: 'premium' }).length === 3, 'filter premium');
ok(T.filter(all, { tier: 'general' }).length === 3, 'filter general & automotive');
ok(T.filter(all, { tier: 'automotive' }).length === 1 && T.filter(all, { status: 'approved' }).length === 1, 'filter automotive / status');
ok(all[0].name === 'Chi Eze', 'newest first');
const csv = T.toCsv(T.filter(all, { tier: 'premium' }));
ok(csv.charCodeAt(0) === 0xFEFF && csv.split('\r\n').length === 4, 'CSV: BOM + header + 3 premium rows');
ok(/Full Name,Phone/.test(csv) && /Premium Skills/.test(csv) && /Directory Listing Status/.test(csv), 'CSV has the expected columns');
const evil = T.toCsv([{ name: '=HYPERLINK("x")', tier: 'General' }]);
ok(/'=HYPERLINK/.test(evil), 'CSV neutralises spreadsheet formulas');
H.done();
