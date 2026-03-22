const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');
const crypto = require('crypto');

/**
 * Parse device/browser info from User-Agent string
 */
function parseUserAgent(uaString = '') {
  const parser = new UAParser(uaString);
  const result = parser.getResult();

  let device = 'desktop';
  if (result.device.type === 'mobile') device = 'mobile';
  else if (result.device.type === 'tablet') device = 'tablet';
  else if (/bot|crawler|spider|crawl|fetch|slurp/i.test(uaString)) device = 'bot';

  return {
    browser: result.browser.name || 'Unknown',
    browserVersion: result.browser.version || '',
    os: result.os.name || 'Unknown',
    device,
  };
}

/**
 * Lookup geo information from IP address
 */
function parseGeo(ip) {
  if (!ip || ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168')) {
    return { country: 'Localhost', countryCode: 'LC', city: 'Local', region: '' };
  }
  // Strip IPv6 prefix if needed
  const cleanIp = ip.replace('::ffff:', '');
  const geo = geoip.lookup(cleanIp);
  if (!geo) return { country: 'Unknown', countryCode: '', city: 'Unknown', region: '' };
  return {
    country: geo.country ? require('./geo.countries')[geo.country] || geo.country : 'Unknown',
    countryCode: geo.country || '',
    city: geo.city || 'Unknown',
    region: geo.region || '',
  };
}

/**
 * Create a fingerprint hash for unique visitor tracking
 */
function createFingerprint(ip, ua) {
  return crypto.createHash('md5').update(`${ip}:${ua}`).digest('hex');
}

module.exports = { parseUserAgent, parseGeo, createFingerprint };
