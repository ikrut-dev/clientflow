import { cp, mkdir } from 'node:fs/promises';

const target = '.next/standalone/apps/web';
await mkdir(`${target}/.next`, { recursive: true });
await cp('.next/static', `${target}/.next/static`, { recursive: true });
await cp('public', `${target}/public`, { recursive: true });
