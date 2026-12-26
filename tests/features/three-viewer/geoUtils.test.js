import { describe, expect, it } from 'vitest'
import {
  haversineKm,
  nearestCooperatives,
} from '../../../src/features/three-viewer/utils/geoUtils'

describe('nearestCooperatives', () => {
  const coops = [
    { uid: 'munich', lon: 11.57, lat: 48.14 },
    { uid: 'cologne', lon: 6.96, lat: 50.94 },
    { uid: 'bonn', lon: 7.1, lat: 50.73 },
  ]

  it('returns the two nearest cooperatives by straight-line distance', () => {
    const result = nearestCooperatives(coops, 6.95, 50.93)
    expect(result.map((c) => c.uid)).toEqual(['cologne', 'bonn'])
    expect(result[0].distance).toBeLessThan(5)
  })

  it('returns at most the requested count', () => {
    expect(nearestCooperatives(coops, 6.95, 50.93, 1)).toHaveLength(1)
    expect(nearestCooperatives([], 6.95, 50.93)).toEqual([])
  })

  it('computes a plausible distance between Cologne and Munich', () => {
    expect(haversineKm(6.96, 50.94, 11.57, 48.14)).toBeGreaterThan(450)
    expect(haversineKm(6.96, 50.94, 11.57, 48.14)).toBeLessThan(500)
  })
})
