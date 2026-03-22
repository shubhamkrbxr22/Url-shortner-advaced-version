const QRCode = require('qrcode');

/**
 * Generate a QR code for a URL, returned as base64 data URL
 */
async function generateQR(url, options = {}) {
  const qrOptions = {
    errorCorrectionLevel: 'H',
    type: 'image/png',
    quality: 0.92,
    margin: 2,
    color: {
      dark: options.darkColor || '#1a1a2e',
      light: options.lightColor || '#FFFFFF',
    },
    width: options.width || 300,
  };

  const dataUrl = await QRCode.toDataURL(url, qrOptions);
  return dataUrl; // base64 PNG
}

/**
 * Generate QR code as SVG string
 */
async function generateQRSvg(url) {
  return QRCode.toString(url, { type: 'svg', margin: 2 });
}

module.exports = { generateQR, generateQRSvg };
