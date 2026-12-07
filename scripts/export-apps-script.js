import fs from 'node:fs';
import { roomCatalog } from '../src/data/rooms.js';

const catalog = roomCatalog.map(({ id, name, cost }) => ({ id, name, cost }));
fs.mkdirSync('apps-script', { recursive: true });
fs.writeFileSync('apps-script/Rooms.js', `// Generated from src/data/rooms.js. Paste into a script file named Rooms.\n// Prices seed new RoomSettings rows only; existing administrator settings are preserved.\nvar ROOM_CATALOG = ${JSON.stringify(catalog, null, 2)};\n`);
console.log(`Exported ${catalog.length} rooms and initial nightly prices to apps-script/Rooms.js.`);
