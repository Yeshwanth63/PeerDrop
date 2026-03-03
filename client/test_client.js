/**
 * QuickDrop Client Tests — runs on bare Node.js, zero deps.
 * Run:  node test_client.js
 */

let passed = 0, failed = 0, total = 0;
const results = [];

function describe(name, fn) {
  console.log(`\n  ${name}`);
  fn();
}

function it(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`    ✅ ${name}`);
    results.push({ name, status: 'pass' });
  } catch (e) {
    failed++;
    console.log(`    ❌ ${name}`);
    console.log(`       ${e.message}`);
    results.push({ name, status: 'fail', error: e.message });
  }
}

function assert(cond, msg) { if (!cond) throw new Error(msg || 'Assertion failed'); }
function assertEqual(a, b, msg) { if (a !== b) throw new Error(msg || `Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); }
function assertIncludes(str, sub) { if (!str.includes(sub)) throw new Error(`Expected "${str}" to include "${sub}"`); }

// ════════════════════════════════════════════
//  formatFileSize
// ════════════════════════════════════════════
function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

describe('formatFileSize', () => {
  it('formats 0 bytes', () => assertEqual(formatFileSize(0), '0 B'));
  it('formats bytes', () => assertEqual(formatFileSize(500), '500 B'));
  it('formats kilobytes', () => assertEqual(formatFileSize(1024), '1 KB'));
  it('formats 1.5 KB', () => assertEqual(formatFileSize(1536), '1.5 KB'));
  it('formats megabytes', () => assertEqual(formatFileSize(1048576), '1 MB'));
  it('formats 5 MB', () => assertEqual(formatFileSize(5242880), '5 MB'));
  it('formats gigabytes', () => assertEqual(formatFileSize(1073741824), '1 GB'));
  it('formats with precision', () => assertEqual(formatFileSize(1234567), '1.2 MB'));
  it('formats terabytes', () => assertEqual(formatFileSize(1099511627776), '1 TB'));
  it('formats 100 bytes', () => assertEqual(formatFileSize(100), '100 B'));
});

// ════════════════════════════════════════════
//  getFileIcon
// ════════════════════════════════════════════
function getFileIcon(type) {
  if (!type) return '📄';
  if (type.startsWith('image/')) return '🖼️';
  if (type.startsWith('video/')) return '🎬';
  if (type.startsWith('audio/')) return '🎵';
  if (type.includes('pdf')) return '📕';
  if (type.includes('zip') || type.includes('rar') || type.includes('7z')) return '📦';
  if (type.includes('text')) return '📝';
  if (type.includes('spreadsheet') || type.includes('excel')) return '📊';
  if (type.includes('presentation') || type.includes('powerpoint')) return '📽️';
  if (type.includes('document') || type.includes('word')) return '📘';
  return '📄';
}

describe('getFileIcon', () => {
  it('image/png → 🖼️', () => assertEqual(getFileIcon('image/png'), '🖼️'));
  it('image/jpeg → 🖼️', () => assertEqual(getFileIcon('image/jpeg'), '🖼️'));
  it('video/mp4 → 🎬', () => assertEqual(getFileIcon('video/mp4'), '🎬'));
  it('audio/mpeg → 🎵', () => assertEqual(getFileIcon('audio/mpeg'), '🎵'));
  it('application/pdf → 📕', () => assertEqual(getFileIcon('application/pdf'), '📕'));
  it('application/zip → 📦', () => assertEqual(getFileIcon('application/zip'), '📦'));
  it('text/plain → 📝', () => assertEqual(getFileIcon('text/plain'), '📝'));
  it('null → 📄', () => assertEqual(getFileIcon(null), '📄'));
  it('undefined → 📄', () => assertEqual(getFileIcon(undefined), '📄'));
  it('unknown → 📄', () => assertEqual(getFileIcon('application/octet-stream'), '📄'));
  it('word doc → 📘', () => assertEqual(getFileIcon('application/msword'), '📘'));
  it('excel → 📊', () => assertEqual(getFileIcon('application/vnd.ms-excel'), '📊'));
});

// ════════════════════════════════════════════
//  Room code validation
// ════════════════════════════════════════════
function isValidRoomCode(code) {
  if (!code || typeof code !== 'string') return false;
  return /^[A-Z0-9]{8}$/.test(code);
}

describe('isValidRoomCode', () => {
  it('valid 8-char uppercase', () => assert(isValidRoomCode('ABCD1234')));
  it('valid all letters', () => assert(isValidRoomCode('ABCDEFGH')));
  it('valid all numbers', () => assert(isValidRoomCode('12345678')));
  it('rejects lowercase', () => assert(!isValidRoomCode('abcd1234')));
  it('rejects too short', () => assert(!isValidRoomCode('ABC')));
  it('rejects too long', () => assert(!isValidRoomCode('ABCDEFGHI')));
  it('rejects empty', () => assert(!isValidRoomCode('')));
  it('rejects null', () => assert(!isValidRoomCode(null)));
  it('rejects special chars', () => assert(!isValidRoomCode('ABCD-123')));
});

// ════════════════════════════════════════════
//  Chunk calculator (for WebRTC file transfer)
// ════════════════════════════════════════════
const CHUNK_SIZE = 64 * 1024;
function calculateChunks(fileSize) {
  if (fileSize <= 0) return 0;
  return Math.ceil(fileSize / CHUNK_SIZE);
}

describe('calculateChunks', () => {
  it('0 bytes → 0 chunks', () => assertEqual(calculateChunks(0), 0));
  it('1 byte → 1 chunk', () => assertEqual(calculateChunks(1), 1));
  it('exact chunk size → 1', () => assertEqual(calculateChunks(CHUNK_SIZE), 1));
  it('chunk+1 → 2', () => assertEqual(calculateChunks(CHUNK_SIZE + 1), 2));
  it('1MB → 16 chunks', () => assertEqual(calculateChunks(1048576), 16));
  it('10MB → 160 chunks', () => assertEqual(calculateChunks(10 * 1048576), 160));
});

// ════════════════════════════════════════════
//  Signal message builder
// ════════════════════════════════════════════
function buildSignal(roomId, clientId, type, payload) {
  return { room_id: roomId, client_id: clientId, type, payload };
}

describe('buildSignal', () => {
  it('builds offer signal', () => {
    const s = buildSignal('ROOM0001', 'c1', 'offer', { sdp: 'test' });
    assertEqual(s.room_id, 'ROOM0001');
    assertEqual(s.type, 'offer');
    assertEqual(s.payload.sdp, 'test');
  });
  it('builds answer signal', () => {
    const s = buildSignal('R2', 'c2', 'answer', { sdp: 'ans' });
    assertEqual(s.type, 'answer');
  });
  it('builds ice-candidate signal', () => {
    const s = buildSignal('R3', 'c3', 'ice-candidate', { candidate: 'x' });
    assertEqual(s.type, 'ice-candidate');
    assertEqual(s.payload.candidate, 'x');
  });
});

// ════════════════════════════════════════════
//  File metadata builder
// ════════════════════════════════════════════
function buildFileMeta(name, size, type) {
  return { type: 'file-meta', name, size, fileType: type || 'application/octet-stream' };
}

describe('buildFileMeta', () => {
  it('builds with name and size', () => {
    const m = buildFileMeta('photo.jpg', 123456, 'image/jpeg');
    assertEqual(m.name, 'photo.jpg');
    assertEqual(m.size, 123456);
    assertEqual(m.fileType, 'image/jpeg');
  });
  it('defaults to octet-stream', () => {
    assertEqual(buildFileMeta('data.bin', 100).fileType, 'application/octet-stream');
  });
  it('type is file-meta', () => {
    assertEqual(buildFileMeta('x', 1).type, 'file-meta');
  });
});

// ════════════════════════════════════════════
//  Transfer progress calculation
// ════════════════════════════════════════════
function calcProgress(sent, total) {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((sent / total) * 100));
}

describe('calcProgress', () => {
  it('0/100 → 0%', () => assertEqual(calcProgress(0, 100), 0));
  it('50/100 → 50%', () => assertEqual(calcProgress(50, 100), 50));
  it('100/100 → 100%', () => assertEqual(calcProgress(100, 100), 100));
  it('1/3 → 33%', () => assertEqual(calcProgress(1, 3), 33));
  it('handles 0 total', () => assertEqual(calcProgress(50, 0), 0));
  it('caps at 100', () => assertEqual(calcProgress(200, 100), 100));
});

// ════════════════════════════════════════════
//  Connection state machine
// ════════════════════════════════════════════
const VALID_STATES = ['new', 'connecting', 'connected', 'disconnected', 'failed'];
const TRANSITIONS = {
  new: ['connecting'],
  connecting: ['connected', 'failed', 'disconnected'],
  connected: ['disconnected', 'failed'],
  disconnected: ['connecting'],
  failed: ['connecting'],
};

function isValidTransition(from, to) {
  return TRANSITIONS[from]?.includes(to) || false;
}

describe('Connection state machine', () => {
  it('new → connecting', () => assert(isValidTransition('new', 'connecting')));
  it('connecting → connected', () => assert(isValidTransition('connecting', 'connected')));
  it('connecting → failed', () => assert(isValidTransition('connecting', 'failed')));
  it('connected → disconnected', () => assert(isValidTransition('connected', 'disconnected')));
  it('disconnected → connecting (reconnect)', () => assert(isValidTransition('disconnected', 'connecting')));
  it('rejects new → connected', () => assert(!isValidTransition('new', 'connected')));
  it('rejects connected → new', () => assert(!isValidTransition('connected', 'new')));
  it('all states valid', () => VALID_STATES.forEach(s => assert(TRANSITIONS[s], `Missing ${s}`)));
});

// ════════════════════════════════════════════
//  Summary
// ════════════════════════════════════════════
console.log('\n' + '='.repeat(60));
console.log(`  ${passed === total ? '✅' : '❌'} ${passed}/${total} passed` +
            (failed ? `, ${failed} failed` : ''));
console.log('='.repeat(60) + '\n');
process.exit(failed > 0 ? 1 : 0);
