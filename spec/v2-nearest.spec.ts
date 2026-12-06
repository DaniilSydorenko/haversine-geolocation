import { describe, expect, it } from 'vitest';

import { EARTH_MEAN_RADIUS_M } from '../src/v2/distance';
import { nearest } from '../src/v2/nearest';

describe('V2 nearest', () => {
    const origin = {
        latitude: 52.2296756,
        longitude: 21.0122287,
    };

    it('returns the nearest candidate', () => {
        const candidates = [
            {
                id: 'oslo',
                latitude: 59.9138688,
                longitude: 10.7522454,
            },
            {
                id: 'warsaw-nearby',
                latitude: 52.23,
                longitude: 21.012,
            },
        ];

        const result = nearest(origin, candidates);

        expect(result).toBeDefined();
        expect(result?.point.id).toBe('warsaw-nearby');
        expect(result?.distance).toBeGreaterThanOrEqual(0);
    });

    it('selects the first object when duplicate coordinates tie with distinct metadata', () => {
        const sharedCoordinates = {
            latitude: 52.23,
            longitude: 21.012,
        };
        const firstDuplicate = {
            id: 'duplicate-first',
            title: 'First duplicate',
            ...sharedCoordinates,
            metadata: {
                tag: 'first',
            },
        };
        const secondDuplicate = {
            id: 'duplicate-second',
            title: 'Second duplicate',
            ...sharedCoordinates,
            metadata: {
                tag: 'second',
            },
        };
        const fartherCandidate = {
            id: 'oslo',
            latitude: 59.9138688,
            longitude: 10.7522454,
        };

        const result = nearest(origin, [firstDuplicate, secondDuplicate, fartherCandidate]);

        expect(result?.point).toBe(firstDuplicate);
        expect(result?.point.metadata.tag).toBe('first');
        expect(result?.distance).toBeGreaterThan(0);
    });

    it('preserves the original candidate object identity and metadata', () => {
        const candidate = {
            id: 'target',
            title: 'Target',
            latitude: 52.23,
            longitude: 21.012,
            metadata: {
                category: 'example',
            },
        };

        const result = nearest(origin, [candidate]);

        expect(result?.point).toBe(candidate);
        expect(result?.point.metadata.category).toBe('example');
    });

    it('does not mutate candidates or their array', () => {
        const candidate = Object.freeze({
            id: 'frozen',
            latitude: 52.23,
            longitude: 21.012,
        });
        const candidates = Object.freeze([candidate]);

        const result = nearest(origin, candidates);

        expect(result?.point).toBe(candidate);
        expect(candidates.length).toBe(1);
        expect(Object.keys(candidate)).toEqual(['id', 'latitude', 'longitude']);
    });

    it('returns undefined for an empty candidate collection', () => {
        expect(nearest(origin, [])).toBeUndefined();
    });

    it('rejects invalid origin even when candidates are empty', () => {
        expect(() => nearest({ latitude: 91, longitude: 0 }, [])).toThrowError(RangeError);
        expect(() =>
            nearest(null as unknown as { latitude: number; longitude: number }, []),
        ).toThrowError(TypeError);
    });

    it('validates distance options even when candidates are empty', () => {
        expect(nearest(origin, [], { unit: 'm', radius: 1000 })).toBeUndefined();

        expect(() => nearest(origin, [], { unit: 'yards' as unknown as 'km' })).toThrowError(
            TypeError,
        );
        expect(() => nearest(origin, [], { radius: Infinity })).toThrowError(TypeError);
        expect(() => nearest(origin, [], { radius: 0 })).toThrowError(RangeError);
    });

    it('rejects non-object distance options such as a V1 positional unit string', () => {
        const candidate = { latitude: 52.23, longitude: 21.012 };

        expect(() => nearest(origin, [candidate], 'm' as never)).toThrowError(TypeError);
        expect(() => nearest(origin, [], 'm' as never)).toThrowError(TypeError);
    });

    it('rejects null and array distance options for empty and nonempty candidates', () => {
        const candidate = { latitude: 52.23, longitude: 21.012 };

        expect(() => nearest(origin, [], null as never)).toThrowError(TypeError);
        expect(() => nearest(origin, [], [] as never)).toThrowError(TypeError);
        expect(() => nearest(origin, [], ['km'] as never)).toThrowError(TypeError);
        expect(() => nearest(origin, [candidate], null as never)).toThrowError(TypeError);
        expect(() => nearest(origin, [candidate], [] as never)).toThrowError(TypeError);
        expect(() => nearest(origin, [candidate], ['km'] as never)).toThrowError(TypeError);
    });

    it('rejects malformed later candidates even after a valid zero-distance candidate', () => {
        const northPoleOrigin = { latitude: 90, longitude: 0 };
        const samePoleCandidate = Object.freeze({
            id: 'north-pole-opposite-meridian',
            latitude: 90,
            longitude: 180,
        });

        expect(() =>
            nearest(northPoleOrigin, [
                samePoleCandidate,
                {
                    id: 'malformed-later',
                    latitude: NaN,
                    longitude: 0,
                },
            ]),
        ).toThrowError(TypeError);

        expect(() =>
            nearest(northPoleOrigin, [
                samePoleCandidate,
                {
                    id: 'out-of-range-later',
                    latitude: 91,
                    longitude: 0,
                },
            ]),
        ).toThrowError(RangeError);
    });

    it('selects a closer candidate that appears last in the list', () => {
        const equatorialOrigin = { latitude: 0, longitude: 0 };
        const closestCandidate = Object.freeze({
            id: 'lon-1',
            latitude: 0,
            longitude: 1,
        });
        const candidates = [
            {
                id: 'lon-5',
                latitude: 0,
                longitude: 5,
            },
            {
                id: 'lon-3',
                latitude: 0,
                longitude: 3,
            },
            closestCandidate,
        ];

        const result = nearest(equatorialOrigin, candidates, { unit: 'm' });

        expect(result?.point).toBe(closestCandidate);
        expect(result?.distance).toBeCloseTo((EARTH_MEAN_RADIUS_M * Math.PI) / 180, 9);
    });

    it('selects the first candidate when distances are equal', () => {
        const candidates = [
            {
                id: 'first',
                latitude: 0,
                longitude: 1,
            },
            {
                id: 'second',
                latitude: 0,
                longitude: -1,
            },
        ];

        const result = nearest({ latitude: 0, longitude: 0 }, candidates);

        expect(result?.point.id).toBe('first');
    });

    it('propagates the requested distance unit', () => {
        const candidate = {
            latitude: 0,
            longitude: 1,
        };

        const kilometres = nearest({ latitude: 0, longitude: 0 }, [candidate], {
            unit: 'km',
        });
        const metres = nearest({ latitude: 0, longitude: 0 }, [candidate], { unit: 'm' });

        if (kilometres === undefined || metres === undefined) {
            throw new Error('Expected nonempty candidates to yield a nearest result');
        }

        expect(metres.distance).toBeCloseTo(kilometres.distance * 1000, 8);
    });

    it('propagates a custom spherical radius', () => {
        const result = nearest({ latitude: 0, longitude: 0 }, [{ latitude: 0, longitude: 90 }], {
            unit: 'm',
            radius: 1000,
        });

        expect(result?.distance).toBeCloseTo((1000 * Math.PI) / 2, 12);
    });

    it('validates candidate coordinates through distance()', () => {
        expect(() =>
            nearest(origin, [
                {
                    latitude: 100,
                    longitude: 0,
                },
            ]),
        ).toThrowError(RangeError);
    });

    it('selects a North Pole candidate at the same pole when longitude differs', () => {
        const northPoleOrigin = { latitude: 90, longitude: 0 };
        const samePoleCandidate = Object.freeze({
            id: 'north-pole-opposite-meridian',
            latitude: 90,
            longitude: 180,
        });
        const candidates = [
            {
                id: 'equator',
                latitude: 0,
                longitude: 0,
            },
            samePoleCandidate,
        ];

        const result = nearest(northPoleOrigin, candidates, { unit: 'm' });

        expect(result?.point).toBe(samePoleCandidate);
        expect(result?.distance).toBe(0);
    });

    it('selects a South Pole candidate at the same pole when longitude differs', () => {
        const southPoleOrigin = { latitude: -90, longitude: 0 };
        const samePoleCandidate = Object.freeze({
            id: 'south-pole-opposite-meridian',
            latitude: -90,
            longitude: 180,
        });
        const candidates = [
            {
                id: 'equator',
                latitude: 0,
                longitude: 0,
            },
            samePoleCandidate,
        ];

        const result = nearest(southPoleOrigin, candidates, { unit: 'm' });

        expect(result?.point).toBe(samePoleCandidate);
        expect(result?.distance).toBe(0);
    });
});
