import { test, expect } from '../../lib/fixtures';
import { expectJson, UUID_PATTERN } from '../../lib/assertions';
import { readTestFile } from '../../lib/test-data';
import type { CalendarResponse, UploadResponse } from '../../lib/types';

test.describe('activity calendar', () => {
  test('requires authentication', async ({ anonymousApi }) => {
    const response = await anonymousApi.getCalendar('2000-01-01', '2100-01-01');
    expect(response.status()).toBe(401);
  });

  test('returns uploaded activities in the range', async ({ session }) => {
    test.slow();

    const gpxUpload = await session.api.uploadActivity(
      readTestFile('mcfarland_bike_ride.gpx'),
      { enrich: false },
    );
    expect(gpxUpload.status()).toBe(201);
    const { id: gpxId } = await expectJson<UploadResponse>(gpxUpload);
    expect(gpxId).toMatch(UUID_PATTERN);

    const fitUpload = await session.api.uploadActivity(
      readTestFile('Morning_Run.fit'),
      {
        enrich: false,
        title: 'Calendar Morning Run',
      },
    );
    expect(fitUpload.status()).toBe(201);
    const { id: fitId } = await expectJson<UploadResponse>(fitUpload);
    expect(fitId).toMatch(UUID_PATTERN);

    const response = await session.api.getCalendar('2000-01-01', '2100-01-01');
    expect(response.status()).toBe(200);
    const calendar = await expectJson<CalendarResponse>(response);

    expect(calendar.activities).toHaveLength(2);
    expect(calendar.activities.map((activity) => activity.id)).toEqual(
      expect.arrayContaining([gpxId, fitId]),
    );
    expect(calendar.activities.map((activity) => activity.title)).toEqual(
      expect.arrayContaining([
        'Bike ride to McFarland',
        'Calendar Morning Run',
      ]),
    );
    expect(calendar.activities.map((activity) => activity.type)).toEqual(
      expect.arrayContaining(['road_biking', 'running']),
    );
    for (const activity of calendar.activities) {
      expect(activity.stats.distance_m).toBeGreaterThan(0);
      expect(activity.stats.elapsed_seconds).toBeGreaterThan(0);
    }
    expect(calendar).not.toHaveProperty('planned_activities');
  });

  test('returns empty collections for a range with no data', async ({
    session,
  }) => {
    const response = await session.api.getCalendar('2013-06-12', '2013-06-12');
    expect(response.status()).toBe(200);

    const calendar = await expectJson<CalendarResponse>(response);
    expect(calendar.activities).toHaveLength(0);
    expect(calendar).not.toHaveProperty('planned_activities');
  });

  const invalidRanges = [
    { label: 'invalid start date', start: '12-06-2013', end: '2013-06-12' },
    { label: 'invalid end date', start: '2013-06-12', end: '12-06-2013' },
    { label: 'missing start date', start: '', end: '2013-06-12' },
    { label: 'missing end date', start: '2013-06-12', end: '' },
    { label: 'end before start', start: '2013-06-12', end: '2012-06-12' },
  ];

  for (const range of invalidRanges) {
    test(`rejects ${range.label}`, async ({ session }) => {
      const response = await session.api.getCalendar(range.start, range.end);
      expect(response.status()).toBe(400);
    });
  }
});
