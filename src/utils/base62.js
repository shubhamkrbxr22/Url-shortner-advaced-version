// Base62 character set — same as original base62.h but in JavaScript
const BASE62_CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function encodeBase62(num) {
  if (num === 0) return '0';
  let result = '';
  while (num > 0) {
    result = BASE62_CHARS[num % 62] + result;
    num = Math.floor(num / 62);
  }
  return result;
}

function decodeBase62(str) {
  let num = 0;
  for (const char of str) {
    const idx = BASE62_CHARS.indexOf(char);
    if (idx === -1) throw new Error(`Invalid Base62 character: ${char}`);
    num = num * 62 + idx;
  }
  return num;
}

/**
 * Generate a random 7-character Base62 string
 * 62^7 = ~3.5 trillion unique codes — enterprise-scale
 */
function generateRandomCode(length = 7) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += BASE62_CHARS[Math.floor(Math.random() * 62)];
  }
  return code;
}

module.exports = { encodeBase62, decodeBase62, generateRandomCode };
