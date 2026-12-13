import { describe, expect, it } from 'vitest';
import {
  calculateHaversineDistance,
  estimateTravelTime,
  formatDistance,
  generatePortfolioSlug,
  parseGigLocation,
  skillOverlapScore,
} from '../utils/geo';

describe('formatDistance', () => {
  it('shows meters below 1000', () => {
    expect(formatDistance(500)).toBe('500 m');
  });

  it('shows kilometers at or above 1000', () => {
    expect(formatDistance(1000)).toBe('1.0 km');
    expect(formatDistance(1500)).toBe('1.5 km');
  });

  it('handles 0', () => {
    expect(formatDistance(0)).toBe('0 m');
  });

  it('returns a fallback for non-finite input instead of throwing', () => {
    expect(formatDistance(Number.NaN)).toBe('N/A');
    expect(formatDistance(Number.POSITIVE_INFINITY)).toBe('N/A');
    expect(formatDistance(undefined as unknown as number)).toBe('N/A');
  });
});

describe('skillOverlapScore', () => {
  it('returns 1 when no skills required (matches backend scale)', () => {
    expect(skillOverlapScore([], ['a'])).toBe(1);
  });

  it('returns 1 on full match', () => {
    expect(skillOverlapScore(['a', 'b'], ['a', 'b'])).toBe(1);
  });

  it('returns 0.5 on half match', () => {
    expect(skillOverlapScore(['a', 'b'], ['a'])).toBe(0.5);
  });

  it('returns 0 on no match', () => {
    expect(skillOverlapScore(['a', 'b'], ['c'])).toBe(0);
  });

  it('is case insensitive', () => {
    expect(skillOverlapScore(['First Aid'], ['first aid'])).toBe(1);
  });

  it('treats null or undefined skill lists as empty', () => {
    expect(skillOverlapScore(null as unknown as string[], ['a'])).toBe(0);
    expect(skillOverlapScore(['a'], null as unknown as string[])).toBe(0);
    expect(
      skillOverlapScore(undefined as unknown as string[], undefined as unknown as string[]),
    ).toBe(0);
  });
});

describe('generatePortfolioSlug', () => {
  it('replaces spaces with hyphens and appends timestamp', () => {
    const slug = generatePortfolioSlug('John Doe');
    expect(slug).toMatch(/^john-doe-[a-z0-9]+$/);
  });

  it('handles single name', () => {
    const slug = generatePortfolioSlug('Alice');
    expect(slug).toMatch(/^alice-[a-z0-9]+$/);
  });

  it('strips URL-breaking characters', () => {
    const slug = generatePortfolioSlug('John! Doe? /#');
    expect(slug).toMatch(/^[a-z0-9-]+$/);
    expect(slug).not.toContain('--');
  });
});

describe('estimateTravelTime', () => {
  it('shows walk time for short distance', () => {
    expect(estimateTravelTime(500)).toMatch(/min walk/);
  });

  it('shows drive time for long distance', () => {
    expect(estimateTravelTime(5000)).toMatch(/min drive/);
  });

  it('handles 0', () => {
    expect(estimateTravelTime(0)).toMatch(/min walk/);
  });

  it('returns a fallback for non-finite or negative input', () => {
    expect(estimateTravelTime(Number.NaN)).toBe('N/A');
    expect(estimateTravelTime(-5)).toBe('N/A');
  });
});

describe('parseGigLocation', () => {
  it('parses GeoJSON Point format', () => {
    const result = parseGigLocation({ type: 'Point', coordinates: [77.2, 28.6] });
    expect(result).toEqual({ lng: 77.2, lat: 28.6 });
  });

  it('parses EWKT format', () => {
    const result = parseGigLocation('SRID=4326;POINT(77.2 28.6)');
    expect(result).toEqual({ lng: 77.2, lat: 28.6 });
  });

  it('parses plain POINT format', () => {
    const result = parseGigLocation('POINT(77.2 28.6)');
    expect(result).toEqual({ lng: 77.2, lat: 28.6 });
  });

  it('parses hex WKB format returned by PostgREST for geography columns', () => {
    // Real payloads captured from the cloud DB (SRID 4326 point, lng/lat doubles).
    const park = parseGigLocation('0101000020E6100000EE7C3F355E3A5440CDCCCCCCCCDC3A40');
    expect(park).not.toBeNull();
    expect(park?.lng).toBeCloseTo(80.912, 6);
    expect(park?.lat).toBeCloseTo(26.8625, 6);
    const library = parseGigLocation('0101000020E6100000986E1283C03A5440CFF753E3A5DB3A40');
    expect(library?.lng).toBeCloseTo(80.918, 6);
    expect(library?.lat).toBeCloseTo(26.858, 6);
  });

  it('returns null for null input', () => {
    expect(parseGigLocation(null)).toBeNull();
  });

  it('returns null for malformed object', () => {
    expect(parseGigLocation({})).toBeNull();
  });

  it('returns null for random string', () => {
    expect(parseGigLocation('garbage')).toBeNull();
  });

  it('handles POINT with negative longitude', () => {
    const result = parseGigLocation('POINT(-0.1276 51.5074)');
    expect(result).toEqual({ lng: -0.1276, lat: 51.5074 });
  });

  it('returns null for non-finite GeoJSON coordinates instead of NaN', () => {
    expect(parseGigLocation({ type: 'Point', coordinates: ['abc', 'def'] })).toBeNull();
    expect(parseGigLocation({ type: 'Point', coordinates: [null, 28.6] })).toBeNull();
  });
});

describe('calculateHaversineDistance', () => {
  it('returns 0 for same point', () => {
    expect(calculateHaversineDistance(28.6, 77.2, 28.6, 77.2)).toBe(0);
  });

  it('calculates Delhi to Mumbai distance approximately', () => {
    const dist = calculateHaversineDistance(28.6, 77.2, 19.076, 72.8777);
    expect(dist).toBeGreaterThan(1_000_000);
    expect(dist).toBeLessThan(1_500_000);
  });

  it('is symmetrical', () => {
    const a = calculateHaversineDistance(28.6, 77.2, 19.076, 72.8777);
    const b = calculateHaversineDistance(19.076, 72.8777, 28.6, 77.2);
    expect(a).toBe(b);
  });

  it('handles very small distances', () => {
    const dist = calculateHaversineDistance(28.6139, 77.209, 28.614, 77.209);
    expect(dist).toBeGreaterThan(0);
    expect(dist).toBeLessThan(100);
  });
});
