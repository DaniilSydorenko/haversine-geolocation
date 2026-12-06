import { describe, expect, it } from 'vitest';

import { distance, EARTH_MEAN_RADIUS_M } from '../src/v2/distance';

describe('V2 spherical distance', () => {
    const origin = { latitude: 0, longitude: 0 };

    it('returns zero for coincident points', () => {
        expect(distance(origin, origin)).toBe(0);
    });

    it('returns exactly zero between North Pole coordinates that differ only in longitude', () => {
        expect(
            distance(
                { latitude: 90, longitude: 0 },
                { latitude: 90, longitude: 180 },
                { unit: 'm' },
            ),
        ).toBe(0);
    });

    it('returns exactly zero between South Pole coordinates that differ only in longitude', () => {
        expect(
            distance(
                { latitude: -90, longitude: 0 },
                { latitude: -90, longitude: 180 },
                { unit: 'm' },
            ),
        ).toBe(0);
    });

    it('defaults to kilometres without presentation rounding', () => {
        const expected = (EARTH_MEAN_RADIUS_M * Math.PI) / 180 / 1000;

        expect(
            distance(origin, {
                latitude: 0,
                longitude: 1,
            }),
        ).toBeCloseTo(expected, 12);
    });

    it('supports metres', () => {
        const expected = (EARTH_MEAN_RADIUS_M * Math.PI) / 180;

        expect(distance(origin, { latitude: 0, longitude: 1 }, { unit: 'm' })).toBeCloseTo(
            expected,
            9,
        );
    });

    it('supports miles through the typed unit primitive', () => {
        const expectedMetres = (EARTH_MEAN_RADIUS_M * Math.PI) / 180;
        const expectedMiles = expectedMetres / 1609.344;

        expect(distance(origin, { latitude: 0, longitude: 1 }, { unit: 'mi' })).toBeCloseTo(
            expectedMiles,
            12,
        );
    });

    it('matches an analytic quarter circumference', () => {
        const expected = (EARTH_MEAN_RADIUS_M * Math.PI) / 2 / 1000;

        expect(
            distance(origin, {
                latitude: 0,
                longitude: 90,
            }),
        ).toBeCloseTo(expected, 10);
    });

    it('matches an analytic antipodal half circumference', () => {
        const expected = (EARTH_MEAN_RADIUS_M * Math.PI) / 1000;

        expect(
            distance(origin, {
                latitude: 0,
                longitude: 180,
            }),
        ).toBeCloseTo(expected, 10);
    });

    it('matches an analytic meridian arc across the equator', () => {
        const expected = (EARTH_MEAN_RADIUS_M * Math.PI) / 3;
        const southern = { latitude: -30, longitude: 42 };
        const northern = { latitude: 30, longitude: 42 };

        expect(distance(southern, northern, { unit: 'm' })).toBeCloseTo(expected, 8);
        expect(distance(northern, southern, { unit: 'm' })).toBeCloseTo(expected, 8);
    });

    it('takes the short path across the antimeridian', () => {
        const expected = (EARTH_MEAN_RADIUS_M * ((0.002 * Math.PI) / 180)) / 1000;

        expect(
            distance({ latitude: 0, longitude: 179.999 }, { latitude: 0, longitude: -179.999 }),
        ).toBeCloseTo(expected, 9);
    });

    it('is symmetric', () => {
        const warsaw = { latitude: 52.2296756, longitude: 21.0122287 };
        const oslo = { latitude: 59.9138688, longitude: 10.7522454 };

        expect(distance(warsaw, oslo)).toBeCloseTo(distance(oslo, warsaw), 12);
    });

    it('returns a finite result for a representative near-antipodal pair', () => {
        const result = distance(
            {
                latitude: 18.5032297229626,
                longitude: -89.06975041360795,
            },
            {
                latitude: -18.503229714326764,
                longitude: 90.93024968423809,
            },
        );

        expect(Number.isFinite(result)).toBe(true);
        expect(result).toBeGreaterThan(20_000);
    });

    it('supports an explicit custom spherical radius in metres', () => {
        const customRadius = 1000;

        expect(
            distance(origin, { latitude: 0, longitude: 90 }, { unit: 'm', radius: customRadius }),
        ).toBeCloseTo((customRadius * Math.PI) / 2, 12);
    });

    it('scales a 60-degree equatorial arc linearly with custom spherical radius', () => {
        const equatorialStart = Object.freeze({ latitude: 0, longitude: 0 });
        const equatorialEnd = Object.freeze({ latitude: 0, longitude: 60 });
        const smallSphereOptions = Object.freeze({ unit: 'm' as const, radius: 1000 });
        const largeSphereOptions = Object.freeze({ unit: 'm' as const, radius: 2000 });
        const analyticEquatorialArc = (radiusMetres: number) => (radiusMetres * Math.PI) / 3;

        const onSmallSphere = distance(
            equatorialStart,
            equatorialEnd,
            smallSphereOptions,
        );
        const onLargeSphere = distance(
            equatorialStart,
            equatorialEnd,
            largeSphereOptions,
        );

        expect(onSmallSphere).toBeCloseTo(analyticEquatorialArc(1000), 12);
        expect(onLargeSphere).toBeCloseTo(analyticEquatorialArc(2000), 12);
        expect(onLargeSphere).toBeCloseTo(onSmallSphere * 2, 12);
    });

    it('rejects malformed coordinates', () => {
        expect(() => distance({ latitude: NaN, longitude: 0 }, origin)).toThrowError(TypeError);
    });

    it('rejects out-of-range coordinates', () => {
        expect(() => distance({ latitude: 91, longitude: 0 }, origin)).toThrowError(RangeError);
    });

    it('rejects non-finite custom radii', () => {
        expect(() =>
            distance(origin, { latitude: 0, longitude: 1 }, { radius: Infinity }),
        ).toThrowError(TypeError);

        expect(() =>
            distance(origin, { latitude: 0, longitude: 1 }, { radius: -Infinity }),
        ).toThrowError(TypeError);
    });

    it('rejects zero and negative custom radii', () => {
        expect(() => distance(origin, { latitude: 0, longitude: 1 }, { radius: 0 })).toThrowError(
            RangeError,
        );

        expect(() => distance(origin, { latitude: 0, longitude: 1 }, { radius: -1 })).toThrowError(
            RangeError,
        );
    });

    it('defaults to kilometres when options are omitted or an empty object', () => {
        const target = { latitude: 0, longitude: 1 };

        expect(distance(origin, target)).toBeCloseTo(distance(origin, target, {}), 12);
    });

    it('rejects non-object distance options such as a V1 positional unit string', () => {
        const target = { latitude: 0, longitude: 1 };

        expect(() => distance(origin, target, 'm' as never)).toThrowError(TypeError);
        expect(() => distance(origin, target, null as never)).toThrowError(TypeError);
        expect(() => distance(origin, target, 5 as never)).toThrowError(TypeError);
        expect(() => distance(origin, target, [] as never)).toThrowError(TypeError);
        expect(() => distance(origin, target, ['km'] as never)).toThrowError(TypeError);
    });
});
