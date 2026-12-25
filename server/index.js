import 'dotenv/config';
import { getClient } from '../lib/mongo.js';
import { createApp } from './app.js';

const PORT = process.env.PORT || 3001;
if (!process.env.ADMIN_TOKEN) console.warn('! ADMIN_TOKEN is not set: /admin/ stays closed.');

// The site opens even when the database is down; the form then says it did not go through.
createApp().listen(PORT, () => console.log(`✓ http://localhost:${PORT}`));
getClient().then(() => console.log('✓ MongoDB connected'), (err) => console.error('✗ MongoDB:', err.message));
