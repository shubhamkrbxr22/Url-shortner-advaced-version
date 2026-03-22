const Click = require('../models/Click');
const Url = require('../models/Url');

/**
 * Get full analytics for a short code, with time-series data
 */
async function getAnalytics(shortCode, userId = null) {
  // Find the URL (with ownership check if userId provided)
  const query = { shortCode, isActive: true };
  if (userId) query.userId = userId;
  const url = await Url.findOne(query);
  if (!url) return null;

  // Aggregate all clicks
  const clicks = await Click.find({ urlId: url._id }).lean();
  const total = url.totalClicks;
  const unique = url.uniqueClicks;

  // Clicks by country
  const byCountry = aggregateBy(clicks, 'country');

  // Clicks by device
  const byDevice = aggregateBy(clicks, 'device');

  // Clicks by browser
  const byBrowser = aggregateBy(clicks, 'browser');

  // Clicks by OS
  const byOS = aggregateBy(clicks, 'os');

  // Clicks by referrer (top 10)
  const byReferrer = aggregateBy(clicks, 'referrer', 10);

  // Time series: clicks per day for last 30 days
  const byDay = getTimeSeries(clicks, 30);

  // Clicks by hour of day (0-23)
  const byHour = getHourDistribution(clicks);

  return {
    url: {
      shortCode: url.shortCode,
      longUrl: url.longUrl,
      createdAt: url.createdAt,
      expiresAt: url.expiresAt,
      isActive: url.isActive,
    },
    summary: { total, unique },
    byCountry,
    byDevice,
    byBrowser,
    byOS,
    byReferrer,
    byDay,
    byHour,
  };
}

function aggregateBy(clicks, field, limit = 20) {
  const counts = {};
  for (const click of clicks) {
    const val = click[field] || 'Unknown';
    counts[val] = (counts[val] || 0) + 1;
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function getTimeSeries(clicks, days = 30) {
  const map = {};
  const now = new Date();
  // Initialize all days to 0
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    map[key] = 0;
  }
  // Count clicks per day
  for (const click of clicks) {
    const key = new Date(click.createdAt).toISOString().slice(0, 10);
    if (key in map) map[key]++;
  }
  return Object.entries(map).map(([date, count]) => ({ date, count }));
}

function getHourDistribution(clicks) {
  const hours = new Array(24).fill(0);
  for (const click of clicks) {
    const h = new Date(click.createdAt).getHours();
    hours[h]++;
  }
  return hours.map((count, hour) => ({ hour, count }));
}

/**
 * Get global stats for admin panel
 */
async function getGlobalStats() {
  const [totalUrls, totalClicks, totalUsers] = await Promise.all([
    Url.countDocuments({ isActive: true }),
    Click.countDocuments(),
    require('../models/User').countDocuments(),
  ]);

  const topUrls = await Url.find({ isActive: true })
    .sort({ totalClicks: -1 })
    .limit(10)
    .select('shortCode longUrl totalClicks createdAt');

  const recentClicks = await Click.find()
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('urlId', 'shortCode');

  return { totalUrls, totalClicks, totalUsers, topUrls, recentClicks };
}

module.exports = { getAnalytics, getGlobalStats };
