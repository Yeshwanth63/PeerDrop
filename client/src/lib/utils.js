export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function getFileIcon(type) {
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

export function isValidRoomCode(code) {
  if (!code || typeof code !== 'string') return false;
  return /^[A-Z0-9]{8}$/.test(code);
}

export function getJoinUrl(roomId) {
  return window.location.origin + '/join/' + roomId;
}

export function buildSignal(roomId, clientId, type, payload) {
  return { room_id: roomId, client_id: clientId, type, payload };
}

export function buildFileMeta(name, size, type) {
  return { type: 'file-meta', name, size, fileType: type || 'application/octet-stream' };
}

export function calcProgress(sent, total) {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((sent / total) * 100));
}

export const CHUNK_SIZE = 64 * 1024;

export function calculateChunks(fileSize) {
  if (fileSize <= 0) return 0;
  return Math.ceil(fileSize / CHUNK_SIZE);
}

export const VALID_STATES = ['new', 'connecting', 'connected', 'disconnected', 'failed'];
export const TRANSITIONS = {
  new: ['connecting'],
  connecting: ['connected', 'failed', 'disconnected'],
  connected: ['disconnected', 'failed'],
  disconnected: ['connecting'],
  failed: ['connecting'],
};

export function isValidTransition(from, to) {
  return TRANSITIONS[from]?.includes(to) || false;
}
