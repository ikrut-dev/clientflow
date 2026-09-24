process.env.HOSTNAME = process.env.WEB_HOST ?? '0.0.0.0';
await import('../.next/standalone/apps/web/server.js');
