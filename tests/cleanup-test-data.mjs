/**
 * Removes every record the QA pass created.
 *
 * The API exposes no delete route for donations, applications, contacts,
 * volunteers, subscribers or users, so this talks to MongoDB directly.
 *
 *   cd server
 *   MONGODB_URI="<your uri>" node ../tests/cleanup-test-data.mjs          # dry run
 *   MONGODB_URI="<your uri>" node ../tests/cleanup-test-data.mjs --apply  # delete
 *
 * Run it from the `server` directory so mongoose resolves from its node_modules.
 */
import mongoose from 'mongoose';

const APPLY = process.argv.includes('--apply');
const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('MONGODB_URI is required. Example:\n  MONGODB_URI="mongodb+srv://..." node ../tests/cleanup-test-data.mjs');
  process.exit(1);
}

/** Every marker the test suite and browser pass wrote. */
const TARGETS = [
  { collection: 'donations',      filter: { email: { $in: ['qa-anon@example.com', 'qa-neg@example.com', 'qa-nan@example.com'] } } },
  { collection: 'donations',      filter: { email: /^qa-donor-\d+@example\.com$/ } },
  { collection: 'donations',      filter: { firstName: 'QA', lastName: { $in: ['Donor', 'Anon', 'Negative', 'NaN'] } } },
  { collection: 'beneficiaryapplications', filter: { email: { $in: ['qa-applicant@example.com', 'xss@example.com'] } } },
  { collection: 'contacts',       filter: { email: 'qa-contact@example.com' } },
  { collection: 'volunteers',     filter: { email: 'qa-vol@example.com' } },
  { collection: 'subscribers',    filter: { email: /^qa-news-\d+@example\.com$/ } },
  { collection: 'newsletters',    filter: { email: /^qa-news-\d+@example\.com$/ } },
  { collection: 'reviews',        filter: { name: /^QA / } },
  { collection: 'resources',      filter: { title: /^QA Resource/ } },
  { collection: 'reels',          filter: { title: /^QA Reel/ } },
  { collection: 'blogs',          filter: { title: /^QA (Test Post|XSS Probe|Sanitiser Probe)/ } },
  // Throwaway accounts created by the signup test cases.
  { collection: 'users',          filter: { email: /^(qa-donor-|qa-short-|pentest-|weak-|not-an-email)/ } },
];

await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
console.log(`Connected to "${mongoose.connection.name}"${APPLY ? '' : '  (DRY RUN — pass --apply to delete)'}\n`);

let total = 0;
const existing = new Set((await mongoose.connection.db.listCollections().toArray()).map((c) => c.name));

for (const { collection, filter } of TARGETS) {
  if (!existing.has(collection)) continue;

  const col = mongoose.connection.db.collection(collection);
  const matches = await col.find(filter).toArray();
  if (!matches.length) continue;

  total += matches.length;
  console.log(`${collection}: ${matches.length} match(es)`);
  for (const doc of matches) {
    console.log(`   ${doc._id}  ${doc.email || doc.title || doc.name || ''}`);
  }

  if (APPLY) {
    const { deletedCount } = await col.deleteMany(filter);
    console.log(`   → deleted ${deletedCount}`);
  }
}

console.log(`\n${total} record(s) ${APPLY ? 'deleted' : 'would be deleted'}.`);
await mongoose.disconnect();
