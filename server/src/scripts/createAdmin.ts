/**
 * Creates (or promotes) the initial administrator account.
 *
 * Lives under src/ so it compiles into dist/ and ships inside the production
 * image — a deployment with no way to create the first admin is unusable.
 *
 *   Local:   npm run create-admin
 *   Docker:  docker compose exec \
 *              -e ADMIN_EMAIL=you@example.com \
 *              -e ADMIN_PASSWORD='a-strong-password' \
 *              -e ADMIN_FULLNAME='Your Name' \
 *              server node dist/scripts/createAdmin.js
 *
 * Re-running against an existing email promotes that account to admin rather
 * than failing, so it is safe to run more than once.
 */
import mongoose from 'mongoose';
import env from '../config/env';
import User from '../models/User';
import { isValidEmail, passwordProblem } from '../middleware/validation';

const createAdmin = async () => {
  const { fullname, email, password } = env.admin;

  if (!email || !password) {
    console.error(
      'ADMIN_EMAIL and ADMIN_PASSWORD are required.\n' +
        'Pass them as environment variables, e.g.\n' +
        "  docker compose exec -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD='...' server node dist/scripts/createAdmin.js"
    );
    process.exit(1);
  }

  if (!isValidEmail(email)) {
    console.error(`ADMIN_EMAIL "${email}" is not a valid email address.`);
    process.exit(1);
  }

  const weak = passwordProblem(password);
  if (weak) {
    console.error(`ADMIN_PASSWORD rejected: ${weak}`);
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 });
  console.log(`Connected to "${mongoose.connection.name}".`);

  const normalized = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalized });

  if (existing) {
    // Promote in place. The password is left alone — this must not become a
    // way to reset an existing account's credentials from the environment.
    if (existing.role === 'admin') {
      console.log(`${normalized} is already an administrator. Nothing to do.`);
    } else {
      existing.role = 'admin';
      await existing.save();
      console.log(`Promoted existing user ${normalized} to administrator.`);
    }
  } else {
    const admin = await User.create({
      fullname: fullname || 'Ashamei Admin',
      email: normalized,
      password, // hashed by the model's pre-save hook
      role: 'admin',
    });
    console.log(`Created administrator ${admin.email}.`);
  }

  await mongoose.disconnect();
  process.exit(0);
};

createAdmin().catch(async (error) => {
  console.error('Failed to create administrator:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
